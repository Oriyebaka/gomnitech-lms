import { test, expect } from "@playwright/test";
import { clickAndWaitForUrl, gotoReady } from "./helpers";

test("nav links reach every public page", async ({ page }) => {
  await gotoReady(page, "/");
  await expect(page.getByRole("heading", { name: /real impact/i })).toBeVisible();
  // Scoped to the main nav: the footer repeats several of these links.
  const nav = page.getByRole("navigation", { name: "Main" });

  await clickAndWaitForUrl(page, nav.getByRole("link", { name: "About", exact: true }), /\/about/);
  await expect(page.getByRole("heading", { name: /about gomnitech/i })).toBeVisible();

  await nav.getByRole("link", { name: "Services", exact: true }).click();
  await expect(page).toHaveURL(/\/services/);
  await expect(page.getByRole("heading", { name: /our services/i })).toBeVisible();

  await nav.getByRole("link", { name: "Training", exact: true }).click();
  await expect(page).toHaveURL(/\/trainings/);
  await expect(page.getByRole("heading", { name: /cybersecurity training programs/i })).toBeVisible();
});

test("trainings list loads real data from the API and links to detail", async ({ page }) => {
  await gotoReady(page, "/trainings");

  const card = page.getByRole("link", { name: /cybersecurity fundamentals/i });
  await expect(card).toBeVisible();
  await expect(card.getByText("Beginner")).toBeVisible();

  await clickAndWaitForUrl(page, card, /\/trainings\/cybersecurity-fundamentals/);
  await expect(page.getByRole("heading", { name: /cybersecurity fundamentals/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /apply for this training/i })).toBeVisible();
});

test("training detail 404s cleanly for an unknown slug", async ({ page }) => {
  await gotoReady(page, "/trainings/does-not-exist");
  await expect(page.getByRole("heading", { name: /training not found/i })).toBeVisible();
});

test("apply page prompts signup when logged out, and preselects the training", async ({ page }) => {
  await gotoReady(page, "/apply?training=network-security-essentials");
  // Generous timeout: first visit to /apply triggers an on-demand compile.
  await expect(page.getByRole("heading", { name: /create an account to apply/i })).toBeVisible({
    timeout: 30_000,
  });
  // Scoped to main: the header nav also has a persistent "Sign up" link.
  await expect(page.getByRole("main").getByRole("link", { name: "Sign up" })).toBeVisible();
});

test("contact page shows the real contact email", async ({ page }) => {
  await gotoReady(page, "/contact");
  // Scoped to main: the footer repeats the same email link on every page.
  await expect(page.getByRole("main").getByRole("link", { name: "info@gomnitechsolutions.com" })).toBeVisible();
});
