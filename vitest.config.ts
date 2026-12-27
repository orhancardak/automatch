import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // "server-only" throws outside a React server build. Its own empty file is what Next.js uses on the server.
  resolve: { alias: { "@data": at("./data"), "@messages": at("./messages"), "@": at("./src"), "server-only": at("./node_modules/server-only/empty.js") } },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
