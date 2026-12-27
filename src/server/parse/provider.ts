import "server-only";

/** The only thing the rest of the code knows about a model. The answer is untrusted: the caller validates it. */
export interface AiProvider {
  /** Reads preferences out of the text. Rejects on any failure and stops when the signal fires. */
  extract(text: string, signal: AbortSignal): Promise<unknown>;
}

/** `reason` is a short code that is safe to log. */
export class AiError extends Error {
  constructor(readonly reason: string) { super(reason); }
}
