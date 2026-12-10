import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["tests/**/*.live.test.js"],
    exclude: ["**/node_modules/**"],
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});
