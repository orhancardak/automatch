"use client";
import { useId, useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { ncapAverage } from "@/lib/engine";
import { BODY_TYPES, POWERTRAINS, TRANSMISSIONS } from "@/lib/engine/domain";
import type { Car } from "@/lib/engine/types";
import { fold } from "@/lib/text/parse";
import { BrandMark } from "./brand-mark";
import { CarPhoto } from "./car-photo";
import { CompareBar, CompareButton } from "./compare-tools";
import { NumberField, readWhole } from "./fields/number-field";
import { Group, Opt } from "./fields/options";
import { PriceLine } from "./score-parts";
import { NO_FILTERS, readFilters, SORTS, writeFilters, type Filters, type Query } from "./state/choice";
import { updateUrl, useChoice } from "./state/use-choice";
import { carName, fullName, useWords } from "./words";

const PAGE = 18;
const plain = (s: string) => fold(s).normalize("NFD").replace(/\p{M}/gu, "");

function matches(car: Car, f: Filters, words: string[]) {
  const text = plain(`${car.make} ${car.model} ${car.trim} ${car.modelYear}`);
  return words.every((w) => text.includes(w)) && (!f.fuels.length || f.fuels.includes(car.powertrain)) && (!f.bodies.length || f.bodies.includes(car.bodyType))
    && (!f.gears.length || f.gears.includes(car.transmission)) && (f.seats === undefined || car.seats >= f.seats) && (!f.make || car.make === f.make);
}
/** Filters on values that can be missing. Null means "we cannot tell", which is said on the page instead of being hidden. */
function measured(car: Car, f: Filters): boolean | null {
  // Litres mean nothing for an electric car, so this filter leaves them out on purpose.
  if (f.litres !== undefined && car.powertrain === "bev") return false;
  const checks: [number | null, boolean, (v: number) => boolean][] = [
    [car.priceTry, f.min !== undefined || f.max !== undefined, (v) => v >= (f.min ?? 0) && v <= (f.max ?? Infinity)],
    [consumptionOf(car), f.litres !== undefined, (v) => v <= f.litres!], [car.bootLitres, f.boot !== undefined, (v) => v >= f.boot!],
  ];
  const on = checks.filter(([, active]) => active);
  if (on.some(([v, , ok]) => v !== null && !ok(v))) return false;
  return on.some(([v]) => v === null) ? null : true;
}

/** Litres and kWh cannot be put on one scale: electric cars come first by kWh, the rest follow by litres. */
const consumptionOf = (c: Car) => (c.powertrain === "bev" ? c.consumption.electricCombined : c.powertrain === "phev" ? c.consumption.chargeSustaining : c.consumption.fuelCombined);
function sorted(cars: Car[], sort: Filters["sort"]) {
  const key = { priceAsc: (c: Car) => c.priceTry, priceDesc: (c: Car) => (c.priceTry === null ? null : -c.priceTry), consumption: consumptionOf, boot: (c: Car) => (c.bootLitres === null ? null : -c.bootLitres), safety: (c: Car) => { const n = ncapAverage(c); return n === null ? null : -n; } }[sort];
  const group = (c: Car) => (key(c) === null ? 2 : sort === "consumption" && c.powertrain !== "bev" ? 1 : 0);
  return [...cars].sort((a, b) => group(a) - group(b) || (key(a) ?? 0) - (key(b) ?? 0) || fullName(a).localeCompare(fullName(b), "tr"));
}

/** Packages of one model under the one that comes first in the chosen order. */
function byModel(cars: Car[]): Car[][] {
  const groups = new Map<string, Car[]>();
  for (const c of cars) groups.set(carName(c), [...(groups.get(carName(c)) ?? []), c]);
  return [...groups.values()];
}

/** Everyday wishes, each one an exact condition that is written on the button. */
const QUICK = { price: 2_000_000, seats: 7, litres: 5, boot: 500 } as const;
const HYBRIDS = ["hybrid", "phev"] as const;
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && b.every((x) => a.includes(x));

/** Static page: plain list first, the address is read in the browser. */
export function CatalogStatic({ cars }: { cars: Car[] }) {
  return <View cars={cars} filters={NO_FILTERS} carry={{}} compare={[]} />;
}
export function Catalog({ cars }: { cars: Car[] }) {
  const { params, compare, carry } = useChoice();
  const filters = useMemo(() => {
    const f = readFilters(params);
    // An unknown make in a link would empty the list while the box says "All makes".
    return cars.some((c) => c.make === f.make) ? f : { ...f, make: "" };
  }, [params, cars]);
  return <View cars={cars} filters={filters} carry={carry} compare={compare} />;
}

const set = (patch: Partial<Filters>, mode: "push" | "replace" = "push") => updateUrl(writeFilters({ ...readFilters(new URLSearchParams(window.location.search)), ...patch }), mode);
const flip = <T extends string>(all: readonly T[], list: T[], x: T) => all.filter((k) => (k === x ? !list.includes(x) : list.includes(k)));

function View({ cars, filters, carry, compare }: { cars: Car[]; filters: Filters; carry: Query; compare: string[] }) {
  const { t, f, fuelOf, rangeOf } = useWords();
  const id = useId();
  const [open, setOpen] = useState(false), [count, setCount] = useState(PAGE);
  const { list, groups, unknown } = useMemo(() => {
    const fit = cars.filter((c) => matches(c, filters, plain(filters.q).split(/\s+/).filter(Boolean)));
    const list = sorted(fit.filter((c) => measured(c, filters) === true), filters.sort);
    return { list, groups: byModel(list), unknown: fit.filter((c) => measured(c, filters) === null).length };
  }, [cars, filters]);
  const quick: { key: "price" | "seats" | "litres" | "boot" | "electric" | "hybrid"; on: boolean; patch: Partial<Filters>; off: Partial<Filters> }[] = [
    { key: "price", on: filters.max === QUICK.price, patch: { max: QUICK.price }, off: { max: undefined } },
    { key: "litres", on: filters.litres !== undefined, patch: { litres: QUICK.litres }, off: { litres: undefined } },
    { key: "boot", on: filters.boot !== undefined, patch: { boot: QUICK.boot }, off: { boot: undefined } },
    { key: "seats", on: filters.seats === QUICK.seats, patch: { seats: QUICK.seats }, off: { seats: undefined } },
    { key: "electric", on: same(filters.fuels, ["bev"]), patch: { fuels: ["bev"], litres: undefined }, off: { fuels: [] } },
    { key: "hybrid", on: same(filters.fuels, HYBRIDS), patch: { fuels: [...HYBRIDS] }, off: { fuels: [] } },
  ];
  const quickText = { price: f.money(QUICK.price), seats: String(QUICK.seats), litres: t("unit.fuelPer100", { v: f.n(filters.litres ?? QUICK.litres, 1) }), boot: t("unit.litres", { v: f.n(filters.boot ?? QUICK.boot) }), electric: "", hybrid: "" };
  const facts = (c: Car) => [
    ...(c.powertrain === "bev" || c.powertrain === "phev" ? [c.consumption.electricCombined === null ? null : t("unit.electricPer100", { v: f.n(c.consumption.electricCombined, 1) })] : []),
    ...(c.powertrain === "bev" ? [] : [consumptionOf(c) === null ? null : t("unit.fuelPer100", { v: f.n(consumptionOf(c)!, 1) })]),
    c.electricRangeKm === null ? null : rangeOf(c),
    c.bootLitres === null ? null : t("catalog.boot", { v: f.n(c.bootLitres) }), c.ncap === null ? null : t("catalog.ncap", { v: f.n(ncapAverage(c)!, 1), stars: c.ncap.stars }),
  ].filter((x) => x !== null);
  const makes = [...new Set(cars.map((c) => c.make))].sort((a, b) => a.localeCompare(b, "tr"));
  const active = Object.values(writeFilters({ ...filters, q: "", sort: "priceAsc" })).filter((v) => v !== null).length;
  const reset = () => updateUrl({ ...writeFilters(NO_FILTERS) });
  const price = (k: "min" | "max") => <NumberField name={k} label={t(k === "min" ? "catalog.min" : "catalog.max")} value={filters[k]} onCommit={(v) => set({ [k]: v })} show={(v) => f.n(v)} read={readWhole} range={[0, 100_000_000]} unit={t("unit.currency")} error={t("field.budgetError")} />;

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
      <ul aria-label={t("catalog.quickLabel")} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {quick.map((x) => (
          <li key={x.key}>
            <button type="button" aria-pressed={x.on} onClick={() => set(x.on ? x.off : x.patch)} className="btn h-full w-full !justify-start !px-3 text-left aria-pressed:!bg-accent aria-pressed:text-on-accent">
              <span>{t(`catalog.quick.${x.key}.name`)}<span className={`block text-[0.9375rem] font-normal ${x.on ? "" : "text-muted"}`}>{t(`catalog.quick.${x.key}.means`, { v: quickText[x.key] })}</span></span>
            </button>
          </li>
        ))}
      </ul>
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
          <h2 id={`${id}-c`} className="!text-xl"><span role="status">{t("catalog.count", { n: list.length })}{groups.length < list.length && `, ${t("catalog.models", { n: groups.length })}`}</span></h2>
          {unknown > 0 && <p className="mt-1 text-muted">{t("catalog.unknownHidden", { n: unknown })}</p>}
          {filters.litres !== undefined && <p className="mt-1 text-muted">{t("catalog.litresNote")}</p>}
          {filters.sort === "consumption" && <p className="mt-1 text-muted">{t("catalog.consumptionNote")}</p>}
          {!cars.length ? <p className="mt-4">{t("common.emptyCatalog")}</p> : !list.length && (
            <div className="mt-4 grid justify-items-start gap-3"><p>{t("catalog.none")}</p><button type="button" className="btn" onClick={reset}>{t("catalog.clear")}</button></div>
          )}
          <ul className="mt-5 grid items-start gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
            {groups.slice(0, count).map(([c, ...others]) => c && (
              <li key={carName(c)} data-fuel={c.powertrain} className="grid min-w-0 gap-3">
                <Link href={{ pathname: "/cars/[slug]", params: { slug: c.slug }, query: carry }} className="group grid gap-3 rounded-panel outline-offset-4">
                  <span className="tint relative flex aspect-[1.6/1] items-end justify-center overflow-hidden rounded-panel px-4 pb-5 pt-9">
                    <BrandMark make={c.make} className="absolute left-4 top-3 h-7 w-10 text-muted" />
                    <CarPhoto car={c} className="max-h-full w-full transition-transform duration-300 group-hover:scale-[1.05]" sizes="(min-width: 80rem) 17rem, (min-width: 40rem) 40vw, 88vw" />
                  </span>
                  <h3 className="wide text-xl leading-tight underline-offset-4 group-hover:underline">{carName(c)}<span className="block text-base font-normal text-muted">{c.trim}, {c.modelYear}</span></h3>
                </Link>
                <div><PriceLine car={c} /></div>
                <p className="flex items-baseline gap-2 leading-snug"><span className="fuel-dot" /><span>{f.list([fuelOf(c), t(`gear.${c.transmission}`), t(`body.${c.bodyType}`), t("catalog.seats", { n: c.seats })])}</span></p>
                <p className="leading-snug text-muted">{f.list(facts(c))}</p>
                <div><CompareButton car={c} compare={compare} /></div>
                {others.length > 0 && (
                  <details className="disclosure">
                    <summary>{t("catalog.others", { n: others.length })}<span className="sr-only">: {carName(c)}</span></summary>
                    <ul className="pb-1">
                      {others.map((o) => (
                        <li key={o.id} className="grid gap-1.5 border-t border-line py-2.5">
                          <div>
                            <Link href={{ pathname: "/cars/[slug]", params: { slug: o.slug }, query: carry }} className="link">{o.trim}</Link>
                            <p className="leading-snug text-muted">{f.list([fuelOf(o), t(`gear.${o.transmission}`), ...facts(o)])}</p>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2"><span className="whitespace-nowrap font-bold">{o.priceTry === null ? <span className="font-normal text-muted">{t("common.priceUnknown")}</span> : f.money(o.priceTry)}</span><CompareButton car={o} compare={compare} small /></div>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
          {groups.length > count && <button type="button" className="btn mt-9" onClick={() => setCount(count + PAGE)}>{t("catalog.moreModels", { n: groups.length - count })}</button>}
        </section>
      </div>
      <CompareBar cars={cars} compare={compare} carry={carry} />
    </div>
  );
}
