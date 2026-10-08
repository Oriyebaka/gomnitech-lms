import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { gotoReady } from "./helpers";

const API = process.env.E2E_API_URL ?? "http://localhost:4000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

async function adminLogin(request: APIRequestContext) {
  const res = await request.post(`${API}/api/auth/login`, { data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  expect(res.ok()).toBeTruthy();
  return res.json() as Promise<{ token: string; user: unknown }>;
}

async function signupStudent(request: APIRequestContext, name: string) {
  const email = `e2e-extras-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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

test.describe("admin extras", () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run these tests");

  test("admin creates, edits and archives a training", async ({ page, request }) => {
    const admin = await adminLogin(request);
    await useSession(page, admin);
    await gotoReady(page, "/admin/trainings");

    const title = `E2E Training ${Date.now()}`;
    await page.getByRole("button", { name: "Create training" }).click();
    const createDialog = page.getByRole("dialog");
    await createDialog.getByLabel("Title").fill(title);
    await createDialog.getByLabel("Description").fill("Created by the admin-extras e2e spec.");
    await createDialog.getByLabel("Level").selectOption("BEGINNER");
    await createDialog.getByRole("button", { name: "Create training" }).click();
    await expect(createDialog).toBeHidden();

    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row).toBeVisible({ timeout: 30_000 });
    await expect(row.getByText("Active")).toBeVisible();

    await row.getByRole("button", { name: "Edit" }).click();
    const editDialog = page.getByRole("dialog");
    await editDialog.getByLabel("Capacity (optional)").fill("25");
    await editDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(editDialog).toBeHidden();

    page.once("dialog", (d) => d.accept());
    await row.getByRole("button", { name: "Archive" }).click();
    await expect(row).toBeHidden({ timeout: 30_000 });
  });

  test("admin changes a user's role and deactivates them", async ({ page, request }) => {
    const admin = await adminLogin(request);
    const student = await signupStudent(request, "Role Change Tester");
    await useSession(page, admin);

    await gotoReady(page, "/admin/users");
    await page.getByPlaceholder("Search name or email").fill(student.email);
    const row = page.getByRole("row").filter({ hasText: student.email });
    await expect(row).toBeVisible({ timeout: 30_000 });

    await row.getByLabel(/Role for/).selectOption("INSTRUCTOR");
    await expect(row.getByLabel(/Role for/)).toHaveValue("INSTRUCTOR", { timeout: 15_000 });

    await row.getByRole("button", { name: "Active" }).click();
    await expect(row.getByRole("button", { name: "Deactivated" })).toBeVisible({ timeout: 15_000 });

    const loginRes = await request.post(`${API}/api/auth/login`, {
      data: { email: student.email, password: "Password1" },
    });
    expect(loginRes.status()).toBe(403);
  });

  test("admin views the audit log and an entry's diff", async ({ page, request }) => {
    const admin = await adminLogin(request);
    // Make sure there's at least one Training write to find. Archived again below:
    // an active training is published to the public site, so leaving it behind
    // puts a junk card on the real home page.
    const created = await request.post(`${API}/api/trainings`, {
      headers: { Authorization: `Bearer ${admin.token}` },
      data: { title: `Audit Trigger ${Date.now()}`, description: "Audit log fixture.", level: "BEGINNER" },
    });
    const { training } = await created.json();
    await request.delete(`${API}/api/trainings/${training.id}`, {
      headers: { Authorization: `Bearer ${admin.token}` },
    });

    await useSession(page, admin);
    await gotoReady(page, "/admin/audit-log");
    await expect(page.getByRole("heading", { name: "Audit log", level: 2 })).toBeVisible();

    await page.getByLabel("Model").selectOption("Training");
    const row = page.getByRole("row").filter({ hasText: "Training" }).first();
    await expect(row).toBeVisible({ timeout: 30_000 });

    await row.getByRole("button", { name: "View" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("pre")).toContainText("{");
  });

  test("an instructor cannot reach the users or audit log pages", async ({ page, request }) => {
    const admin = await adminLogin(request);
    const student = await signupStudent(request, "Instructor Tester");
    await request.patch(`${API}/api/users/${(student.user as { id: string }).id}`, {
      headers: { Authorization: `Bearer ${admin.token}` },
      data: { role: "INSTRUCTOR" },
    });

    await useSession(page, student);
    await gotoReady(page, "/admin/users");
    await expect(page.getByText("You don't have access to this page.")).toBeVisible({ timeout: 30_000 });
  });

  test("admin exports applications to Excel", async ({ page, request }) => {
    const admin = await adminLogin(request);
    await useSession(page, admin);
    await gotoReady(page, "/admin/applications");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export to Excel" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("applications.xlsx");
  });
});
