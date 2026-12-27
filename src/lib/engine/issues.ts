import { HIGH_KM, SHORT_TRIPS } from "./constants";
import type { AppliesTo, Car, Issue, MatchedIssue, MatchedRecall, MatchState, ModelFile, Part, Preferences, Recall, UseTrigger } from "./types";

const COVERS_TURKEY = new Set(["TR", "EU", "EUROPE", "WORLD", "GLOBAL"]);
/** Months compare as text once cut to YYYY-MM. */
const month = (d: string) => d.slice(0, 7);

/** Without a published build date: a model-year car is built no earlier than January of the year before. */
const earliestBuild = (car: Car) => car.productionFrom ?? `${car.modelYear - 1}-01`;

/** The only place that decides whether an issue or a recall belongs to a package. Null = it does not. */
export function matchPackage(car: Car, a: AppliesTo): MatchState | null {
  let state: MatchState = "match";
  for (const [codes, own] of [[a.engineCodes, car.engineCode], [a.transmissionCodes, car.transmissionCode]] as const) {
    if (!codes.length) continue;
    if (own === null) state = "unknown";
    else if (!codes.some((c) => c.toLowerCase() === own.toLowerCase())) return null;
  }
  if (a.producedTo) {
    if (month(earliestBuild(car)) > month(a.producedTo)) return null;
    if (!car.productionFrom) state = "unknown";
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

/** Issues and recalls of the same generation that do not affect this package, usually older production. */
export function generationHistory(car: Car, model: ModelFile | undefined): { issues: Issue[]; recalls: Recall[] } {
  if (!model || model.generationId !== car.generationId) return { issues: [], recalls: [] };
  return { issues: model.issues.filter((i) => !matchPackage(car, i.appliesTo)), recalls: model.recalls.filter((r) => !matchPackage(car, r.appliesTo)) };
}

/** Which triggers of an issue describe this user. Triggers we do not ask about are never returned. */
export function personalTriggers(issue: Issue, p: Preferences): UseTrigger[] {
  const mine: Partial<Record<UseTrigger, boolean>> = {
    short_trips: p.kmPerYear < SHORT_TRIPS.maxKm && p.cityShare > SHORT_TRIPS.minCityShare,
    city: p.cityShare > SHORT_TRIPS.minCityShare, motorway: p.cityShare < 1 - SHORT_TRIPS.minCityShare,
    high_mileage: p.kmPerYear >= HIGH_KM, fast_charging: !p.canCharge,
  };
  return issue.triggers.filter((t) => mine[t]);
}

/** Part prices that fit this package. A part for a named engine is shown only when the package has that engine code. */
export function partsFor(car: Car, model: ModelFile | undefined): Part[] {
  if (!model || model.generationId !== car.generationId) return [];
  return model.parts.filter((x) => (!x.powertrains.length || x.powertrains.includes(car.powertrain))
    && (!x.engineCodes.length || (car.engineCode !== null && x.engineCodes.some((c) => c.toLowerCase() === car.engineCode!.toLowerCase()))));
}
