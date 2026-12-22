import { defineConfig, devices } from "@playwright/test";

/**
 * AustralisPDF E2E Test Configuration
 *
 * All specs live under `tests/e2e/stubbed/**` and run without a Spring Boot backend.
 *
 * Run:
 *   npx playwright test --project=stubbed
 *   npx playwright test --project=stubbed-firefox
 *   npx playwright test --project=stubbed-webkit
 *
 * @see https://playwright.dev/docs/test-configuration
 */
/** Shared by every stubbed project so a spec sees one layout on all engines. */
const STUBBED_VIEWPORT = { width: 1920, height: 1080 };

const chromiumViewport = {
  ...devices["Desktop Chrome"],
  viewport: STUBBED_VIEWPORT,
};

// Dedicated dev-server port via V2_PORT so local runs don't collide with a
// vite already on 5173 from other parallel work. Defaults to 5173.
const DEV_PORT = process.env.V2_PORT ?? "5173";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : "50%",
  reporter: process.env.CI
    ? [
        ["html", { open: "never" }],
        ["list"],
        ["json", { outputFile: "playwright-report/results.json" }],
      ]
    : [["html", { open: "never" }], ["list"]],
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${DEV_PORT}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "on-first-retry",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  projects: [
    // Stubbed - no backend required. The chromium arm of the cross-browser
    // set below; CI fans all three out, one job per engine.
    {
      name: "stubbed",
      testDir: "./tests/e2e/stubbed",
      use: chromiumViewport,
    },

    // Cross-browser coverage for the stubbed suite. Same viewport as `stubbed`,
    // or a layout difference here reads as an engine outage.
    {
      name: "stubbed-firefox",
      testDir: "./tests/e2e/stubbed",
      use: { ...devices["Desktop Firefox"], viewport: STUBBED_VIEWPORT },
    },
    {
      name: "stubbed-webkit",
      testDir: "./tests/e2e/stubbed",
      // Desktop Safari ships deviceScaleFactor 2; the editor now renders
      // bitmaps at dpr x zoom, so leaving it would 4x every page raster in
      // this suite. The HiDPI spec opts into 2x deliberately where it matters.
      use: {
        ...devices["Desktop Safari"],
        viewport: STUBBED_VIEWPORT,
        deviceScaleFactor: 1,
      },
    },
  ],

  webServer: {
    // In CI, serve a pre-built `dist/` via `vite preview` so the heavy tool
    // pages don't pay vite's on-demand transform cost on first hit (which
    // blew the 30s navigationTimeout under --workers=3 - see
    // all-tool-pages-load.spec.ts). Locally, keep `vite` dev for HMR.
    command: process.env.CI
      ? `npx vite preview --port ${DEV_PORT} --strictPort`
      : `npx vite --port ${DEV_PORT} --strictPort`,
    env: {
      VITE_ACCESSIBILITY_EDITING: "true",
    },
    url: process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${DEV_PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
