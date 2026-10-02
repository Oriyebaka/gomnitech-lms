import { test, expect } from "@playwright/test";
import { gotoReady } from "./helpers";

test("homepage shows brand and auth links", async ({ page }) => {
  await gotoReady(page, "/");
  await expect(page).toHaveTitle(/Gomnitech/);
  await expect(page.getByRole("heading", { name: /real impact/i })).toBeVisible();
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Log in" })).toBeVisible();
  await expect(header.getByRole("link", { name: "Get Started" })).toBeVisible();
});

test("a hard refresh on a protected page keeps the session", async ({ page, request }) => {
  // Regression: during hydration the persisted store briefly reports "no token",
  // which used to trigger RequireAuth's redirect to /login on every reload.
  const api = process.env.E2E_API_URL ?? "http://localhost:4000";
  const email = `e2e-refresh-${Date.now()}@example.com`;
  const res = await request.post(`${api}/api/auth/signup`, {
    data: { name: "Refresh Tester", email, password: "Password1" },
  });
  expect(res.ok()).toBeTruthy();
  const { token, user } = await res.json();

  await page.addInitScript(
    (v) => localStorage.setItem("gomnitech-auth", v),
    JSON.stringify({ state: { token, user }, version: 0 })
  );
  await gotoReady(page, "/dashboard");
  await expect(page.getByRole("heading", { name: /welcome, refresh tester/i })).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /welcome, refresh tester/i })).toBeVisible();
});

test("a new user can sign up and land on the student dashboard", async ({ page }) => {
  const uniqueEmail = `e2e-${Date.now()}@example.com`;

  await gotoReady(page, "/signup");
  await page.getByLabel("Full name").fill("Playwright Test User");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password", { exact: true }).fill("Password1");
  await page.getByLabel("Confirm password").fill("Password1");
  await page.getByRole("button", { name: "Sign up" }).click();

  // Generous timeout: first visit to /dashboard in dev mode triggers an
  // on-demand webpack compile, which is slower than a normal navigation.
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: /welcome, playwright test user/i })).toBeVisible();
});

test("wrong password is rejected with an inline error", async ({ page }) => {
  await gotoReady(page, "/login");
  await page.getByLabel("Email").fill("admin@gomnitech.com");
  await page.getByLabel("Password").fill("WrongPassword1");
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page.getByText(/invalid email or password/i)).toBeVisible();
});
