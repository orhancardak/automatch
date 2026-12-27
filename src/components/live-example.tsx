"use client";
import { useId, useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { rank, toAssumptions } from "@/lib/engine";
import { CRITERIA } from "@/lib/engine/domain";
import type { AssumptionsFile, Car } from "@/lib/engine/types";
import { EXAMPLE, EXAMPLE_KM, EXAMPLE_ROWS, examplePreferences } from "./example";
import { Icon } from "./icons";
import { compact, withPref, writeChoice } from "./state/choice";
import { useReorder } from "./state/use-reorder";
import { carName, groupByModel, useWords } from "./words";

/** The product at work before anything has been typed: the real engine and catalogue, for a person described on the card. */
export function LiveExample({ cars, assumptions }: { cars: Car[]; assumptions: AssumptionsFile }) {
  const { t, f, fuelOf } = useWords();
  const id = useId();
  const [km, setKm] = useState<number>(EXAMPLE_KM.start);
  const p = examplePreferences(km);
  const rows = useMemo(() => groupByModel(rank(cars, examplePreferences(km), toAssumptions(assumptions, "")).ranked).slice(0, EXAMPLE_ROWS).map((g) => g.best), [cars, assumptions, km]);
  const list = useReorder<HTMLOListElement>(rows.map((r) => r.car.id).join());
  const top = rows[0];
  if (!top) return null;
  const named = (w: number) => f.and(CRITERIA.filter((k) => p.weights[k] === w).map((k) => t(`criterionInText.${k}`)));
  const query = compact(writeChoice(withPref(EXAMPLE, { kmPerYear: km })));
  return (
    <section aria-labelledby={`${id}-t`} className="paper grid content-start gap-4 p-4 sm:p-6">
      <div>
        <h2 id={`${id}-t`} className="!text-xl">{t("home.live.title")}</h2>
        <p className="mt-1 leading-snug text-muted">{t("home.live.person", { budget: f.money(p.budgetTry), high: named(5), none: named(0) })}</p>
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${id}-km`} className="font-semibold">{t("home.live.slider")}</label>
          <output htmlFor={`${id}-km`} className="whitespace-nowrap text-xl font-extrabold">{t("unit.km", { v: f.n(km) })}</output>
        </div>
        <input id={`${id}-km`} type="range" className="range" min={EXAMPLE_KM.min} max={EXAMPLE_KM.max} step={EXAMPLE_KM.step} value={km} aria-valuetext={t("unit.km", { v: f.n(km) })} aria-describedby={`${id}-s`} onChange={(e) => setKm(Number(e.target.value))} />
        <p id={`${id}-s`} role="status" className="leading-snug">{t("home.live.top", { car: carName(top.car), score: f.score(top.total) })}</p>
      </div>
      <ol ref={list} className="relative">
        {rows.map((r, i) => (
          <li key={r.car.id} data-id={r.car.id} className="relative grid grid-cols-[1.5rem_minmax(0,1fr)_3.25rem] items-center gap-x-2 border-t border-line bg-bg py-2">
            <span className="text-xl font-extrabold">{i + 1}</span>
            <span className="min-w-0">
              <Link href={{ pathname: "/cars/[slug]", params: { slug: r.car.slug }, query }} className="block truncate font-bold leading-tight underline-offset-4 after:absolute after:inset-0 hover:underline">{carName(r.car)} <span className="font-normal text-muted">{r.car.trim}</span></Link>
              <span className="block text-[0.9375rem] leading-snug text-muted">{r.car.priceTry !== null && <span className="max-sm:hidden">{f.money(r.car.priceTry)}. </span>}{r.cost.yearlyTry === null ? t("common.noData") : t("home.live.fuel", { fuel: fuelOf(r.car), v: f.money(r.cost.yearlyTry) })}{r.missing.length > 0 && `. ${t("results.missing")}`}</span>
              <span aria-hidden="true" className="bar mt-1 !h-1.5"><span style={{ width: `${r.total}%` }} /></span>
            </span>
            <span className="text-right text-lg font-extrabold"><span className="sr-only">{t("common.score")}: </span>{f.score(r.total)}</span>
          </li>
        ))}
      </ol>
      <Link href={{ pathname: "/results", query }} className="link tap w-fit">{t("home.live.all")}<Icon name="right" className="size-4" /></Link>
    </section>
  );
}
