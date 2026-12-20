import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 60000,
  testMatch: "**/*.e2e.ts",
  use: {
    channel: "msedge",
    baseURL: "http://localhost:4173",
    launchOptions: { args: ["--use-fake-device-for-media-stream"] },
  },
  webServer: {
    command: "npm run dev -- --port 4173",
    url: "http://localhost:4173",
  },
});
