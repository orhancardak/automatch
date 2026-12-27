import type { ParseResult } from "@/lib/engine/types";

export const READERS = ["rules", "ai"] as const;
/** Who reads the text. The visitor picks this. */
export type Reader = (typeof READERS)[number];

/**
 * Answer of POST /api/parse. No secrets here, so the browser may import this file.
 * `preferences` always holds the rules value; `conflicts` lists numbers the AI read differently.
 */
export interface ParseResponse extends ParseResult {
  source: "rules" | "ai";
  conflicts: { field: "budgetTry" | "kmPerYear" | "people"; rules: number; ai: number }[];
}
