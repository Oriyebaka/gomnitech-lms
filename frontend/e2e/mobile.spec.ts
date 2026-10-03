import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { gotoReady } from "./helpers";

const API = process.env.E2E_API_URL ?? "http://localhost:4000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const PAGES = ["/", "/about", "/services", "/trainings", "/trainings/cybersecurity-fundamentals", "/contact", "/apply", "/login", "/signup"];

for (const path of PAGES) {
  test(`no horizontal scroll on ${path}`, async ({ page }) => {
    await gotoReady(page, path);
    const scrollX = await page.evaluate(() => {
      window.scrollTo(300, window.scrollY);
      return window.scrollX;
    });
    expect(scrollX).toBe(0);
  });
}

async function checkNoHorizontalScroll(page: Page, path: string) {
  await gotoReady(page, path);
  const scrollX = await page.evaluate(() => {
    window.scrollTo(300, window.scrollY);
    return window.scrollX;
  });
  expect(scrollX, `horizontal scroll on ${path}`).toBe(0);
}

async function useSession(page: Page, session: { token: string; user: unknown }) {
  await page.addInitScript(
    (v) => localStorage.setItem("gomnitech-auth", v),
    JSON.stringify({ state: { token: session.token, user: session.user }, version: 0 })
  );
}

async function signupStudent(request: APIRequestContext, name: string) {
  const email = `e2e-mobile-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const res = await request.post(`${API}/api/auth/signup`, { data: { name, email, password: "Password1" } });
  expect(res.ok()).toBeTruthy();
  return { email, ...(await res.json()) } as { email: string; token: string; user: unknown };
}

const STUDENT_PAGES = [
  "/dashboard",
  "/dashboard/applications",
  "/dashboard/assessments",
  "/dashboard/results",
  "/dashboard/enrollments",
  "/dashboard/profile",
];

test("no horizontal scroll on student portal pages", async ({ page, request }) => {
  const student = await signupStudent(request, "Mobile Pass Tester");
  await useSession(page, student);
  for (const path of STUDENT_PAGES) {
    await checkNoHorizontalScroll(page, path);
  }
});

const ADMIN_PAGES = [
  "/admin",
  "/admin/applications",
  "/admin/assessments",
  "/admin/results",
  "/admin/trainings",
  "/admin/users",
  "/admin/audit-log",
];

test("no horizontal scroll on admin dashboard pages", async ({ page, request }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run this test");
  const res = await request.post(`${API}/api/auth/login`, { data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  expect(res.ok()).toBeTruthy();
  const admin = (await res.json()) as { token: string; user: unknown };
  await useSession(page, admin);
  for (const path of ADMIN_PAGES) {
    await checkNoHorizontalScroll(page, path);
  }
});

test("mobile menu opens, navigates and closes", async ({ page }) => {
  await gotoReady(page, "/");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();

  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("navigation", { name: "Mobile" });
  await expect(menu).toBeVisible();

  // Tapping a link also closes the menu, so a retry (see clickAndWaitForUrl) must reopen it first.
  await expect(async () => {
    if (!(await menu.isVisible())) await page.getByRole("button", { name: "Open menu" }).click();
    await menu.getByRole("link", { name: "Training" }).click();
    await expect(page).toHaveURL(/\/trainings/, { timeout: 4_000 });
  }).toPass({ timeout: 40_000 });
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();
});
