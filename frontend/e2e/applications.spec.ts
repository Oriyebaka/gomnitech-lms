import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { gotoReady } from "./helpers";

const API = process.env.E2E_API_URL ?? "http://localhost:4000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

async function signupStudent(request: APIRequestContext, name: string) {
  const email = `e2e-apply-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const res = await request.post(`${API}/api/auth/signup`, { data: { name, email, password: "Password1" } });
  expect(res.ok()).toBeTruthy();
  return { email, ...(await res.json()) } as { email: string; token: string; user: unknown };
}

async function useSession(page: Page, session: { token: string; user: unknown }) {
  await page.addInitScript(
    (v) => localStorage.setItem("gomnitech-auth", v),
    JSON.stringify({ state: { token: session.token, user: session.user }, version: 0 })
  );
}

const MOTIVATION = "I want to build practical security skills and move into a SOC analyst role.";

test("a student applies, sees it pending, and can't apply twice", async ({ page, request }) => {
  const student = await signupStudent(request, "Apply Tester");
  await useSession(page, student);

  await gotoReady(page, "/apply?training=network-security-essentials");
  const training = page.getByLabel("Training");
  // Pre-selected from the ?training= slug once trainings load.
  await expect(training.locator("option:checked")).toHaveText("Network Security Essentials", { timeout: 30_000 });
  await page.getByLabel("Your level").selectOption("INTERMEDIATE");
  await page.getByLabel("Why do you want to join?").fill(MOTIVATION);
  await page.getByRole("button", { name: "Submit application" }).click();

  await expect(page).toHaveURL(/\/dashboard\/applications\?applied=1/, { timeout: 30_000 });
  await expect(page.getByText("Application submitted.")).toBeVisible();
  const card = page.getByRole("listitem").filter({ hasText: "Network Security Essentials" });
  await expect(card.getByText("Pending review")).toBeVisible();
  await expect(card.getByText(/Level selected: Intermediate/)).toBeVisible();

  await gotoReady(page, "/apply?training=network-security-essentials");
  await expect(page.getByLabel("Training").locator("option:checked")).toHaveText("Network Security Essentials");
  await page.getByLabel("Why do you want to join?").fill(MOTIVATION);
  await page.getByRole("button", { name: "Submit application" }).click();
  // Scoped to the form: Next.js also renders an (empty) role="alert" route announcer.
  const alert = page.locator("form").getByRole("alert");
  await expect(alert).toContainText("already have an application");
  await expect(alert.getByRole("link", { name: "View my applications" })).toBeVisible();
});

test("staff see a notice instead of the apply form", async ({ page, request }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run admin tests");
  const res = await request.post(`${API}/api/auth/login`, { data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  await useSession(page, await res.json());
  await gotoReady(page, "/apply");
  await expect(page.getByRole("heading", { name: /applications are for student accounts/i })).toBeVisible({
    timeout: 30_000,
  });
});

test("an admin accepts an application and the student sees the decision", async ({ browser, request }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run admin tests");

  const student = await signupStudent(request, "Decision Tester");
  const trainings = await (await request.get(`${API}/api/trainings`)).json();
  const apply = await request.post(`${API}/api/applications`, {
    headers: { Authorization: `Bearer ${student.token}` },
    data: { trainingId: trainings.trainings[0].id, levelSelected: "BEGINNER", motivation: MOTIVATION },
  });
  expect(apply.status()).toBe(201);

  const adminLogin = await request.post(`${API}/api/auth/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  await useSession(adminPage, await adminLogin.json());

  await gotoReady(adminPage, "/admin/applications");
  await adminPage.getByPlaceholder("Search name or email").fill(student.email);
  const row = adminPage.getByRole("row").filter({ hasText: student.email });
  await expect(row).toBeVisible({ timeout: 30_000 });
  await row.getByRole("button", { name: "Review" }).click();

  const dialog = adminPage.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Decision Tester" })).toBeVisible();
  await expect(dialog.getByText(MOTIVATION)).toBeVisible();
  await dialog.getByLabel(/note to applicant/i).fill("Welcome aboard — see you at orientation.");
  await dialog.getByRole("button", { name: "Accept" }).click();
  await expect(dialog).toBeHidden();
  await expect(row.getByText("Accepted")).toBeVisible();
  await adminCtx.close();

  const studentCtx = await browser.newContext();
  const studentPage = await studentCtx.newPage();
  await useSession(studentPage, student);
  await gotoReady(studentPage, "/dashboard/applications");
  await expect(studentPage.getByText("Accepted")).toBeVisible({ timeout: 30_000 });
  await expect(studentPage.getByText("Welcome aboard — see you at orientation.")).toBeVisible();
  await studentCtx.close();
});
