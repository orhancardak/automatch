/** Pure ranking engine: no network, files, clock, randomness or React. Rounding happens only on screen. */
import { BUDGET_RELAX, EMISSIONS, MIN_DATA_SHARE, OLD_PRICE_DAYS, PERFORMANCE, PRICE, RUNNING_COST, SHORT_TRIPS, SPACE } from "./constants";
import { runningCost } from "./cost";
import { matchModel } from "./issues";
import { CRITERIA } from "./domain";
import type { Assumptions, AssumptionsFile, Car, Criterion, CriterionResult, Elimination, EliminatedCar, ModelFile, Powertrain, Preferences, RankChange, RankedCar, RankResult, Relaxation, RunningCost, Warning } from "./types";

export { runningCost, homeChargeShare, phevElectricShare } from "./cost";
export { generationHistory, matchModel, matchPackage, partsFor, personalTriggers } from "./issues";
export * from "./constants";

const clamp = (n: number) => Math.min(100, Math.max(0, n));
const DAY = 86_400_000;

/** Turns the sourced data file into plain numbers. A missing real-world factor becomes 1. */
export function toAssumptions(file: AssumptionsFile, today: string): Assumptions {
  const f = file.realWorldFactor;
  const of = (p: Powertrain) => f[p]?.value ?? 1;
  return {
    petrolTry: file.petrolTry.value, dieselTry: file.dieselTry.value, lpgTry: file.lpgTry.value,
    homeElectricityTry: file.homeElectricityTry.value, publicElectricityTry: file.publicElectricityTry.value,
    realWorldFactor: { petrol: of("petrol"), diesel: of("diesel"), lpg: of("lpg"), hybrid: of("hybrid"), phev: of("phev"), bev: of("bev") },
    today,
  };
}

export const ncapAverage = (car: Car) => (car.ncap ? (car.ncap.adult + car.ncap.child + car.ncap.vulnerable + car.ncap.assist) / 4 : null);

function rawValue(k: Criterion, car: Car, cost: RunningCost): number | null {
  switch (k) {
    case "price": return car.priceTry;
    case "runningCost": return cost.yearlyTry;
    case "safety": return ncapAverage(car);
    case "space": return car.bootLitres;
    case "performance": return car.accel0100;
    case "emissions": return car.co2;
  }
}
function subScore(k: Criterion, raw: number, budget: number): number {
  switch (k) {
    case "price": return clamp(100 - (PRICE.dropPoints * (raw / budget - PRICE.fullScoreShare)) / PRICE.fullScoreShare);
    case "runningCost": return 100 / (1 + (raw * RUNNING_COST.years) / budget / RUNNING_COST.halfScoreRatio);
    case "safety": return clamp(raw);
    case "space": return clamp(((raw - SPACE.zeroLitres) / SPACE.spanLitres) * 100);
    case "performance": return clamp(((PERFORMANCE.zeroSeconds - raw) / PERFORMANCE.spanSeconds) * 100);
    case "emissions": return clamp(((EMISSIONS.zeroGrams - raw) / EMISSIONS.zeroGrams) * 100);
  }
}

/** All weights 0 means the user has no preference between criteria, so they count equally. */
function weightsOf(p: Preferences): Record<Criterion, number> {
  return CRITERIA.some((k) => p.weights[k] > 0) ? p.weights : { price: 1, runningCost: 1, safety: 1, space: 1, performance: 1, emissions: 1 };
}

function score(car: Car, p: Preferences, cost: RunningCost) {
  const weights = weightsOf(p);
  const rows = CRITERIA.map((criterion): CriterionResult => {
    const raw = rawValue(criterion, car, cost);
    return { criterion, raw, score: raw === null ? null : subScore(criterion, raw, p.budgetTry), weight: weights[criterion], contribution: 0 };
  });
  const usable = rows.filter((r) => r.score !== null && r.weight > 0);
  const used = usable.reduce((s, r) => s + r.weight, 0);
  const all = rows.reduce((s, r) => s + r.weight, 0);
  for (const r of usable) r.contribution = (r.weight * r.score!) / used;
  const byContribution = usable.filter((r) => r.contribution > 0).sort((x, y) => y.contribution - x.contribution);
  const byScore = [...usable].sort((x, y) => x.score! - y.score!);
  const strongest = byContribution.slice(0, 2).map((r) => r.criterion);
  return {
    total: usable.reduce((s, r) => s + r.contribution, 0), dataShare: used / all, strongest,
    criteria: Object.fromEntries(rows.map((r) => [r.criterion, r])) as Record<Criterion, CriterionResult>,
    // Never name one criterion as both a strength and the weakness.
    weakest: byScore.find((r) => !strongest.includes(r.criterion))?.criterion ?? null,
    missing: rows.filter((r) => r.score === null).map((r) => r.criterion),
  };
}

function eliminate(car: Car, p: Preferences, dataShare: number, missing: Criterion[]): Elimination[] {
  const out: Elimination[] = [];
  if (car.priceTry === null) out.push({ code: "PRICE_UNKNOWN" });
  else if (car.priceTry > p.budgetTry) out.push({ code: "OVER_BUDGET", actual: car.priceTry, limit: p.budgetTry });
  if (car.seats < p.people) out.push({ code: "NOT_ENOUGH_SEATS", actual: car.seats, limit: p.people });
  if (p.powertrains.length && !p.powertrains.includes(car.powertrain)) out.push({ code: "FUEL_NOT_WANTED", actual: car.powertrain, wanted: p.powertrains });
  if (p.transmissions.length && !p.transmissions.includes(car.transmission)) out.push({ code: "TRANSMISSION_NOT_WANTED", actual: car.transmission, wanted: p.transmissions });
  if (p.bodyTypes.length && !p.bodyTypes.includes(car.bodyType)) out.push({ code: "BODY_NOT_WANTED", actual: car.bodyType, wanted: p.bodyTypes });
  if (dataShare < MIN_DATA_SHARE) out.push({ code: "NOT_ENOUGH_DATA", actual: dataShare, limit: MIN_DATA_SHARE, missing });
  return out;
}

function warningsFor(car: Car, p: Preferences, a: Assumptions, model: ModelFile | undefined): Warning[] {
  const out: Warning[] = [];
  if (car.powertrain === "diesel" && p.kmPerYear < SHORT_TRIPS.maxKm && p.cityShare > SHORT_TRIPS.minCityShare)
    out.push({ code: "DIESEL_SHORT_TRIPS", kmPerYear: p.kmPerYear, cityShare: p.cityShare });
  if (!p.canCharge && car.powertrain === "bev") out.push({ code: "BEV_NO_CHARGER" });
  if (!p.canCharge && car.powertrain === "phev") out.push({ code: "PHEV_NO_CHARGER" });
  const { issues, recalls } = matchModel(car, model);
  for (const { issue, match } of issues)
    if (match === "match" && issue.severity !== "annoying" && (issue.status === "open" || issue.status === "unknown"))
      out.push({ code: "KNOWN_ISSUE", issueId: issue.id, severity: issue.severity, match });
  for (const { recall, match } of recalls) if (match === "match") out.push({ code: "RECALL", recallId: recall.id, match });
  const priceSource = car.sources[car.fieldSources.priceTry ?? -1];
  if (car.priceTry !== null && priceSource) {
    const days = Math.floor((Date.parse(a.today) - Date.parse(priceSource.retrievedAt)) / DAY);
    if (days > OLD_PRICE_DAYS) out.push({ code: "OLD_PRICE", date: priceSource.retrievedAt, days });
  }
  return out;
}

/** The single entry point. Results, comparison and scenario pages all call this. */
export function rank(cars: readonly Car[], p: Preferences, a: Assumptions, models: readonly ModelFile[] = []): RankResult {
  const byGeneration = new Map(models.map((m) => [m.generationId, m]));
  const ranked: RankedCar[] = [], eliminated: EliminatedCar[] = [];
  for (const car of cars) {
    const cost = runningCost(car, p, a);
    const { dataShare, ...result } = score(car, p, cost);
    const reasons = eliminate(car, p, dataShare, result.missing);
    if (reasons.length) eliminated.push({ car, reasons, cost });
    else ranked.push({ car, rank: 0, ...result, cost, warnings: warningsFor(car, p, a, byGeneration.get(car.generationId ?? "")) });
  }
  ranked.sort((x, y) => y.total - x.total || (x.cost.yearlyTry ?? Infinity) - (y.cost.yearlyTry ?? Infinity) || x.car.priceTry! - y.car.priceTry! || (x.car.id < y.car.id ? -1 : 1));
  ranked.forEach((r, i) => { r.rank = i + 1; });
  eliminated.sort((x, y) => x.reasons.length - y.reasons.length || (x.car.priceTry ?? Infinity) - (y.car.priceTry ?? Infinity) || (x.car.id < y.car.id ? -1 : 1));
  return { ranked, eliminated, relaxations: relaxations(eliminated) };
}

/** For each condition: how many cars does loosening only that one bring back? */
function relaxations(eliminated: EliminatedCar[]): Relaxation[] {
  const only = (code: Elimination["code"]) => eliminated.filter((e) => e.reasons.length === 1 && e.reasons[0]!.code === code);
  const out: Relaxation[] = [];
  const add = (code: Relaxation["code"], gain: number, patch: Partial<Preferences>) => { if (gain > 0) out.push({ code, gain, patch }); };
  const prices = only("OVER_BUDGET").map((e) => e.car.priceTry!).sort((x, y) => x - y);
  const target = prices.slice(0, BUDGET_RELAX.cars).filter((x) => x <= prices[0]! * BUDGET_RELAX.stretch).at(-1);
  if (target !== undefined) {
    const budgetTry = Math.ceil(target / BUDGET_RELAX.roundTo) * BUDGET_RELAX.roundTo;
    add("OVER_BUDGET", prices.filter((x) => x <= budgetTry).length, { budgetTry });
  }
  const seats = only("NOT_ENOUGH_SEATS").map((e) => e.car.seats);
  if (seats.length) { const people = Math.max(...seats); add("NOT_ENOUGH_SEATS", seats.filter((s) => s >= people).length, { people }); }
  add("FUEL_NOT_WANTED", only("FUEL_NOT_WANTED").length, { powertrains: [] });
  add("TRANSMISSION_NOT_WANTED", only("TRANSMISSION_NOT_WANTED").length, { transmissions: [] });
  add("BODY_NOT_WANTED", only("BODY_NOT_WANTED").length, { bodyTypes: [] });
  return out.sort((x, y) => y.gain - x.gain);
}

/** What changed between two rankings of the same catalogue, in the order of the new one. */
export function compareRanks(before: RankResult, after: RankResult): RankChange[] {
  const old = new Map(before.ranked.map((r) => [r.car.id, r]));
  const rows = after.ranked.map((r): RankChange => {
    const o = old.get(r.car.id);
    old.delete(r.car.id);
    let driver: Criterion | null = null, most = 1e-9;
    if (o) for (const k of CRITERIA) {
      const d = Math.abs(r.criteria[k].contribution - o.criteria[k].contribution);
      if (d > most) { most = d; driver = k; }
    }
    return { id: r.car.id, before: o?.rank ?? null, after: r.rank, moved: o ? o.rank - r.rank : null, totalBefore: o?.total ?? null, totalAfter: r.total, yearlyBefore: o?.cost.yearlyTry ?? null, yearlyAfter: r.cost.yearlyTry, driver };
  });
  for (const o of old.values()) rows.push({ id: o.car.id, before: o.rank, after: null, moved: null, totalBefore: o.total, totalAfter: null, yearlyBefore: o.cost.yearlyTry, yearlyAfter: null, driver: null });
  return rows;
}
