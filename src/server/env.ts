import "server-only";
import { z } from "zod";

/** An empty line in a .env file means "not set". */
const text = z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().optional());
const flag = text.pipe(z.enum(["true", "false"], "must be true or false").default("false")).transform((v) => v === "true");

const schema = z.object({
  AI_ENABLED: flag,
  AI_PROVIDER: text.pipe(z.enum(["anthropic", "fake"], "must be anthropic or fake").default("anthropic")),
  AI_MODEL: text,
  AI_API_KEY: text,
  AI_DAILY_LIMIT: text.pipe(z.string().regex(/^\d{1,7}$/, "must be a whole number").default("200")).transform(Number),
  TRUSTED_IP_HEADER: text.pipe(z.string().regex(/^[A-Za-z0-9-]+$/, "must be a header name").toLowerCase().optional()),
  E2E: text, NODE_ENV: text,
}).superRefine((e, ctx) => {
  const fail = (key: string, message: string) => ctx.addIssue({ code: "custom", path: [key], message });
  const live = e.NODE_ENV === "production" && e.E2E !== "1";
  if (e.AI_PROVIDER === "fake" && live) fail("AI_PROVIDER", "fake is for tests and is refused in production");
  if (!e.AI_ENABLED) return;
  if (e.AI_PROVIDER === "anthropic") {
    if (!e.AI_MODEL) fail("AI_MODEL", "is required when AI_ENABLED=true");
    if (!e.AI_API_KEY) fail("AI_API_KEY", "is required when AI_ENABLED=true");
  }
  if (live && !e.TRUSTED_IP_HEADER) fail("TRUSTED_IP_HEADER", "is required in production when AI_ENABLED=true, otherwise requests cannot be limited per visitor");
});
export type Env = z.infer<typeof schema>;

/** Throws one readable message that names every wrong variable and never repeats a value. */
export function readEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  throw new Error(`Invalid environment variables:\n${result.error.issues.map((i) => `- ${i.path.join(".")} ${i.message}`).join("\n")}\nSee .env.example.`);
}

let cached: Env | undefined;
export const env = (): Env => (cached ??= readEnv(process.env));
