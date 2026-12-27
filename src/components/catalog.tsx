"use client";
import { useId, useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { ncapAverage } from "@/lib/engine";
import { BODY_TYPES, POWERTRAINS, TRANSMISSIONS } from "@/lib/engine/domain";
import type { Car } from "@/lib/engine/types";
import { fold } from "@/lib/text/parse";
import { CarShape } from "./car-shape";
import { CompareBar, CompareButton } from "./compare-tools";
import { NumberField } from "./fields/number-field";
import { Group, Opt } from "./fields/options";
import { PriceLine } from "./score-parts";
import { NO_FILTERS, readFilters, SORTS, writeFilters, type Filters, type Query } from "./state/choice";
import { updateUrl, useChoice } from "./state/use-choice";
import { carName, fullName, useWords } from "./words";

const PAGE = 20;
const plain = (s: string) => fold(s).normalize("NFD").replace(/\p{M}/gu, "");

function matches(car: Car, f: Filters, words: string[]) {
  const text = plain(`${car.make} ${car.model} ${car.trim} ${car.modelYear}`);
  return words.every((w) => text.includes(w)) && (!f.fuels.length || f.fuels.includes(car.powertrain)) && (!f.bodies.length || f.bodies.includes(car.bodyType))
    && (!f.gears.length || f.gears.includes(car.transmission)) && (f.seats === undefined || car.seats >= f.seats) && (!f.make || car.make === f.make);
}
const inPrice = (car: Car, f: Filters) => (f.min === undefined && f.max === undefined) || (car.priceTry !== null && car.priceTry >= (f.min ?? 0) && car.priceTry <= (f.max ?? Infinity));

/** Litres and kWh cannot be put on one scale: electric cars come first by kWh, the rest follow by litres. */
const consumptionOf = (c: Car) => (c.powertrain === "bev" ? c.consumption.electricCombined : c.powertrain === "phev" ? c.consumption.chargeSustaining : c.consumption.fuelCombined);
function sorted(cars: Car[], sort: Filters["sort"]) {
  const key = { priceAsc: (c: Car) => c.priceTry, priceDesc: (c: Car) => (c.priceTry === null ? null : -c.priceTry), consumption: consumptionOf, boot: (c: Car) => (c.bootLitres === null ? null : -c.bootLitres), safety: (c: Car) => { const n = ncapAverage(c); return n === null ? null : -n; } }[sort];
  const group = (c: Car) => (key(c) === null ? 2 : sort === "consumption" && c.powertrain !== "bev" ? 1 : 0);
  return [...cars].sort((a, b) => group(a) - group(b) || (key(a) ?? 0) - (key(b) ?? 0) || fullName(a).localeCompare(fullName(b), "tr"));
}

/** Static page: plain list first, the address is read in the browser. */
export function CatalogStatic({ cars }: { cars: Car[] }) {
  return <View cars={cars} filters={NO_FILTERS} carry={{}} compare={[]} />;
}
export function Catalog({ cars }: { cars: Car[] }) {
  const { params, compare, carry } = useChoice();
  const filters = useMemo(() => readFilters(params), [params]);
  return <View cars={cars} filters={filters} carry={carry} compare={compare} />;
}

const set = (patch: Partial<Filters>, mode: "push" | "replace" = "push") => updateUrl(writeFilters({ ...readFilters(new URLSearchParams(window.location.search)), ...patch }), mode);
const flip = <T extends string>(all: readonly T[], list: T[], x: T) => all.filter((k) => (k === x ? !list.includes(x) : list.includes(k)));

function View({ cars, filters, carry, compare }: { cars: Car[]; filters: Filters; carry: Query; compare: string[] }) {
  const { t, f, fuelOf } = useWords();
  const id = useId();
  const [open, setOpen] = useState(false), [count, setCount] = useState(PAGE);
  const { list, noPrice } = useMemo(() => {
    const fit = cars.filter((c) => matches(c, filters, plain(filters.q).split(/\s+/).filter(Boolean)));
    const list = fit.filter((c) => inPrice(c, filters));
    return { list: sorted(list, filters.sort), noPrice: filters.min === undefined && filters.max === undefined ? 0 : fit.filter((c) => c.priceTry === null).length };
  }, [cars, filters]);
  const makes = [...new Set(cars.map((c) => c.make))].sort((a, b) => a.localeCompare(b, "tr"));
  const active = Object.values(writeFilters({ ...filters, q: "", sort: "priceAsc" })).filter((v) => v !== null).length;
  const reset = () => updateUrl({ ...writeFilters(NO_FILTERS) });
  const read = (s: string) => { const d = s.replace(/[\s.,]/g, ""); return /^\d{1,9}$/.test(d) ? Number(d) : undefined; };
  const price = (k: "min" | "max") => <NumberField name={k} label={t(k === "min" ? "catalog.min" : "catalog.max")} value={filters[k]} onCommit={(v) => set({ [k]: v })} show={(v) => f.n(v)} read={read} range={[0, 100_000_000]} unit={t("unit.currency")} error={t("field.budgetError")} />;

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-q`} className="font-semibold">{t("catalog.search")}</label>
          <input id={`${id}-q`} type="search" className="input" value={filters.q} maxLength={60} autoComplete="off" placeholder={t("catalog.searchPlaceholder")} onChange={(e) => set({ q: e.target.value }, "replace")} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-s`} className="font-semibold">{t("catalog.sort")}</label>
          <select id={`${id}-s`} className="input" value={filters.sort} onChange={(e) => set({ sort: e.target.value as Filters["sort"] })}>{SORTS.map((s) => <option key={s} value={s}>{t(`catalog.sortBy.${s}`)}</option>)}</select>
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <aside aria-label={t("catalog.filters")}>
          <button type="button" className="btn w-full lg:hidden" aria-expanded={open} aria-controls={`${id}-f`} onClick={() => setOpen(!open)}>{active ? t("catalog.filtersOn", { n: active }) : t("catalog.filters")}</button>
          <div id={`${id}-f`} className={`mt-3 gap-6 rounded-panel bg-soft p-5 lg:mt-0 lg:grid ${open ? "grid" : "hidden"}`}>
            <Group legend={t("common.price")} className="grid gap-3">{price("min")}{price("max")}</Group>
            <Group legend={t("spec.powertrain")}>{POWERTRAINS.map((x) => <Opt key={x} type="checkbox" name="fuel" checked={filters.fuels.includes(x)} onChange={() => set({ fuels: flip(POWERTRAINS, filters.fuels, x) })}>{t(`fuel.${x}`)}</Opt>)}</Group>
            <Group legend={t("spec.bodyType")}>{BODY_TYPES.map((x) => <Opt key={x} type="checkbox" name="body" checked={filters.bodies.includes(x)} onChange={() => set({ bodies: flip(BODY_TYPES, filters.bodies, x) })}>{t(`body.${x}`)}</Opt>)}</Group>
            <Group legend={t("spec.transmission")}>{TRANSMISSIONS.map((x) => <Opt key={x} type="checkbox" name="gear" checked={filters.gears.includes(x)} onChange={() => set({ gears: flip(TRANSMISSIONS, filters.gears, x) })}>{t(`gear.${x}`)}</Opt>)}</Group>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-n`} className="font-semibold">{t("spec.seats")}</label>
              <select id={`${id}-n`} className="input" value={filters.seats ?? ""} onChange={(e) => set({ seats: e.target.value ? Number(e.target.value) : undefined })}>
                <option value="">{t("common.any")}</option>{[4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>{t("catalog.seatsMin", { n })}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-m`} className="font-semibold">{t("catalog.make")}</label>
              <select id={`${id}-m`} className="input" value={filters.make} onChange={(e) => set({ make: e.target.value })}><option value="">{t("catalog.allMakes")}</option>{makes.map((m) => <option key={m}>{m}</option>)}</select>
            </div>
            {active > 0 && <button type="button" className="btn" onClick={reset}>{t("catalog.clear")}</button>}
          </div>
        </aside>
        <section aria-labelledby={`${id}-c`}>
          <h2 id={`${id}-c`} className="!text-xl"><span role="status">{t("catalog.count", { n: list.length })}</span></h2>
          {noPrice > 0 && <p className="mt-1 text-muted">{t("catalog.noPriceHidden", { n: noPrice })}</p>}
          {filters.sort === "consumption" && <p className="mt-1 text-muted">{t("catalog.consumptionNote")}</p>}
          {!cars.length ? <p className="mt-4">{t("common.emptyCatalog")}</p> : !list.length && (
            <div className="mt-4 grid justify-items-start gap-3"><p>{t("catalog.none")}</p><button type="button" className="btn" onClick={reset}>{t("catalog.clear")}</button></div>
          )}
          <ul className="mt-4">
            {list.slice(0, count).map((c) => (
              <li key={c.id} className="grid items-center gap-x-6 gap-y-3 border-t border-line py-5 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
                <CarShape body={c.bodyType} className="hidden w-full sm:block" />
                <div>
                  <h3><Link href={{ pathname: "/cars/[slug]", params: { slug: c.slug }, query: carry }} className="underline-offset-4 hover:underline">{carName(c)} <span className="block font-normal">{c.trim}</span></Link></h3>
                  <p className="text-muted">{f.list([String(c.modelYear), fuelOf(c), t(`gear.${c.transmission}`), t(`body.${c.bodyType}`)])}</p>
                  <p>{f.list([
                    ...(c.powertrain === "bev" || c.powertrain === "phev" ? [c.consumption.electricCombined === null ? null : t("unit.electricPer100", { v: f.n(c.consumption.electricCombined, 1) })] : []),
                    ...(c.powertrain === "bev" ? [] : [consumptionOf(c) === null ? null : t("unit.fuelPer100", { v: f.n(consumptionOf(c)!, 1) })]),
                    c.bootLitres === null ? null : t("catalog.boot", { v: f.n(c.bootLitres) }), t("catalog.seats", { n: c.seats }),
                    c.ncap === null ? null : t("catalog.ncap", { v: f.n(ncapAverage(c)!, 1) }),
                  ].filter((x) => x !== null))}</p>
                </div>
                <div className="grid gap-3 sm:justify-items-end sm:text-right"><div><PriceLine car={c} /></div><CompareButton car={c} compare={compare} /></div>
              </li>
            ))}
          </ul>
          {list.length > count && <button type="button" className="btn mt-5" onClick={() => setCount(count + PAGE)}>{t("common.more", { n: list.length - count })}</button>}
        </section>
      </div>
      <CompareBar cars={cars} compare={compare} carry={carry} />
    </div>
  );
}
