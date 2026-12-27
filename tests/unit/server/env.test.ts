import { describe, expect, it } from "vitest";
import { readEnv } from "@/server/env";

const ai = { AI_ENABLED: "true", AI_MODEL: "some-model", AI_API_KEY: "secret-value" };

describe("readEnv", () => {
  it("keeps AI off when nothing is set, also for empty lines", () => {
    expect(readEnv({})).toMatchObject({ AI_ENABLED: false, AI_PROVIDER: "anthropic", AI_DAILY_LIMIT: 200 });
    expect(readEnv({ AI_ENABLED: "", AI_API_KEY: "", AI_DAILY_LIMIT: " ", TRUSTED_IP_HEADER: "" })).toMatchObject({ AI_ENABLED: false, AI_DAILY_LIMIT: 200, TRUSTED_IP_HEADER: undefined });
  });
  it("names every missing variable at once", () => {
    expect(() => readEnv({ AI_ENABLED: "true", NODE_ENV: "production" })).toThrow(/AI_MODEL[^]*AI_API_KEY[^]*TRUSTED_IP_HEADER/);
  });
  it("never repeats a value", () => {
    expect(() => readEnv({ AI_ENABLED: "sk-pasted-in-the-wrong-place" })).toThrow(/^(?![^]*sk-pasted)[^]*AI_ENABLED/);
  });
  it("accepts a complete production setup", () => {
    expect(readEnv({ ...ai, NODE_ENV: "production", TRUSTED_IP_HEADER: "X-Real-IP" })).toMatchObject({ AI_ENABLED: true, TRUSTED_IP_HEADER: "x-real-ip" });
  });
  it("refuses the fake provider in production unless E2E=1", () => {
    const fake = { AI_ENABLED: "true", AI_PROVIDER: "fake", NODE_ENV: "production" };
    expect(() => readEnv(fake)).toThrow(/AI_PROVIDER/);
    expect(() => readEnv({ ...fake, AI_ENABLED: "false" })).toThrow(/AI_PROVIDER/);
    expect(readEnv({ ...fake, E2E: "1" }).AI_PROVIDER).toBe("fake");
    expect(readEnv({ ...fake, NODE_ENV: "test" }).AI_PROVIDER).toBe("fake");
  });
  it.each(["-1", "1.5", "many"])("refuses AI_DAILY_LIMIT=%s", (v) => expect(() => readEnv({ AI_DAILY_LIMIT: v })).toThrow(/AI_DAILY_LIMIT/));
});
