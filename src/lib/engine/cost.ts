import { DEFAULT_HOME_CHARGE_SHARE, DEFAULT_PHEV_ELECTRIC_SHARE } from "./constants";
import type { Assumptions, Car, Preferences, RunningCost } from "./types";

export const homeChargeShare = (p: Preferences) => (p.canCharge ? (p.homeChargeShare ?? DEFAULT_HOME_CHARGE_SHARE) : 0);
export const phevElectricShare = (p: Preferences) => p.phevElectricShare ?? (p.canCharge ? DEFAULT_PHEV_ELECTRIC_SHARE : 0);

/** Fuel and electricity only: no tax, insurance or maintenance. */
export function runningCost(car: Car, p: Preferences, a: Assumptions): RunningCost {
  const c = car.consumption;
  const factor = a.realWorldFactor[car.powertrain];
  const share = homeChargeShare(p);
  const electricityTry = share * a.homeElectricityTry + (1 - share) * a.publicElectricityTry;
  const distance = p.kmPerYear / 100;
  const none = { yearlyTry: null, fuelPer100: null, electricPer100: null, usesCityShare: false, factor, electricityTry: null, phevElectricShare: null };

  if (car.powertrain === "bev") {
    if (c.electricCombined === null) return { ...none, electricityTry };
    const electricPer100 = c.electricCombined * factor;
    return { ...none, electricPer100, electricityTry, yearlyTry: distance * electricPer100 * electricityTry };
  }
  if (car.powertrain === "phev") {
    // The maker's combined L/100 km assumes a full battery, so it is never used here.
    const electric = phevElectricShare(p);
    const partial = { ...none, electricityTry, phevElectricShare: electric };
    if (c.chargeSustaining === null || (electric > 0 && c.electricCombined === null)) return partial;
    const fuelPer100 = c.chargeSustaining * factor;
    const electricPer100 = (c.electricCombined ?? 0) * factor;
    return { ...partial, fuelPer100, electricPer100: electric > 0 ? electricPer100 : null,
      yearlyTry: distance * (electric * electricPer100 * electricityTry + (1 - electric) * fuelPer100 * a.petrolTry) };
  }
  const usesCityShare = c.fuelCity !== null && c.fuelHighway !== null;
  const litres = usesCityShare ? p.cityShare * c.fuelCity! + (1 - p.cityShare) * c.fuelHighway! : c.fuelCombined;
  if (litres === null) return none;
  const price = car.powertrain === "diesel" ? a.dieselTry : car.powertrain === "lpg" ? a.lpgTry : a.petrolTry;
  const fuelPer100 = litres * factor;
  return { ...none, fuelPer100, usesCityShare, yearlyTry: distance * fuelPer100 * price };
}
