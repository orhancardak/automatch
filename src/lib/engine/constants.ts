/** Every number used by the formulas in docs/SPEC.md section 4. */
import type { Criterion, Preferences } from "./types";

export const PRICE = { fullScoreShare: 0.5, dropPoints: 80 } as const;
export const RUNNING_COST = { years: 5, halfScoreRatio: 0.25 } as const;
export const SPACE = { zeroLitres: 250, spanLitres: 400 } as const;
export const PERFORMANCE = { zeroSeconds: 14, spanSeconds: 8 } as const;
export const EMISSIONS = { zeroGrams: 200 } as const;
export const MIN_DATA_SHARE = 0.6;

export const DEFAULT_HOME_CHARGE_SHARE = 0.8;
export const DEFAULT_PHEV_ELECTRIC_SHARE = 0.5;

/** Little driving, mostly in town: the diesel warning, and issues made worse by short trips. */
export const SHORT_TRIPS = { maxKm: 10_000, minCityShare: 0.7 } as const;
export const HIGH_KM = 30_000;
export const OLD_PRICE_DAYS = 45;

/** Relaxing the budget suggests the price that unlocks up to this many more cars, rounded up. Cars far above the nearest one are not chased. */
export const BUDGET_RELAX = { cars: 3, roundTo: 50_000, stretch: 1.1 } as const;

export const DEFAULT_WEIGHT = 3;
export const MAX_WEIGHT = 5;
export const DEFAULT_WEIGHTS: Record<Criterion, number> = {
  price: DEFAULT_WEIGHT, runningCost: DEFAULT_WEIGHT, safety: DEFAULT_WEIGHT,
  space: DEFAULT_WEIGHT, performance: DEFAULT_WEIGHT, emissions: DEFAULT_WEIGHT,
};
/** Everything but the budget has a default: the budget is always asked. */
export const DEFAULT_PREFERENCES: Omit<Preferences, "budgetTry"> = {
  kmPerYear: 15_000, cityShare: 0.5, people: 4, powertrains: [], transmissions: [], bodyTypes: [],
  canCharge: false, homeChargeShare: null, phevElectricShare: null, weights: DEFAULT_WEIGHTS,
};
