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
  const email = `e2e-portal-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const res = await request.post(`${API}/api/auth/signup`, { data: { name, email, password: "Password1" } });
  expect(res.ok()).toBeTruthy();
  return { email, ...(await res.json()) } as { email: string; token: string; user: { id: string } };
}

async function useSession(page: Page, session: { token: string; user: unknown }) {
  await page.addInitScript(
    (v) => localStorage.setItem("gomnitech-auth", v),
    JSON.stringify({ state: { token: session.token, user: session.user }, version: 0 })
  );
}

test.describe("student portal — profile and enrollments", () => {
  test("a student edits their profile and changes their password", async ({ page, request }) => {
    const student = await signupStudent(request, "Portal Tester");
    await useSession(page, student);

    await gotoReady(page, "/dashboard/profile");
    await expect(page.getByRole("heading", { name: "Profile", level: 2 })).toBeVisible();

    const nameField = page.getByLabel("Full name");
    await nameField.fill("Portal Tester Updated");
    await page.getByLabel("Phone (optional)").fill("+15559876543");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile updated.")).toBeVisible({ timeout: 15_000 });

    // Reloading should reflect the persisted change, not a locally-held value.
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByLabel("Full name")).toHaveValue("Portal Tester Updated");

    // --- change password ---
    await page.getByLabel("Current password").fill("WrongPassword1");
    await page.getByLabel("New password", { exact: true }).fill("NewPassword1");
    await page.getByLabel("Confirm new password").fill("NewPassword1");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Current password is incorrect")).toBeVisible({ timeout: 15_000 });

    await page.getByLabel("Current password").fill("Password1");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Password updated.")).toBeVisible({ timeout: 15_000 });

    // The form clears after a successful change (no next field to confirm in the fields below).
    await expect(page.getByLabel("Current password")).toHaveValue("");
  });

  test("an accepted application creates an enrollment the student can see", async ({ page, request }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run this test");
    const admin = await adminLogin(request);
    const { trainings } = await (await request.get(`${API}/api/trainings`)).json();
    const training = trainings.find((t: { slug: string }) => t.slug === "cybersecurity-fundamentals") ?? trainings[0];

    const student = await signupStudent(request, "Enrollment Tester");
    await useSession(page, student);

    await gotoReady(page, "/dashboard/enrollments");
    await expect(page.getByText("No enrollments yet")).toBeVisible();

    const applyRes = await request.post(`${API}/api/applications`, {
      headers: { Authorization: `Bearer ${student.token}` },
      data: {
        trainingId: training.id,
        levelSelected: "BEGINNER",
        motivation: "Verifying the enrollment flow end to end.",
      },
    });
    const { application } = await applyRes.json();

    await request.patch(`${API}/api/applications/${application.id}/decision`, {
      headers: { Authorization: `Bearer ${admin.token}` },
      data: { status: "ACCEPTED", note: "Welcome aboard." },
    });

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(training.title)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Active")).toBeVisible();

    // The dashboard surfaces it too, with the "Placement" path step now linking through.
    await gotoReady(page, "/dashboard");
    const enrollmentsSection = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "My enrollments" }) });
    await expect(enrollmentsSection).toBeVisible();
    await expect(enrollmentsSection.getByText(training.title)).toBeVisible();

  });
});
