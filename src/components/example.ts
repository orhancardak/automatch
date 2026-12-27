/** The person in the live example on the home page. Everything not named here uses the site's defaults. */
import { rank, toAssumptions } from "@/lib/engine";
import type { AssumptionsFile, Car, Preferences } from "@/lib/engine/types";
import { toPreferences, type Choice } from "./state/choice";
import { groupByModel } from "./words";

export const EXAMPLE: Choice = { prefs: { budgetTry: 2_500_000, weights: { price: 5, runningCost: 5, performance: 0, emissions: 0 } }, prices: {}, reliability: false };
export const EXAMPLE_KM = { min: 5_000, max: 40_000, step: 1_000, start: 10_000 } as const;
export const EXAMPLE_ROWS = 5;

export const examplePreferences = (kmPerYear: number): Preferences => ({ ...toPreferences(EXAMPLE)!, kmPerYear });

/**
 * The cars that reach the first five at any slider position. A score never depends on the other cars, so ranking
 * only these in the browser gives the same first five as the whole catalogue.
 */
export function exampleCars(cars: Car[], file: AssumptionsFile): Car[] {
  const a = toAssumptions(file, ""), seen = new Set<string>();
  for (let km = EXAMPLE_KM.min; km <= EXAMPLE_KM.max; km += EXAMPLE_KM.step)
    for (const g of groupByModel(rank(cars, examplePreferences(km), a).ranked).slice(0, EXAMPLE_ROWS)) seen.add(g.best.car.id);
  return cars.filter((c) => seen.has(c.id));
}
