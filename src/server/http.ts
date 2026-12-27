import "server-only";

export type ErrorCode = "UNSUPPORTED_MEDIA_TYPE" | "BODY_TOO_LARGE" | "INVALID_JSON" | "INVALID_BODY" | "TEXT_TOO_LONG" | "RATE_LIMITED" | "INTERNAL";
const STATUS: Record<ErrorCode, number> = {
  UNSUPPORTED_MEDIA_TYPE: 415, BODY_TOO_LARGE: 413, INVALID_JSON: 400, INVALID_BODY: 400, TEXT_TOO_LONG: 400, RATE_LIMITED: 429, INTERNAL: 500,
};

/** An answer the client may see: a code, nothing else. */
export class HttpError extends Error {
  readonly status: number;
  constructor(readonly code: ErrorCode, readonly headers: Record<string, string> = {}) { super(code); this.status = STATUS[code]; }
}

export function json(body: unknown, requestId: string, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Request-Id": requestId, ...headers } });
}

/** Reads a JSON body and stops as soon as it is larger than `limit` bytes, whatever Content-Length claims. */
export async function readJson(request: Request, limit: number): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") throw new HttpError("UNSUPPORTED_MEDIA_TYPE");
  if (Number(request.headers.get("content-length")) > limit) throw new HttpError("BODY_TOO_LARGE");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, body = "";
  const reader = request.body?.getReader();
  try {
    for (let part = await reader?.read(); part && !part.done; part = await reader?.read()) {
      size += part.value.byteLength;
      if (size > limit) { void reader?.cancel().catch(() => {}); throw new HttpError("BODY_TOO_LARGE"); }
      body += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    throw error instanceof HttpError ? error : new HttpError("INVALID_JSON");
  }
}

/** One JSON line per request. Never pass user text, an IP address or model output. */
export function logRequest(entry: { requestId: string; route: string; status: number; ms: number; source?: string; ai?: string; code?: string }) {
  console.log(JSON.stringify(entry));
}
