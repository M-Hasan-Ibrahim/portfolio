import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 4180);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    // Turns off the site's smooth scrolling, which can move a click target.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
    command: "node tests/support/pages-server.js",
    env: { PORT: String(port), DIST_DIR: process.env.DIST_DIR ?? "dist" },
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
