import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.js"],
    exclude: ["**/*.live.*", "**/node_modules/**"],
    testTimeout: 30000,
  },
});
