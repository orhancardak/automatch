import { env } from "@/server/env";
import { createParseHandler } from "@/server/parse/handler";

/** Room for the 8 second model limit. */
export const maxDuration = 15;

/** Built on the first request, not at import, so that `next build` does not need the server's settings. */
let handler: ReturnType<typeof createParseHandler> | undefined;
export const POST = (request: Request) => (handler ??= createParseHandler(env()))(request);
