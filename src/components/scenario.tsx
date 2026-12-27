"use client";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { compareRanks, homeChargeShare, phevElectricShare } from "@/lib/engine";
import type { RankChange } from "@/lib/engine/types";
import { CitySlider, KmSlider } from "./fields/driving";
import { PriceField } from "./fields/number-field";
import { ChargeField, WeightsField } from "./fields/options";
import { RangeField } from "./fields/range-field";
import { Icon } from "./icons";
import { FactorNote } from "./score-parts";
import { Movement, NeedBudget } from "./results";
import { compact, EMPTY_CHOICE, mergeChoice, PRICE_KEYS, readChoice, SCENARIO_PREFIX, writeChoice, writeCompare, type PriceKey } from "./state/choice";
import { patchUrl, updateUrl, useAssumptions, useChoice, useRanking, type Catalog } from "./state/use-choice";
import { fullName, oneCarPerModel, useWords } from "./words";

const PAGE = 10;
const set = (patch: Parameters<typeof patchUrl>[0]) => patchUrl(patch, "replace", SCENARIO_PREFIX);
function setPrice(k: PriceKey, v: number | undefined) {
  const now = readChoice(new URLSearchParams(window.location.search), SCENARIO_PREFIX), prices = { ...now.prices };
  if (v === undefined) delete prices[k]; else prices[k] = v;
  updateUrl(writeChoice({ ...now, prices }, SCENARIO_PREFIX), "replace");
}

export function Scenario({ catalog }: { catalog: Catalog }) {
  const { t, f } = useWords();
  const { choice: base, compare, carry } = useChoice();
  const { choice: over } = useChoice(SCENARIO_PREFIX);
  const merged = useMemo(() => mergeChoice(base, over), [base, over]);
  const before = useRanking(catalog, base), after = useRanking(catalog, merged);
  const usual = useAssumptions(catalog.assumptions, base.prices);
  const [count, setCount] = useState(PAGE), [every, setEvery] = useState(false);
  const changes = useMemo(() => (before && after ? compareRanks(before, after) : []), [before, after]);

  const perModel = useMemo(() => (before && after ? compareRanks(oneCarPerModel(before, after), oneCarPerModel(after)) : []), [before, after]);

  if (!before || !after) return <NeedBudget choice={base} />;
  const p = after.preferences, changed = Object.keys(compact(writeChoice(over))).length > 0;
  const cars = new Map(catalog.cars.map((c) => [c.id, c]));
  const rows = every ? changes : perModel;
  const oldTop = before.ranked[0], newTop = after.ranked[0];

  return (
    <div className="grid gap-8">
      <div className="sticky top-0 z-10 -mx-5 grid gap-3 border-b-2 border-ink bg-bg px-5 py-3 lg:static lg:mx-0 lg:flex lg:items-center lg:justify-between lg:gap-8 lg:px-0">
        <p role="status" className="font-semibold leading-snug lg:text-lg">
          {!newTop ? t("scenario.none") : !changed ? t("scenario.unchanged") : oldTop?.car.id === newTop.car.id ? t("scenario.sameTop", { car: fullName(newTop.car) }) : t("scenario.newTop", { car: fullName(newTop.car), before: oldTop ? fullName(oldTop.car) : t("scenario.nobody") })}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" disabled={!changed} style={changed ? undefined : { opacity: 0.5, cursor: "default" }} onClick={() => updateUrl(writeChoice(EMPTY_CHOICE, SCENARIO_PREFIX))}>{t("scenario.reset")}</button>
          {changed && <Link href={{ pathname: "/results", query: compact({ ...writeChoice(merged), ...writeCompare(compare) }) }} className="btn">{t("scenario.toResults")}<Icon name="right" /></Link>}
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-12">
        <section aria-labelledby="assume" className="grid content-start gap-6 rounded-panel bg-soft p-5">
          <h2 id="assume" className="!text-xl">{t("scenario.assumptions")}</h2>
          <KmSlider value={p.kmPerYear} onChange={(v) => set({ kmPerYear: v })} />
          <CitySlider value={p.cityShare} onChange={(v) => set({ cityShare: v })} hint={after.ranked.some((r) => r.cost.usesCityShare) ? undefined : t("scenario.cityNote")} />
          <details className="disclosure" open>
            <summary>{t("scenario.prices")}</summary>
            <div className="grid gap-3 pt-2">
              {PRICE_KEYS.map((k) => (
                <div key={k}>
                  <PriceField name={k} label={t(`price.${k}`)} value={after.assumptions[k]} onCommit={(v) => setPrice(k, v === usual[k] ? undefined : v)} />
                </div>
              ))}
              <p className="text-[0.9375rem] text-muted">{t("scenario.pricesHint")} <Link href={{ pathname: "/method", hash: "assumptions" }} className="link">{t("scenario.pricesSource")}</Link></p>
            </div>
          </details>
          <ChargeField value={p.canCharge} onChange={(v) => set({ canCharge: v, homeChargeShare: undefined, phevElectricShare: undefined })} />
          <RangeField label={t("scenario.homeShare")} value={Math.round(homeChargeShare(p) * 100)} min={0} max={100} step={5} show={(v) => f.percent(v / 100)} disabled={!p.canCharge} hint={p.canCharge ? undefined : t("scenario.homeShareOff")} onCommit={(v) => set({ homeChargeShare: v / 100 })} />
          <RangeField label={t("scenario.phevShare")} value={Math.round(phevElectricShare(p) * 100)} min={0} max={100} step={5} show={(v) => f.percent(v / 100)} onCommit={(v) => set({ phevElectricShare: v / 100 })} />
          <details className="disclosure" open={over.prefs.weights !== undefined}>
            <summary>{t("scenario.weights")}</summary>
            <div className="pt-2"><WeightsField hideLegend value={p.weights} onChange={(k, v) => set({ weights: { ...p.weights, [k]: v } })} /></div>
          </details>
        </section>

        <section aria-labelledby="order" className="min-w-0">
          <h2 id="order">{t("scenario.order")}</h2>
          <table className="cell-table mt-6 block sm:table" role="table">
            <caption className="caption-top pb-2 text-left text-muted max-sm:block">{t("cost.only")} {t(every ? "scenario.everyPackage" : "scenario.bestPackage")}</caption>
            <thead className="max-sm:sr-only" role="rowgroup">
              <tr role="row"><th role="columnheader" scope="col">{t("scenario.car")}</th><th role="columnheader" scope="col">{t("scenario.before")}</th><th role="columnheader" scope="col">{t("scenario.after")}</th><th role="columnheader" scope="col" className="num">{t("cost.label")}</th></tr>
            </thead>
            <tbody className="max-sm:block" role="rowgroup">
              {rows.slice(0, count).map((c) => <Row key={c.id} change={c} changed={changed} car={cars.get(c.id)!} carry={carry} />)}
            </tbody>
          </table>
          <p className="mt-4 max-w-[75ch] text-muted"><FactorNote file={catalog.assumptions} /></p>
          <div className="mt-5 flex flex-wrap gap-3">
            {rows.length > count && <button type="button" className="btn" onClick={() => setCount(count + PAGE)}>{t("common.more", { n: rows.length - count })}</button>}
            {(every || rows.length < changes.length) && <button type="button" className="btn" onClick={() => setEvery(!every)}>{t(every ? "scenario.showBest" : "scenario.showEvery")}</button>}
          </div>
        </section>
      </div>
    </div>
  );
}

function Row({ change: c, changed, car, carry }: { change: RankChange; changed: boolean; car: Catalog["cars"][number]; carry: ReturnType<typeof useChoice>["carry"] }) {
  const { t, f } = useWords();
  const diff = c.yearlyBefore !== null && c.yearlyAfter !== null ? c.yearlyAfter - c.yearlyBefore : null;
  const place = (rank: number | null, total: number | null) => rank === null || total === null ? <span className="text-muted">{t("scenario.notListed")}</span>
    : <><span className="text-lg font-bold">{rank}.</span> <span className="whitespace-nowrap text-muted">{t("scenario.points", { v: f.score(total) })}</span></>;
  const cell = "max-sm:block max-sm:!border-0 max-sm:!p-0";
  const label = (s: string) => <span aria-hidden="true" className="text-muted sm:hidden">{s}: </span>;
  return (
    <tr role="row" className="max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4 max-sm:gap-y-1 max-sm:border-t max-sm:border-line max-sm:py-3.5">
      <th role="rowheader" scope="row" className={`max-sm:col-span-2 ${cell}`}>
        <Link href={{ pathname: "/cars/[slug]", params: { slug: car.slug }, query: carry }} className="font-semibold underline-offset-4 hover:underline">{fullName(car)}</Link>
        {changed && c.after !== null && <span className="block font-normal"><Movement change={c} /></span>}
      </th>
      <td role="cell" className={`sm:whitespace-nowrap ${cell}`}>{label(t("scenario.before"))}{place(c.before, c.totalBefore)}</td>
      <td role="cell" className={`sm:whitespace-nowrap ${cell}`}>{label(t("scenario.after"))}{place(c.after, c.totalAfter)}</td>
      <td role="cell" className={`num max-sm:col-span-2 max-sm:!text-left ${cell}`}>
        {label(t("cost.label"))}
        {c.yearlyAfter === null ? <span className="text-muted">{t("common.noData")}</span> : <span className="whitespace-nowrap font-bold">{f.money(c.yearlyAfter)}</span>}
        {diff !== null && Math.round(diff) !== 0 && <span className="whitespace-nowrap sm:block"> {t("scenario.diff", { v: f.signedMoney(Math.round(diff)) })}</span>}
      </td>
    </tr>
  );
}
