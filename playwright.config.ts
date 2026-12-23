import { defineConfig, devices } from "@playwright/test"

const localOrigin = "http://127.0.0.1:4173"
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "")
const baseURL = process.env.PLAYWRIGHT_BASE_URL || localOrigin
const usingRemoteDemo = Boolean(process.env.PLAYWRIGHT_BASE_URL)

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  timeout: 120000,
  globalTimeout: process.env.CI ? 60 * 60 * 1000 : undefined,
  use: {
    baseURL,
    trace: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: usingRemoteDemo
    ? undefined
    : {
        command: "node scripts/serve-static.mjs",
        url: `${localOrigin}${basePath}/`,
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
      },
})
