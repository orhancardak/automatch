import type { Assumptions, Car, Preferences } from "@/lib/engine/types";
import { DEFAULT_PREFERENCES } from "@/lib/engine";

/** Invented numbers for tests only. */
export function car(over: Partial<Car> & { id: string }): Car {
  return {
    slug: over.id, make: "Test", model: over.id, modelYear: 2026, trim: "Base", generationId: null, powertrain: "petrol", mildHybrid: false,
    transmission: "automatic", bodyType: "hatchback", seats: 5, priceTry: 1_000_000, priceIsCampaign: false, listPriceTry: null,
    co2: 130, electricRangeKm: null, bootLitres: 400, accel0100: 10, ncap: { adult: 80, child: 80, vulnerable: 80, assist: 80, stars: 5, year: 2025 },
    powerHp: 100, lengthMm: 4300, engineCode: null, transmissionCode: null, batteryKwh: null, dcChargeKw: null, productionFrom: null, productionTo: null,
    sources: [{ url: "https://example.com", title: "t", publisher: "p", market: "TR", retrievedAt: "2026-12-01" }], fieldSources: { priceTry: 0 },
    ...over,
    consumption: { fuelCombined: 6, fuelCity: null, fuelHighway: null, electricCombined: null, chargeSustaining: null, ...over.consumption },
  };
}
export const assumptions: Assumptions = {
  petrolTry: 60, dieselTry: 60, lpgTry: 30, homeElectricityTry: 10, publicElectricityTry: 10,
  realWorldFactor: { petrol: 1, diesel: 1, lpg: 1, hybrid: 1, phev: 1, bev: 1 }, today: "2026-12-27",
};
export const prefs = (over: Partial<Preferences> = {}): Preferences => ({ ...DEFAULT_PREFERENCES, budgetTry: 1_500_000, ...over });
