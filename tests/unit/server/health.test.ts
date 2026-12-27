import { afterEach, expect, it, vi } from "vitest";
import pkg from "../../../package.json";

vi.mock("@/server/catalog", () => ({ catalogDate: "2026-01-02" }));
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

it.each([["false", false], ["true", true]])("reports the version, the catalogue date and AI_ENABLED=%s, nothing else", async (value, aiEnabled) => {
  vi.stubEnv("AI_ENABLED", value); vi.stubEnv("AI_MODEL", "private-model"); vi.stubEnv("AI_API_KEY", "private-key"); vi.stubEnv("AI_PROVIDER", "anthropic");
  const { GET } = await import("@/app/api/health/route");
  const response = await GET();
  expect(await response.json()).toEqual({ version: pkg.version, catalogDate: "2026-01-02", aiEnabled });
  expect(response.headers.get("cache-control")).toBe("no-store");
});
