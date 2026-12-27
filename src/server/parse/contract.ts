import type { ParseResult } from "@/lib/engine/types";

/**
 * Answer of POST /api/parse. Types only, so the browser may import this file.
 * `preferences` always holds the rules value; `conflicts` lists numbers the AI read differently.
 */
export interface ParseResponse extends ParseResult {
  source: "rules" | "ai";
  conflicts: { field: "budgetTry" | "kmPerYear" | "people"; rules: number; ai: number }[];
}
