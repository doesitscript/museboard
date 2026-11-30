import { defineConfig } from "@playwright/test";

const backend = "http://127.0.0.1:8001";
const frontend = "http://127.0.0.1:5174";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  reporter: "list",
  use: { baseURL: frontend },
  webServer: [
    {
      command: "uv run python -m backend.tests.acquisition.e2e_server",
      url: `${backend}/api/runtime`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    },
    {
      command: "npm run dev:frontend -- --port 5174 --strictPort",
      url: frontend,
      env: { MUSEBOARD_API: backend },
      reuseExistingServer: false,
    },
  ],
});
