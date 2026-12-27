import "server-only";
import { parseText } from "@/lib/text/parse";
import type { AiAnswer } from "./ai-schema";
import { AiError, type AiProvider } from "./provider";

/**
 * Stands in for a model in tests, without any network. By default it answers that it has nothing to add.
 * These words in the text choose another behaviour:
 * fake:timeout, fake:error, fake:invalid, fake:conflict (reads twice the budget the rules read).
 */
export const fakeProvider: AiProvider = {
  async extract(text, signal) {
    const answer: AiAnswer = {
      budgetTry: null, budgetQuote: null, kmPerYear: null, kmQuote: null, cityShare: null, people: null,
      powertrains: null, transmissions: null, bodyTypes: null, canCharge: null,
      weights: { price: null, runningCost: null, safety: null, space: null, performance: null, emissions: null },
      wantsReliability: false, notUnderstood: [],
    };
    if (text.includes("fake:timeout")) return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
    if (text.includes("fake:error")) throw new AiError("http_500");
    if (text.includes("fake:invalid")) return { budgetTry: "a lot" };
    if (text.includes("fake:conflict")) {
      const budget = parseText(text).preferences.budgetTry;
      if (budget) return { ...answer, budgetTry: budget * 2, budgetQuote: text.match(/\d[\d.,]*/)?.[0] ?? null };
    }
    return answer;
  },
};
