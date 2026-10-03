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
  const email = `e2e-assess-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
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

/** Archives any active assessments on a training so a test starts from a known, empty slate. */
async function clearAssessmentsFor(request: APIRequestContext, adminToken: string, trainingId: string) {
  const res = await request.get(`${API}/api/assessments?trainingId=${trainingId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const { assessments } = await res.json();
  for (const a of assessments) {
    await request.delete(`${API}/api/assessments/${a.id}`, { headers: { Authorization: `Bearer ${adminToken}` } });
  }
}

test.describe("assessments", () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run assessment tests");

  test("admin creates an assessment, adds a question, and imports a CSV", async ({ page, request }) => {
    const admin = await adminLogin(request);
    const { trainings } = await (await request.get(`${API}/api/trainings`)).json();
    const training = trainings.find((t: { slug: string }) => t.slug === "advanced-penetration-testing");
    await clearAssessmentsFor(request, admin.token, training.id);

    await useSession(page, admin);
    await gotoReady(page, "/admin/assessments");

    await page.getByRole("button", { name: "Create assessment" }).click();
    const createDialog = page.getByRole("dialog");
    await createDialog.getByLabel("Title").fill("Pentest Entrance Check");
    await createDialog.getByLabel("Training").selectOption({ label: "Advanced Penetration Testing" });
    await createDialog.getByLabel("Pass mark (%)").fill("50");
    await createDialog.getByLabel("Duration (minutes)").fill("20");
    await createDialog.getByRole("button", { name: "Create assessment" }).click();
    await expect(createDialog).toBeHidden();

    const row = page.getByRole("row").filter({ hasText: "Pentest Entrance Check" });
    await expect(row).toBeVisible({ timeout: 30_000 });
    await row.getByRole("link", { name: "Manage" }).click();

    await expect(page.getByRole("heading", { name: "Pentest Entrance Check" })).toBeVisible({ timeout: 30_000 });

    // --- add one question through the dialog ---
    await page.getByRole("button", { name: "Add question" }).click();
    const questionDialog = page.getByRole("dialog");
    await questionDialog.getByLabel("Question").fill("What is the first phase of a penetration test?");
    await questionDialog.getByLabel("Option 1").fill("Reconnaissance");
    await questionDialog.getByLabel("Option 2").fill("Reporting");
    await questionDialog.getByLabel("Option 3").fill("Exploitation");
    // Marks "Reconnaissance" (the first filled option) as correct.
    await questionDialog.getByRole("button", { name: "Mark as correct" }).first().click();
    await questionDialog.getByRole("button", { name: "Add question" }).click();
    await expect(questionDialog).toBeHidden();

    await expect(page.getByText("What is the first phase of a penetration test?")).toBeVisible();
    await expect(page.getByText("Questions (1)")).toBeVisible();

    // --- CSV import ---
    const csv = [
      "text,option1,option2,option3,correctIndex,explanation",
      "What does OSINT stand for?,Open Source Intelligence,Operating System Interface,Online Security Index,0,Publicly available information gathering",
      "Which tool is commonly used for network scanning?,Nmap,Photoshop,Excel,0,",
    ].join("\n");
    await page.getByRole("button", { name: "Import CSV" }).click();
    const importDialog = page.getByRole("dialog");
    await importDialog
      .getByLabel("CSV file")
      .setInputFiles({ name: "questions.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await importDialog.getByRole("button", { name: "Import" }).click();
    await expect(importDialog.getByText("2 questions imported.")).toBeVisible({ timeout: 30_000 });
    await importDialog.getByRole("button", { name: "Done" }).click();

    await expect(page.getByText("Questions (3)")).toBeVisible();
    await expect(page.getByText("What does OSINT stand for?")).toBeVisible();
  });

  test("a student takes a timed assessment and the result appears in admin results", async ({ page, browser, request }) => {
    const admin = await adminLogin(request);
    const { trainings } = await (await request.get(`${API}/api/trainings`)).json();
    const training = trainings.find((t: { slug: string }) => t.slug === "network-security-essentials");
    await clearAssessmentsFor(request, admin.token, training.id);

    // Set up a small, deterministic assessment via API — the admin creation UI is covered by the test above.
    const createRes = await request.post(`${API}/api/assessments`, {
      headers: { Authorization: `Bearer ${admin.token}` },
      data: { title: "Network Security Check", trainingId: training.id, passMark: 50, durationMinutes: 20 },
    });
    const { assessment } = await createRes.json();

    const questionDefs = [
      { text: "Which protocol encrypts web traffic?", options: ["HTTP", "HTTPS", "FTP"], correctIndex: 1 },
      { text: "What does a firewall primarily do?", options: ["Filters network traffic", "Compresses files", "Sends email"], correctIndex: 0 },
    ];
    for (const q of questionDefs) {
      await request.post(`${API}/api/assessments/${assessment.id}/questions`, {
        headers: { Authorization: `Bearer ${admin.token}` },
        data: q,
      });
    }

    const student = await signupStudent(request, "Assessment Taker");
    const applyRes = await request.post(`${API}/api/applications`, {
      headers: { Authorization: `Bearer ${student.token}` },
      data: {
        trainingId: training.id,
        levelSelected: "INTERMEDIATE",
        motivation: "I want to validate the live assessment-taking experience end to end.",
      },
    });
    const { application } = await applyRes.json();

    await useSession(page, student);
    await gotoReady(page, "/dashboard/assessments");

    const card = page.getByRole("listitem").filter({ hasText: training.title });
    await card.getByRole("button", { name: "Start timed assessment" }).click();

    await expect(page).toHaveURL(new RegExp(`/dashboard/assessments/${application.id}`), { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "Network Security Check" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("0 of 2 answered")).toBeVisible();

    // Answer both correctly, by matching the known correct option text.
    await page.getByRole("button", { name: /HTTPS/ }).click();
    await page.getByRole("button", { name: /Filters network traffic/ }).click();
    await expect(page.getByText("2 of 2 answered")).toBeVisible();

    await page.getByRole("button", { name: "Submit assessment" }).click();
    const confirmDialog = page.getByRole("dialog");
    await expect(confirmDialog.getByText("Submit your assessment?")).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Submit" }).click();

    await expect(page.getByText("You passed")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("2 of 2 correct")).toBeVisible();
    await expect(page.getByText("100%")).toBeVisible();

    // Reloading should show the same completed result, not restart the timer.
    await page.reload();
    await expect(page.getByText("You passed")).toBeVisible({ timeout: 30_000 });

    // --- admin sees the result ---
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await useSession(adminPage, admin);
    await gotoReady(adminPage, "/admin/results");
    await adminPage.getByPlaceholder("Search name or email").fill(student.email);
    const row = adminPage.getByRole("row").filter({ hasText: student.email });
    await expect(row).toBeVisible({ timeout: 30_000 });
    await expect(row.getByText("Passed")).toBeVisible();
    await expect(row.getByText("2 (100%)")).toBeVisible();
    await adminCtx.close();
  });
});
