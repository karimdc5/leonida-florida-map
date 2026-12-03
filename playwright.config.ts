import { defineConfig } from "@playwright/test";

const BASE = "http://localhost:4173/leonida-florida-map/";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: BASE, browserName: "chromium" },
  webServer: {
    command: "npm run build && npm run preview",
    url: BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
