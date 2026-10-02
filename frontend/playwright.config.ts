import { defineConfig, devices } from "@playwright/test";

// No webServer here on purpose: dev servers in this project are long-running
// background processes managed outside Playwright (see README). Point
// PLAYWRIGHT_BASE_URL elsewhere if the frontend lands on a non-default port.
export default defineConfig({
  testDir: "./e2e",
  // Serial, not parallel: tests share one long-running dev server, and Next's
  // webpack dev mode compiles each route on-demand on first visit (can take
  // 10-20s+ cold). Parallel workers starve each other fighting over that
  // single compile queue — serial execution plus generous timeouts avoids it.
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
