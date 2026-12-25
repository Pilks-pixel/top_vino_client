import { defineConfig, devices } from "@playwright/test";

const candidateUrl = process.env.SMOKE_APP_URL;
const localUrl = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "./e2e",
  use: {
    ...devices["Pixel 7"],
    baseURL: candidateUrl ?? localUrl,
  },
  webServer: candidateUrl
    ? undefined
    : {
        command: "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort",
        url: localUrl,
      },
});
