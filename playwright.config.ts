import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    headless: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    screenshot: "only-on-failure",
    launchOptions:
      process.platform === "win32"
        ? {
            executablePath:
              process.env.CHROME_PATH ??
              "C:/Program Files/Google/Chrome/Application/chrome.exe",
          }
        : {},
  },
  webServer: [
    {
      command: "npm run dev",
      url: "http://localhost:3000",
      reuseExistingServer: false,
      env: {
        VITE_ENABLE_PREVIEW: "false",
        VITE_SUPABASE_URL: "http://127.0.0.1:54321",
        VITE_SUPABASE_PUBLISHABLE_KEY:
          "sb_publishable_illustrative_browser_fixture",
        VITE_API_BASE_URL: "/api",
        VITE_TURNSTILE_SITE_KEY: "",
        VITE_TRACKING_ENABLED: "false",
      },
    },
    {
      command: "npm run preview -w frontend -- --port=4173",
      url: "http://localhost:4173",
      reuseExistingServer: false,
    },
  ],
});
