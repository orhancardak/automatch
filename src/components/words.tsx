/** Turns engine codes and numbers into sentences. No scoring here: every number comes from the engine's output. */
import { useLocale, useTranslations } from "next-intl";
import { DEFAULT_WEIGHT } from "@/lib/engine";
import { CRITERIA } from "@/lib/engine/domain";
import type { Car, Criterion, CriterionResult, Elimination, Part, Powertrain, Preferences, RankedCar, RankResult } from "@/lib/engine/types";
import { chargingMatters, type Choice } from "./state/choice";
import { formatters, rawText } from "./format";

export const carName = (c: Pick<Car, "make" | "model">) => `${c.make} ${c.model}`;
export const fullName = (c: Pick<Car, "make" | "model" | "trim">) => `${carName(c)} ${c.trim}`;
export const priceSource = (c: Car) => c.sources[c.fieldSources.priceTry ?? -1];

/** Where a sub-score stands on its own scale, whatever its weight. */
const GOOD = 65, FAIR = 40;
const levelOf = (score: number) => (score >= GOOD ? "high" : score >= FAIR ? "mid" : "low");
/** Few stars are a poor result, however the four percentages average out. */
const FEW_STARS = 2;

export type TagKey = "budgetTry" | "kmPerYear" | "cityShare" | "people" | "powertrains" | "transmissions" | "bodyTypes" | "canCharge" | "weights";

export function useWords() {
  const t = useTranslations();
  const locale = useLocale();
  const f = formatters(locale);
  const criterion = (k: Criterion) => t(`criterion.${k}`);
  const fuels = (list: Powertrain[]) => f.list(list.map((p) => t(`fuel.${p}`)));
  /** Mild hybrids are filed under petrol, and say so. */
  const fuelOf = (c: Pick<Car, "powertrain" | "mildHybrid">) => (c.powertrain === "petrol" && c.mildHybrid ? t("fuel.mildHybrid") : t(`fuel.${c.powertrain}`));
  const raw = (k: Criterion, v: number) => rawText(k, v, f, (key, values) => t(`unit.${key}`, values));

  /** A plain fact about one criterion. The wording follows the sub-score, never the weight. */
  function fact(car: Car, r: CriterionResult, budget: number): string {
    if (r.raw === null || r.score === null) return t("common.noData");
    if (r.criterion === "emissions" && r.raw === 0) return t("fact.emissions.zero");
    const level = r.criterion === "safety" && car.ncap && car.ncap.stars <= FEW_STARS ? "low" : levelOf(r.score);
    return t(`fact.${r.criterion}.${level}`, { stars: car.ncap?.stars ?? 0, value: raw(r.criterion, r.raw), share: f.percent(r.raw / budget), year: String(car.ncap?.year ?? "") });
  }
  /** Electric range, the first thing to know about an electric car. */
  const rangeOf = (c: Pick<Car, "electricRangeKm">) => (c.electricRangeKm === null ? "" : t("common.range", { v: t("unit.km", { v: f.n(c.electricRangeKm) }) }));
  /** Said only when a criterion adds much to the total although it scores low. */
  const onlyByWeight = (r: CriterionResult) => r.score !== null && r.score < FAIR && r.weight > DEFAULT_WEIGHT;

  function reason(car: Car, e: Elimination): string {
    switch (e.code) {
      case "PRICE_UNKNOWN": return t("reason.PRICE_UNKNOWN");
      case "OVER_BUDGET": return t("reason.OVER_BUDGET", { actual: f.money(e.actual), limit: f.money(e.limit) });
      case "NOT_ENOUGH_SEATS": return t("reason.NOT_ENOUGH_SEATS", { actual: e.actual, limit: e.limit });
      case "FUEL_NOT_WANTED": return t("reason.FUEL_NOT_WANTED", { actual: fuelOf(car), wanted: fuels(e.wanted) });
      case "TRANSMISSION_NOT_WANTED": return t("reason.TRANSMISSION_NOT_WANTED", { actual: t(`gear.${e.actual}`), wanted: f.list(e.wanted.map((x) => t(`gear.${x}`))) });
      case "BODY_NOT_WANTED": return t("reason.BODY_NOT_WANTED", { actual: t(`body.${e.actual}`), wanted: f.list(e.wanted.map((x) => t(`body.${x}`))) });
      case "NOT_ENOUGH_DATA": return t("reason.NOT_ENOUGH_DATA", { actual: f.percent(e.actual), limit: f.percent(e.limit), missing: f.list(e.missing.map(criterion)) });
    }
  }

  /** The value of one preference, as shown on its tag. */
  function preference(key: TagKey, p: Omit<Preferences, "budgetTry"> & { budgetTry?: number }): string {
    switch (key) {
      case "budgetTry": return p.budgetTry === undefined ? t("tag.noBudget") : t("tag.budget", { v: f.money(p.budgetTry) });
      case "kmPerYear": return t("unit.km", { v: f.n(p.kmPerYear) });
      case "cityShare": return t("tag.city", { city: f.percent(p.cityShare) });
      case "people": return t("tag.people", { n: p.people });
      case "powertrains": return p.powertrains.length ? fuels(p.powertrains) : t("common.any");
      case "transmissions": return p.transmissions.length ? f.list(p.transmissions.map((x) => t(`gear.${x}`))) : t("common.any");
      case "bodyTypes": return p.bodyTypes.length ? f.list(p.bodyTypes.map((x) => t(`body.${x}`))) : t("common.any");
      case "canCharge": return f.list([
        t(p.canCharge ? "tag.chargeYes" : "tag.chargeNo"),
        ...(p.canCharge && p.homeChargeShare !== null ? [t("tag.homeShare", { v: f.percent(p.homeChargeShare) })] : []),
        ...(p.phevElectricShare !== null ? [t("tag.phevShare", { v: f.percent(p.phevElectricShare) })] : []),
      ]);
      case "weights": {
        const first = p.weights.price;
        if (CRITERIA.every((k) => p.weights[k] === first)) return t("tag.weightsEqual");
        const usual = CRITERIA.filter((k) => p.weights[k] === DEFAULT_WEIGHT).length;
        const special = CRITERIA.filter((k) => p.weights[k] !== DEFAULT_WEIGHT).map((k) => `${criterion(k)} ${p.weights[k]}`);
        return f.list(usual ? [...special, t("tag.weightsRest", { n: DEFAULT_WEIGHT })] : special);
      }
    }
  }
  /** One price, or the lowest and highest found. */
  const partPrice = (p: Pick<Part, "minTry" | "maxTry">) => (p.minTry === p.maxTry ? f.money(p.minTry) : t("part.range", { min: f.money(p.minTry), max: f.money(p.maxTry) }));
  return { t, f, locale, partPrice, criterion, fuelOf, rangeOf, raw, fact, onlyByWeight, reason, preference };
}
export type Words = ReturnType<typeof useWords>;

export const visibleTags = (c: Choice): TagKey[] => ["budgetTry", "kmPerYear", "cityShare", "people", "powertrains", "transmissions", "bodyTypes", ...(chargingMatters(c.prefs) ? (["canCharge"] as const) : []), "weights"];

/** Packages of one model stay together under the best one. */
export function groupByModel(ranked: RankedCar[]): { best: RankedCar; others: RankedCar[] }[] {
  const groups = new Map<string, { best: RankedCar; others: RankedCar[] }>();
  for (const r of ranked) {
    const key = carName(r.car), g = groups.get(key);
    if (g) g.others.push(r); else groups.set(key, { best: r, others: [] });
  }
  return [...groups.values()];
}

/**
 * The same ranking with one car per model, numbered 1, 2, 3 as the list shows it. For the "before" side of a
 * comparison, pass the ranking on screen as `like`, so that each model is represented by the same package.
 */
export function oneCarPerModel(result: RankResult, like: RankResult = result): RankResult {
  const shown = new Map(groupByModel(like.ranked).map((g) => [carName(g.best.car), g.best.car.id]));
  const own = new Map(result.ranked.map((r) => [r.car.id, r]));
  return { ...result, ranked: groupByModel(result.ranked).map((g, i) => ({ ...(own.get(shown.get(carName(g.best.car)) ?? "") ?? g.best), rank: i + 1 })) };
}
