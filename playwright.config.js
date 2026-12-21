import { defineConfig } from "@playwright/test";
const production = process.env.JAVA_PREVIEW === "1";
const baseURL = production ? "http://127.0.0.1:4173" : "http://localhost:4173";
export default defineConfig({
  timeout: 60000,
  testMatch: "**/*.e2e.js",
  use: {
    channel: "msedge",
    baseURL,
    launchOptions: { args: ["--use-fake-device-for-media-stream"] },
  },
  webServer: {
    command: production ? "java Preview.java" : "npm run dev -- --port 4173",
    url: baseURL,
  },
});
