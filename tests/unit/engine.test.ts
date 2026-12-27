import { describe, expect, it } from "vitest";
import { compareRanks, generationHistory, matchModel, matchPackage, partsFor, personalTriggers, rank, runningCost } from "@/lib/engine";
import { CRITERIA } from "@/lib/engine/types";
import type { AppliesTo, Car, Preferences } from "@/lib/engine/types";
import { assumptions, car, prefs } from "./fixtures";

const A = car({ id: "a", priceTry: 1_100_000, bootLitres: 450, accel0100: 10, co2: 136 });
const B = car({
  id: "b", powertrain: "bev", priceTry: 1_450_000, bootLitres: 400, accel0100: 8, co2: 0,
  ncap: { adult: 88, child: 88, vulnerable: 88, assist: 88, stars: 5, year: 2025 },
  consumption: { fuelCombined: null, fuelCity: null, fuelHighway: null, electricCombined: 16, chargeSustaining: null },
});
const weights = { price: 4, runningCost: 5, safety: 3, space: 2, performance: 1, emissions: 1 };

describe("worked example, SPEC 4", () => {
  it.each([
    [5_000, 18_000, 67.24, 8_000, 66.7, "a"],
    [15_000, 54_000, 60.21, 24_000, 62.13, "b"],
    [40_000, 144_000, 52.74, 64_000, 55.32, "b"],
  ])("%i km", (kmPerYear, fuelA, totalA, fuelB, totalB, first) => {
    const { ranked } = rank([A, B], prefs({ kmPerYear, weights }), assumptions);
    const a = ranked.find((r) => r.car.id === "a")!, b = ranked.find((r) => r.car.id === "b")!;
    expect(a.cost.yearlyTry).toBeCloseTo(fuelA, 6);
    expect(b.cost.yearlyTry).toBeCloseTo(fuelB, 6);
    expect(a.total).toBeCloseTo(totalA, 2);
    expect(b.total).toBeCloseTo(totalB, 2);
    expect(ranked[0]!.car.id).toBe(first);
  });
});

/** A spread of cars and preferences, generated the same way every time. */
const fuels = ["petrol", "diesel", "lpg", "hybrid", "bev"] as const, bodies = ["hatchback", "sedan", "suv"] as const;
const fleet: Car[] = Array.from({ length: 40 }, (_, i) => {
  const powertrain = fuels[i % 5]!;
  return car({
    id: `c${i}`, powertrain, bodyType: bodies[i % 3]!, transmission: i % 4 ? "automatic" : "manual", seats: i % 9 ? 5 : 7,
    priceTry: i === 7 ? null : 700_000 + ((i * 97_000) % 2_100_000), bootLitres: i % 11 ? 250 + ((i * 37) % 420) : null, accel0100: 6 + (i % 8), co2: powertrain === "bev" ? 0 : 90 + i * 2,
    ncap: i % 6 ? { adult: 70 + (i % 25), child: 80, vulnerable: 70, assist: 60 + (i % 30), stars: 4, year: 2024 } : null,
    consumption: { fuelCombined: powertrain === "bev" ? null : 4 + (i % 5), fuelCity: null, fuelHighway: null, electricCombined: powertrain === "bev" ? 14 + (i % 6) : null, chargeSustaining: null },
  });
});
const cases: Preferences[] = [
  prefs(), prefs({ budgetTry: 2_500_000, kmPerYear: 45_000, weights }), prefs({ people: 7 }), prefs({ powertrains: ["diesel", "bev"], transmissions: ["automatic"] }),
  prefs({ budgetTry: 2_000_000, bodyTypes: ["suv"], weights: { price: 0, runningCost: 0, safety: 0, space: 0, performance: 0, emissions: 0 } }), prefs({ budgetTry: 1 }), prefs({ kmPerYear: 0, budgetTry: 3e6 }),
];
const ids = (l: { car: Car }[]) => l.map((r) => r.car.id);

describe.each(cases.map((p, i) => [i, p] as const))("invariants, SPEC 6, case %i", (_, p) => {
  const base = rank(fleet, p, assumptions);
  it("is deterministic", () => expect(rank(fleet, p, assumptions)).toEqual(base));
  it("puts every car in exactly one list", () => expect([...ids(base.ranked), ...ids(base.eliminated)].sort()).toEqual(fleet.map((c) => c.id).sort()));
  it("never eliminates more cars for budget when the budget grows", () => {
    const over = (budgetTry: number) => rank(fleet, { ...p, budgetTry }, assumptions).eliminated.filter((e) => e.reasons.some((r) => r.code === "OVER_BUDGET")).length;
    expect(over(p.budgetTry * 1.5)).toBeLessThanOrEqual(over(p.budgetTry));
  });
  it("adds up to the total", () => { for (const r of base.ranked) expect(CRITERIA.reduce((s, k) => s + r.criteria[k].contribution, 0)).toBeCloseTo(r.total, 9); });
  it("ignores a common factor on the weights", () => {
    const doubled = Object.fromEntries(CRITERIA.map((k) => [k, p.weights[k] * 2])) as Preferences["weights"];
    const other = rank(fleet, { ...p, weights: doubled }, assumptions);
    base.ranked.forEach((r, i) => { expect(other.ranked[i]!.car.id).toBe(r.car.id); expect(other.ranked[i]!.total).toBeCloseTo(r.total, 9); });
  });
  it("does not change scores when the list changes", () => {
    const half = rank(fleet.slice(0, 20), p, assumptions);
    for (const r of half.ranked) expect(base.ranked.find((x) => x.car.id === r.car.id)!.total).toBe(r.total);
  });
  it("keeps its relaxation promises", () => {
    for (const x of base.relaxations) expect(rank(fleet, { ...p, ...x.patch }, assumptions).ranked.length).toBe(base.ranked.length + x.gain);
  });
});

describe("scoring", () => {
  it("suggests a budget near the cheapest missing car, not three cars at any price", () => {
    const at = (...prices: number[]) => rank(prices.map((priceTry, i) => ({ ...A, id: `c${i}`, priceTry })), prefs({ budgetTry: 2_000_000 }), assumptions).relaxations.find((r) => r.code === "OVER_BUDGET");
    expect(at(3_426_000, 3_734_000, 5_780_000)).toMatchObject({ gain: 2, patch: { budgetTry: 3_750_000 } });
    expect(at(2_020_000, 2_050_000, 2_100_000, 2_110_000)).toMatchObject({ gain: 3, patch: { budgetTry: 2_100_000 } });
  });
  it("does not put the thirstier of two equal cars first", () => {
    const thirsty = car({ id: "a-thirsty", consumption: { ...A.consumption, fuelCombined: 7 } }), thrifty = car({ id: "b-thrifty", consumption: { ...A.consumption, fuelCombined: 5 } });
    for (const w of [3, 0]) expect(ids(rank([thirsty, thrifty], prefs({ weights: { ...weights, runningCost: w } }), assumptions).ranked)[0]).toBe("b-thrifty");
  });
  it("ignores a criterion with weight 0", () => {
    const p = prefs({ weights: { ...weights, space: 0 } });
    expect(rank([{ ...A, bootLitres: 900 }], p, assumptions).ranked[0]!.total).toBe(rank([A], p, assumptions).ranked[0]!.total);
  });
  it("leaves missing data out of the total and names it", () => {
    const r = rank([{ ...A, ncap: null }], prefs(), assumptions).ranked[0]!;
    expect(r.missing).toEqual(["safety"]);
    expect(r.criteria.safety).toMatchObject({ score: null, contribution: 0 });
  });
  it("returns every reason with its values", () => {
    const { eliminated } = rank([car({ id: "x", priceTry: 2_000_000, powertrain: "diesel", transmission: "manual", bodyType: "suv", ncap: null, bootLitres: null, accel0100: null })],
      prefs({ people: 6, powertrains: ["bev"], transmissions: ["automatic"], bodyTypes: ["sedan"] }), assumptions);
    expect(eliminated[0]!.reasons).toEqual([
      { code: "OVER_BUDGET", actual: 2_000_000, limit: 1_500_000 }, { code: "NOT_ENOUGH_SEATS", actual: 5, limit: 6 },
      { code: "FUEL_NOT_WANTED", actual: "diesel", wanted: ["bev"] }, { code: "TRANSMISSION_NOT_WANTED", actual: "manual", wanted: ["automatic"] },
      { code: "BODY_NOT_WANTED", actual: "suv", wanted: ["sedan"] }, { code: "NOT_ENOUGH_DATA", actual: 0.5, limit: 0.6, missing: ["safety", "space", "performance"] },
    ]);
  });
  it("reports how far each car moved and why", () => {
    const at = (kmPerYear: number) => rank([A, B], prefs({ kmPerYear, weights }), assumptions);
    expect(compareRanks(at(5_000), at(15_000))).toMatchObject([{ id: "b", moved: 1, driver: "runningCost" }, { id: "a", moved: -1, driver: "runningCost" }]);
    expect(compareRanks(at(5_000), at(5_000)).every((c) => c.moved === 0 && c.driver === null)).toBe(true);
  });
});

describe("running cost", () => {
  const phev = car({ id: "p", powertrain: "phev", consumption: { fuelCombined: 1.2, fuelCity: null, fuelHighway: null, electricCombined: 18, chargeSustaining: 6 } });
  it("mixes city and highway only when both are known", () => {
    const both = car({ id: "m", consumption: { ...A.consumption, fuelCity: 8, fuelHighway: 5 } });
    expect(runningCost(both, prefs({ cityShare: 1 }), assumptions)).toMatchObject({ yearlyTry: 72_000, usesCityShare: true });
    expect(runningCost({ ...both, consumption: { ...both.consumption, fuelHighway: null } }, prefs({ cityShare: 1 }), assumptions)).toMatchObject({ yearlyTry: 54_000, usesCityShare: false });
  });
  it("never uses the combined value of a plug-in hybrid", () => {
    expect(runningCost(phev, prefs(), assumptions).yearlyTry).toBeCloseTo(54_000, 6);
    expect(runningCost(phev, prefs({ canCharge: true }), assumptions).yearlyTry).toBeCloseTo(150 * (0.5 * 180 + 0.5 * 360), 6);
    expect(runningCost({ ...phev, consumption: { ...phev.consumption, chargeSustaining: null } }, prefs(), assumptions).yearlyTry).toBeNull();
  });
  it("averages home and public charging prices", () => {
    const a = { ...assumptions, homeElectricityTry: 4, publicElectricityTry: 14 };
    expect(runningCost(B, prefs({ canCharge: true, homeChargeShare: 0.5 }), a).electricityTry).toBe(9);
    expect(runningCost(B, prefs(), a).electricityTry).toBe(14);
  });
});

describe("warnings and issue matching", () => {
  it("warns without changing the score", () => {
    const diesel = car({ id: "d", powertrain: "diesel" });
    const codes = (c: Car, p: Preferences, today = assumptions.today) => rank([c], p, { ...assumptions, today }).ranked[0]!.warnings.map((w) => w.code);
    expect(codes(diesel, prefs({ kmPerYear: 8_000, cityShare: 0.8 }))).toEqual(["DIESEL_SHORT_TRIPS"]);
    expect(codes(diesel, prefs({ kmPerYear: 8_000, cityShare: 0.7 }))).toEqual([]);
    expect(codes(B, prefs())).toEqual(["BEV_NO_CHARGER"]);
    expect(codes(B, prefs({ canCharge: true }))).toEqual([]);
    expect(codes(A, prefs(), "2027-01-15")).toEqual([]);
    expect(codes(A, prefs(), "2027-01-16")).toEqual(["OLD_PRICE"]);
  });
  const rule = (o: Partial<AppliesTo>): AppliesTo => ({ engineCodes: [], transmissionCodes: [], producedFrom: null, producedTo: null, markets: [], ...o });
  it.each([
    ["same engine", rule({ engineCodes: ["EB2"] }), "match"], ["other engine", rule({ engineCodes: ["K9K"] }), null],
    ["unknown gearbox", rule({ transmissionCodes: ["DQ200"] }), "unknown"], ["other engine beats unknown gearbox", rule({ engineCodes: ["K9K"], transmissionCodes: ["DQ200"] }), null],
    ["ended before this car", rule({ producedTo: "2024-06" }), null], ["still running", rule({ producedFrom: "2024-06" }), "match"],
    ["foreign market only", rule({ engineCodes: ["EB2"], markets: ["US"] }), "unknown"], ["European market", rule({ engineCodes: ["eb2"], markets: ["EU"] }), "match"],
  ])("%s", (_, applies, expected) => expect(matchPackage(car({ id: "i", engineCode: "EB2", productionFrom: "2026-01" }), applies)).toBe(expected));
});

describe("issues that depend on use, and part prices", () => {
  const applies: AppliesTo = { engineCodes: [], transmissionCodes: [], producedFrom: "2018-01", producedTo: "2022-06", markets: [] };
  const text = { tr: "x", en: "x" }, sources = car({ id: "s" }).sources;
  const issue = { id: "i", title: text, summary: text, component: "engine" as const, appliesTo: applies, severity: "costly" as const, evidence: "official" as const, frequency: null, status: "open" as const, fixedFrom: null, triggers: ["short_trips" as const, "cold" as const], remedy: null, buyerCheck: text, repairCost: null, sources };
  const part = { kind: "tyre" as const, grade: "aftermarket" as const, brand: null, minTry: 1, maxTry: 2, per: "piece" as const, powertrains: ["bev" as const], engineCodes: [], note: null, sources };
  const model = { generationId: "g", make: "T", model: "T", generation: "1", producedFrom: null, producedTo: null, issues: [issue], recalls: [], parts: [part, { ...part, powertrains: [], engineCodes: ["EB2"] }], reliability: [], coverage: {} as never };
  it("does not link old production to a new car, but keeps it as history", () => {
    const fresh = car({ id: "n", generationId: "g", modelYear: 2026 });
    expect(matchModel(fresh, model).issues).toEqual([]);
    expect(generationHistory(fresh, model).issues).toHaveLength(1);
    expect(matchModel({ ...fresh, modelYear: 2023 }, model).issues).toMatchObject([{ match: "unknown" }]);
  });
  it("names only the triggers that describe this user", () => {
    expect(personalTriggers(issue, prefs({ kmPerYear: 6_000, cityShare: 0.9 }))).toEqual(["short_trips"]);
    expect(personalTriggers(issue, prefs())).toEqual([]);
  });
  it("shows a part only for a package it fits", () => {
    const at = (o: Partial<Car>) => partsFor(car({ id: "n", generationId: "g", ...o }), model).length;
    expect([at({}), at({ powertrain: "bev" }), at({ engineCode: "eb2" }), at({ generationId: "h", powertrain: "bev" })]).toEqual([0, 1, 1, 0]);
  });
});
