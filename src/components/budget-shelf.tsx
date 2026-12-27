"use client";
import { useId, useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { DEFAULT_PREFERENCES, rank, toAssumptions } from "@/lib/engine";
import type { AssumptionsFile, Car } from "@/lib/engine/types";
import { CarPhoto } from "./car-photo";
import { Icon } from "./icons";
import { compact, EMPTY_CHOICE, toPreferences, withPref, writeChoice } from "./state/choice";
import { useReorder } from "./state/use-reorder";
import { carName, groupByModel, useWords } from "./words";

const BUDGET = { start: 2_000_000, step: 50_000, max: 6_000_000 } as const, KM = { min: 5_000, max: 50_000, step: 1_000 } as const;
const PLACES = 4;

/** What a budget buys. Moving a slider really ranks the catalogue again, and the cards change places. */
export function BudgetShelf({ cars, assumptions }: { cars: Car[]; assumptions: AssumptionsFile }) {
  const { t, f, fuelOf } = useWords(), id = useId();
  const [budget, setBudget] = useState<number>(BUDGET.start), [km, setKm] = useState<number>(DEFAULT_PREFERENCES.kmPerYear);
  const floor = Math.ceil(Math.min(...cars.map((c) => c.priceTry ?? Infinity)) / BUDGET.step) * BUDGET.step;
  const choice = withPref(EMPTY_CHOICE, { budgetTry: budget, kmPerYear: km }), query = compact(writeChoice(choice));
  const groups = useMemo(() => groupByModel(rank(cars, toPreferences(withPref(EMPTY_CHOICE, { budgetTry: budget, kmPerYear: km }))!, toAssumptions(assumptions, "")).ranked), [cars, assumptions, budget, km]);
  const top = groups.slice(0, PLACES).map((g) => g.best), list = useReorder<HTMLOListElement>(top.map((r) => r.car.id).join());
  const slider = (name: string, label: string, text: string, value: number, min: number, max: number, step: number, set: (v: number) => void) => (
    <div>
      <div className="flex items-baseline justify-between gap-3"><label htmlFor={`${id}-${name}`} className="font-semibold">{label}</label><output htmlFor={`${id}-${name}`} className="wide whitespace-nowrap text-2xl font-extrabold">{text}</output></div>
      <input id={`${id}-${name}`} type="range" className="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => set(Number(e.target.value))} />
    </div>
  );
  return (
    <section aria-labelledby="shelf" className="mt-16 bg-soft py-14 sm:mt-24 sm:py-20">
      <div className="wrap">
        <h2 id="shelf">{t("shelf.title")}</h2>
        <p className="mt-2 max-w-[60ch] text-lg text-muted">{t("shelf.lead")}</p>
        <div className="mt-7 grid gap-x-12 gap-y-4 md:grid-cols-2">
          {slider("b", t("shelf.budget"), f.money(budget), budget, floor, BUDGET.max, BUDGET.step, setBudget)}
          {slider("k", t("shelf.km"), t("unit.km", { v: f.n(km) }), km, KM.min, KM.max, KM.step, setKm)}
        </div>
        <ol ref={list} className="relative mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {top.map((r, i) => (
            <li key={r.car.id} data-id={r.car.id} data-fuel={r.car.powertrain} className="group relative grid content-between rounded-panel bg-bg p-4 shadow-[0_1px_0_var(--line)]">
              <div className="flex items-start justify-between gap-3"><span className="wide text-2xl font-black text-muted">{i + 1}</span><p className="leading-none"><span className="sr-only">{t("common.score")}: </span><span className="wide text-3xl font-black tracking-tight">{f.score(r.total)}</span></p></div>
              <div className="flex aspect-[1.9/1] items-end py-2"><CarPhoto car={r.car} className="max-h-full w-full transition-transform duration-300 group-hover:scale-[1.04]" sizes="(min-width: 64rem) 18rem, (min-width: 40rem) 45vw, 88vw" /></div>
              <div>
                <h3 className="mt-2"><Link href={{ pathname: "/cars/[slug]", params: { slug: r.car.slug }, query }} className="underline-offset-4 after:absolute after:inset-0 after:rounded-panel hover:underline">{carName(r.car)}</Link></h3>
                <p className="font-bold">{f.money(r.car.priceTry!)}</p>
                <p className="mt-1 flex items-center gap-2 text-[0.9375rem] leading-snug text-muted"><span className="fuel-dot" />{fuelOf(r.car)}{r.cost.yearlyTry !== null && `, ${t("home.live.yearly", { v: f.money(r.cost.yearlyTry) })}`}</p>
                {r.missing.length > 0 && <p className="text-[0.9375rem] text-muted">{t("results.missing")}</p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6"><Link href={{ pathname: "/results", query }} className="btn">{t("shelf.all", { n: groups.length })}<Icon name="right" className="size-4" /></Link></p>
      </div>
    </section>
  );
}
