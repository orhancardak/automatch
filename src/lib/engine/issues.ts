import type { AppliesTo, Car, MatchedIssue, MatchedRecall, MatchState, ModelFile } from "./types";

const COVERS_TURKEY = new Set(["TR", "EU", "EUROPE", "WORLD", "GLOBAL"]);
/** Months compare as text once cut to YYYY-MM. */
const month = (d: string) => d.slice(0, 7);

/** The only place that decides whether an issue or a recall belongs to a package. Null = it does not. */
export function matchPackage(car: Car, a: AppliesTo): MatchState | null {
  let state: MatchState = "match";
  for (const [codes, own] of [[a.engineCodes, car.engineCode], [a.transmissionCodes, car.transmissionCode]] as const) {
    if (!codes.length) continue;
    if (own === null) state = "unknown";
    else if (!codes.some((c) => c.toLowerCase() === own.toLowerCase())) return null;
  }
  if (a.producedTo) {
    if (!car.productionFrom) state = "unknown";
    else if (month(car.productionFrom) > month(a.producedTo)) return null;
  }
  if (a.producedFrom) {
    if (car.productionTo && month(car.productionTo) < month(a.producedFrom)) return null;
    if (!car.productionFrom) state = "unknown";
  }
  if (a.markets.length && !a.markets.some((m) => COVERS_TURKEY.has(m.toUpperCase()))) state = "unknown";
  return state;
}

export function matchModel(car: Car, model: ModelFile | undefined): { issues: MatchedIssue[]; recalls: MatchedRecall[] } {
  if (!model || model.generationId !== car.generationId) return { issues: [], recalls: [] };
  return {
    issues: model.issues.flatMap((issue) => { const match = matchPackage(car, issue.appliesTo); return match ? [{ issue, match }] : []; }),
    recalls: model.recalls.flatMap((recall) => { const match = matchPackage(car, recall.appliesTo); return match ? [{ recall, match }] : []; }),
  };
}
