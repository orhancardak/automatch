import "server-only";
import { z } from "zod";
import type { Env } from "../env";
import { HttpError, json, logRequest, readJson } from "../http";
import { DailyCap, visitorKey, WindowCounter } from "../limits";
import { anthropicProvider } from "./anthropic";
import { READERS } from "./contract";
import { fakeProvider } from "./fake";
import type { AiProvider } from "./provider";
import { AI_TIMEOUT_MS, parsePreferences } from "./service";

export const BODY_LIMIT = 4 * 1024, TEXT_LIMIT = 500;
/** Per visitor and minute. Above the first the rules answer alone, above the second the request is refused. */
export const AI_PER_MINUTE = 10, REQUESTS_PER_MINUTE = 60;

const bodySchema = z.object({ text: z.string().refine((t) => t.trim() !== ""), reader: z.enum(READERS).default("ai") });

/** Null when AI is off. */
export function createProvider(env: Env): AiProvider | null {
  if (!env.AI_ENABLED) return null;
  return env.AI_PROVIDER === "fake" ? fakeProvider : anthropicProvider({ apiKey: env.AI_API_KEY!, model: env.AI_MODEL! });
}

/** Everything that changes between the site and a test is passed in. */
export function createParseHandler(env: Env, { provider = createProvider(env), timeoutMs = AI_TIMEOUT_MS, now = Date.now }: { provider?: AiProvider | null; timeoutMs?: number; now?: () => number } = {}) {
  const visitors = new WindowCounter(60_000);
  const daily = new DailyCap(env.AI_DAILY_LIMIT);

  return async function POST(request: Request): Promise<Response> {
    const requestId = crypto.randomUUID(), started = performance.now();
    const log = (status: number, extra: { source?: string; ai?: string; code?: string }) => logRequest({ requestId, route: "/api/parse", status, ms: Math.round(performance.now() - started), ...extra });
    try {
      const visitor = visitorKey(request.headers, env.TRUSTED_IP_HEADER);
      const { count, retryAfterMs } = visitor === null ? { count: 0, retryAfterMs: 0 } : visitors.hit(visitor, now());
      if (count > REQUESTS_PER_MINUTE) throw new HttpError("RATE_LIMITED", { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) });

      const body = bodySchema.safeParse(await readJson(request, BODY_LIMIT));
      if (!body.success) throw new HttpError("INVALID_BODY");
      const { text, reader } = body.data;
      if (text.length > TEXT_LIMIT) throw new HttpError("TEXT_TOO_LONG");

      const wanted = provider !== null && reader === "ai";
      const allowed = wanted && count <= AI_PER_MINUTE && daily.take(now());
      const { result, ai } = await parsePreferences(text, allowed ? provider : null, timeoutMs);
      log(200, { source: result.source, ai: wanted && !allowed ? "limited" : ai });
      return json(result, requestId);
    } catch (error) {
      const known = error instanceof HttpError ? error : new HttpError("INTERNAL");
      // Only the kind of an unexpected error is logged, because its message could repeat the visitor's text.
      log(known.status, { code: error === known ? known.code : `INTERNAL:${error instanceof Error ? error.name : "unknown"}` });
      return json({ error: { code: known.code } }, requestId, known.status, known.headers);
    }
  };
}
