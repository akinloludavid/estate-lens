import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm dev --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ESTATELENS_E2E: "true",
      ENABLE_EXTERNAL_AI: "false",
      DATABASE_URL: "",
      R2_BUCKET_NAME: "",
      OPENAI_API_KEY: "",
      TRIGGER_SECRET_KEY: "",
    },
  },
});
