import "server-only";
import type { ParsedPreferences, ParseResult } from "@/lib/engine/types";
import { fold, parseText } from "@/lib/text/parse";
import { aiAnswerSchema, type AiAnswer } from "./ai-schema";
import type { ParseResponse } from "./contract";
import { AiError, type AiProvider } from "./provider";

export const AI_TIMEOUT_MS = 8_000;

const words = (s: string) => fold(s).replace(/\s+/g, " ").trim();
/** A number counts only if the model can point at the words that state it. This keeps invented budgets out. */
function quoted(text: string, quote: string | null): boolean {
  const q = words(quote ?? "");
  return q !== "" && words(text).includes(q) && /\d|\b(?:bin|yuz|milyon|bucuk|yarim|thousand|hundred|million|half)/.test(q);
}
const differs = (a: number, b: number) => Math.abs(a - b) > 0.01 * Math.max(a, b);

/** The rules win wherever they found something. The AI fills the gaps, and a different number becomes a conflict. */
export function mergeAnswer(text: string, rules: ParseResult, ai: AiAnswer): ParseResponse {
  const { weights, notUnderstood } = ai;
  const found: ParsedPreferences = {};
  if (ai.budgetTry !== null && quoted(text, ai.budgetQuote)) found.budgetTry = Math.round(ai.budgetTry);
  if (ai.kmPerYear !== null && quoted(text, ai.kmQuote)) found.kmPerYear = Math.round(ai.kmPerYear / 100) * 100;
  if (ai.cityShare !== null) found.cityShare = ai.cityShare;
  if (ai.people !== null) found.people = ai.people;
  if (ai.powertrains) found.powertrains = ai.powertrains;
  if (ai.transmissions) found.transmissions = ai.transmissions.length === 2 ? [] : ai.transmissions;
  if (ai.bodyTypes) found.bodyTypes = ai.bodyTypes;
  if (ai.canCharge !== null) found.canCharge = ai.canCharge;
  const aiWeights = Object.fromEntries(Object.entries(weights).filter(([, v]) => v !== null)) as NonNullable<ParsedPreferences["weights"]>;

  const conflicts: ParseResponse["conflicts"] = [];
  for (const field of ["budgetTry", "kmPerYear", "people"] as const) {
    const a = rules.preferences[field], b = found[field];
    if (a !== undefined && b !== undefined && differs(a, b)) conflicts.push({ field, rules: a, ai: b });
  }

  const preferences: ParsedPreferences = { ...found, ...rules.preferences };
  const allWeights = { ...aiWeights, ...rules.preferences.weights };
  if (Object.keys(allWeights).length) preferences.weights = allWeights;
  const wantsReliability = rules.wantsReliability || ai.wantsReliability;

  // The list always holds the visitor's own words. It shrinks only when the AI really added something.
  const added = Object.keys(preferences).length > Object.keys(rules.preferences).length
    || Object.keys(allWeights).length > Object.keys(rules.preferences.weights ?? {}).length || wantsReliability !== rules.wantsReliability;
  const open = notUnderstood.map(words).filter(Boolean);
  const unknown = added ? rules.unknown.filter((u) => open.some((o) => o.includes(words(u)) || words(u).includes(o))) : rules.unknown;

  return { preferences, unknown, wantsReliability, budgetMissing: preferences.budgetTry === undefined, source: "ai", conflicts };
}

/** `ai` is a code for the log: "off", "ok" or why the rules were used alone. */
export async function parsePreferences(text: string, provider: AiProvider | null, timeoutMs = AI_TIMEOUT_MS): Promise<{ result: ParseResponse; ai: string }> {
  const rules = parseText(text);
  const fallback = (ai: string) => ({ result: { ...rules, source: "rules", conflicts: [] } satisfies ParseResponse, ai });
  if (!provider) return fallback("off");

  const abort = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  try {
    // The race ends the wait even if a provider ignores the signal.
    const answer = await Promise.race([
      provider.extract(text, abort.signal),
      new Promise<never>((_, reject) => { timer = setTimeout(() => { reject(new AiError("timeout")); abort.abort(); }, timeoutMs); }),
    ]);
    const valid = aiAnswerSchema.safeParse(answer);
    return valid.success ? { result: mergeAnswer(text, rules, valid.data), ai: "ok" } : fallback("invalid");
  } catch (error) {
    return fallback(error instanceof AiError ? error.reason : error instanceof SyntaxError ? "invalid" : "failed");
  } finally {
    clearTimeout(timer);
  }
}
