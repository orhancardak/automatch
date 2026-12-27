import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;
/** Path of a browser that is already installed, for machines where Playwright cannot download its own. */
const executablePath = process.env.PLAYWRIGHT_CHROMIUM || undefined;

/** Needs a finished `npm run build`. AI settings come from the environment, off by default. */
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL, trace: "retain-on-failure",
    launchOptions: executablePath ? { executablePath, args: ["--no-sandbox"] } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: `npm run start -- --port ${port}`, url: `${baseURL}/api/health`, reuseExistingServer: false, timeout: 60_000,
    // Lets the production build accept AI_PROVIDER=fake. Never set this on a host.
    env: { E2E: "1" },
  },
});
