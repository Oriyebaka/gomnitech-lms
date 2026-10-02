import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Navigate and wait until the page is interactive, not just painted. Content is
 * server-rendered and visible before React hydrates; clicking a Link or
 * submitting a form in that window is lost (router not initialised) or falls
 * back to a native form GET.
 */
export async function gotoReady(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

/**
 * Click a Next.js <Link> and wait for the URL to change, retrying the click if
 * it landed in Next's brief "router not initialised yet" window during
 * hydration (the click is dropped with an internal error in that window).
 */
export async function clickAndWaitForUrl(page: Page, link: Locator, url: RegExp) {
  await expect(async () => {
    await link.click();
    await expect(page).toHaveURL(url, { timeout: 4_000 });
  }).toPass({ timeout: 40_000 });
}
