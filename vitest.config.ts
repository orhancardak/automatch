import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@data": at("./data"), "@messages": at("./messages"), "@": at("./src") } },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
