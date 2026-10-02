import { test, expect } from "@playwright/test";
import { gotoReady } from "./helpers";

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
