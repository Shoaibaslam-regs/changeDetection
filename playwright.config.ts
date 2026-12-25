import { defineConfig, devices } from "@playwright/test";

const port = 3948;

// Uses the Google Chrome already on this computer. Needs `npm run build` first.
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 20_000,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, channel: "chrome" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: `npm run start -- -p ${port}`,
    port,
    // No key, so these tests can never use up the free AI limit.
    env: { GEMINI_API_KEY: "", GEMINI_MODEL: "", BUILDWATCH_DATA_DIR: "test-results/data" },
  },
});
