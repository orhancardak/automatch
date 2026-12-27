"use client";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { ncapAverage, rank, runningCost, toAssumptions } from "@/lib/engine";
import type { AssumptionsFile, Car, ParsedPreferences } from "@/lib/engine/types";
import { CarPhoto, hasPhoto } from "./car-photo";
import { RangeField } from "./fields/range-field";
import { Icon } from "./icons";
import { compact, EMPTY_CHOICE, toPreferences, withoutBudget, withPref, writeChoice, type Choice } from "./state/choice";
import { carName, groupByModel, useWords } from "./words";

const ROUNDS = ["size", "money", "pace", "plug"] as const;
const SIDES = ["a", "b"] as const;
type Round = (typeof ROUNDS)[number];
type Side = (typeof SIDES)[number];
/** What a pick says about the visitor. Nothing here touches the formula: these are ordinary answers. */
const MEANS: Record<Round, Record<Side, ParsedPreferences>> = {
  size: { a: { bodyTypes: ["hatchback"] }, b: { bodyTypes: ["suv"] } },
  money: { a: { weights: { price: 5, safety: 3 } }, b: { weights: { price: 3, safety: 5 } } },
  pace: { a: { weights: { runningCost: 5, performance: 1 } }, b: { weights: { runningCost: 2, performance: 5 } } },
  plug: { a: { powertrains: ["bev"], canCharge: true }, b: { powertrains: ["petrol", "diesel", "lpg", "hybrid"] } },
};
const BUDGET = { start: 2_500_000, step: 100_000, max: 8_000_000 } as const;

/** The car with the lowest value, leaving out cars that lack it. */
function least(cars: Car[], value: (c: Car) => number | null): Car | undefined {
  return cars.reduce<{ car?: Car; v: number }>((best, car) => { const v = value(car); return v !== null && v < best.v ? { car, v } : best; }, { v: Infinity }).car;
}

/** Four either-or picks between real cars, for people who do not know what to write. */
export function Duel({ cars, assumptions }: { cars: Car[]; assumptions: AssumptionsFile }) {
  const { t, f, raw } = useWords();
  const [picks, setPicks] = useState<(Side | "both")[]>([]), [budget, setBudget] = useState<number>(BUDGET.start);
  const a = useMemo(() => toAssumptions(assumptions, ""), [assumptions]);
  const pairs = useMemo(() => {
    const p = { ...withoutBudget(EMPTY_CHOICE), budgetTry: 1 }, yearly = (c: Car) => runningCost(c, p, a).yearlyTry;
    const minus = (v: number | null) => (v === null ? null : -v);
    const used = new Set<string>(), shown = cars.filter(hasPhoto).length > 12 ? cars.filter(hasPhoto) : cars;
    const take = (fits: (c: Car) => boolean, value: (c: Car) => number | null) => { const c = least(shown.filter((x) => fits(x) && !used.has(carName(x))), value); if (c) used.add(carName(c)); return c; };
    const any = () => true, fact = (v: number | null, show: (v: number) => string) => (v === null ? "" : show(v));
    const metres = (c: Car) => fact(c.lengthMm, (v) => t("duel.length", { v: f.n(v / 1000, 2) })), cost = (c: Car) => fact(yearly(c), (v) => t("duel.yearly", { v: f.money(v) }));
    return [
      { round: "size" as const, a: take((c) => c.bodyType === "hatchback", (c) => c.lengthMm), b: take((c) => c.bodyType === "suv", (c) => minus(c.bootLitres)), says: [metres, (c: Car) => fact(c.bootLitres, (v) => t("catalog.boot", { v: f.n(v) }))] },
      { round: "money" as const, a: take(any, (c) => c.priceTry), b: take(any, (c) => minus(ncapAverage(c))), says: [(c: Car) => fact(c.priceTry, f.money), (c: Car) => fact(ncapAverage(c), (v) => `Euro NCAP ${raw("safety", v)}`)] },
      { round: "pace" as const, a: take((c) => c.powertrain !== "bev", yearly), b: take((c) => c.powertrain !== "bev", (c) => c.accel0100), says: [cost, (c: Car) => fact(c.accel0100, (v) => t("duel.accel", { v: raw("performance", v) }))] },
      { round: "plug" as const, a: take((c) => c.powertrain === "bev", (c) => minus(c.electricRangeKm)), b: take((c) => c.powertrain === "hybrid", (c) => c.consumption.fuelCombined), says: [(c: Car) => fact(c.electricRangeKm, (v) => t("common.range", { v: t("unit.km", { v: f.n(v) }) })), (c: Car) => fact(c.consumption.fuelCombined, (v) => t("unit.fuelPer100", { v: f.n(v, 1) }))] },
    ];
  }, [cars, a, t, f, raw]);

  const step = picks.length, pair = pairs[step];
  const choice = picks.reduce<Choice>((c, side, i) => {
    if (side === "both") return c;
    const m = MEANS[ROUNDS[i]!][side];
    return withPref(c, m.weights ? { weights: { ...c.prefs.weights, ...m.weights } } : m);
  }, withPref(EMPTY_CHOICE, { budgetTry: budget }));
  const done = !pair, groups = useMemo(() => (done ? groupByModel(rank(cars, toPreferences(choice)!, a).ranked) : []), [done, cars, choice, a]);
  const top = groups[0]?.best, floor = Math.ceil(Math.min(...cars.map((c) => c.priceTry ?? Infinity)) / BUDGET.step) * BUDGET.step;

  return (
    <section aria-labelledby="duel" className="wrap mt-16 sm:mt-24">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div><h2 id="duel">{t("duel.title")}</h2><p className="mt-2 max-w-[56ch] text-lg text-muted">{t("duel.lead")}</p></div>
        <div className="flex items-center gap-3">
          <p role="status" className="font-semibold">{done ? t("duel.finished") : t("duel.progress", { n: step + 1, total: ROUNDS.length })}</p>
          {step > 0 && <button type="button" className="btn !min-h-11" onClick={() => setPicks(picks.slice(0, -1))}><Icon name="left" className="size-4" />{t("quiz.back")}</button>}
        </div>
      </div>
      {pair ? (
        <div key={pair.round} className="rise mt-7">
          <h3 className="mb-4 text-xl">{t(`duel.${pair.round}.ask`)}</h3>
          <div className="relative grid gap-4 sm:grid-cols-2">
            {SIDES.map((side, i) => {
              const car = pair[side];
              return (
                <button key={side} type="button" onClick={() => setPicks([...picks, side])} data-fuel={car?.powertrain} className="tint group grid content-between gap-4 rounded-panel p-5 text-left outline-offset-4 transition-shadow hover:shadow-[inset_0_0_0_3px_var(--hue)] sm:p-7">
                  <span><span className="wide block text-xl font-extrabold leading-tight sm:text-2xl">{t(`duel.${pair.round}.${side}`)}</span><span className="mt-1 block text-muted">{t(`duel.${pair.round}.${side}Text`)}</span></span>
                  {car && <CarPhoto car={car} className="mx-auto w-[92%] transition-transform duration-300 group-hover:scale-[1.03]" sizes="(min-width: 40rem) 34rem, 85vw" />}
                  {car && <span><span className="font-bold">{carName(car)}</span><span className="block text-muted">{pair.says[i]!(car)}</span></span>}
                </button>
              );
            })}
          </div>
          <button type="button" className="btn btn-text mt-3" onClick={() => setPicks([...picks, "both"])}>{t("duel.both")}</button>
        </div>
      ) : (
        <div data-fuel={top?.car.powertrain} className="stage rise mt-7 grid items-center gap-8 overflow-hidden rounded-panel p-6 sm:p-10 lg:grid-cols-2">
          <div className="grid gap-6">
            {top ? <div><p className="font-semibold text-muted">{t("duel.result")}</p><p className="wide mt-1 text-4xl font-extrabold leading-none tracking-tight">{carName(top.car)}</p><p className="mt-2 text-lg">{top.car.trim}, {f.money(top.car.priceTry!)}. {t("scenario.points", { v: f.score(top.total) })}.</p></div> : <p className="text-xl font-semibold">{t("duel.none")}</p>}
            <RangeField label={t("duel.budget")} value={budget} min={floor} max={BUDGET.max} step={BUDGET.step} show={f.money} onCommit={setBudget} />
            <div className="flex flex-wrap gap-3"><Link href={{ pathname: "/results", query: compact(writeChoice(choice)) }} className="btn btn-main">{t("duel.all", { n: groups.length })}<Icon name="right" /></Link><button type="button" className="btn min-h-[3.125rem]" onClick={() => setPicks([])}>{t("duel.again")}</button></div>
          </div>
          {top && <div key={top.car.id} className="arrive"><CarPhoto car={top.car} className="w-full" sizes="(min-width: 64rem) 36rem, 90vw" /></div>}
        </div>
      )}
    </section>
  );
}
