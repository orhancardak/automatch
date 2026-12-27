"use client";
import { useId, useState, type ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { matchModel, ncapAverage, partsFor, runningCost } from "@/lib/engine";
import { CRITERIA, PART_GRADES, PART_KINDS } from "@/lib/engine/domain";
import type { Car, ModelFile, Part, RankedCar, RunningCost } from "@/lib/engine/types";
import { CarPhoto } from "./car-photo";
import { useKnownCompare } from "./compare-tools";
import { BudgetField } from "./fields/number-field";
import { Icon } from "./icons";
import { PreferenceTags } from "./preference-tags";
import { FactorNote, PriceLine, useCostNotes } from "./score-parts";
import { MAX_COMPARE, withoutBudget, writeChoice, writeCompare } from "./state/choice";
import { patchUrl, updateUrl, useAssumptions, useChoice, useRanking, type Catalog } from "./state/use-choice";
import { carName, fullName, useWords } from "./words";

interface Column { car: Car; item: RankedCar | undefined; cost: RunningCost; reasons: string[]; model: ModelFile | undefined; parts: Part[] }
interface Line { key: string; label: string; cell: (c: Column) => ReactNode; value?: (c: Column) => number | null; better?: "low" | "high" }

/** Index of the single best column. Nobody wins when a value is missing or the best is shared. */
function winner(line: Line, columns: Column[]): number {
  if (!line.value || !line.better) return -1;
  const values = columns.map(line.value);
  if (values.some((v) => v === null)) return -1;
  const best = (line.better === "low" ? Math.min : Math.max)(...(values as number[]));
  return values.filter((v) => v === best).length === 1 ? values.indexOf(best) : -1;
}

export function Compare({ catalog }: { catalog: Catalog }) {
  const { t, f, criterion, fuelOf, raw, reason, partPrice } = useWords();
  const { choice, compare, carry } = useChoice();
  useKnownCompare(catalog.cars, compare);
  const ranking = useRanking(catalog, choice);
  const assumptions = useAssumptions(catalog.assumptions, choice.prices);
  const notes = useCostNotes();
  const picked = compare.flatMap((s) => catalog.cars.find((c) => c.slug === s) ?? []);
  const p = { ...withoutBudget(choice), budgetTry: choice.prefs.budgetTry ?? 1 };
  const columns: Column[] = picked.map((car) => ({
    parts: partsFor(car, catalog.models.find((m) => m.generationId === car.generationId)),
    car, item: ranking?.ranked.find((r) => r.car.id === car.id), cost: runningCost(car, p, assumptions),
    reasons: ranking?.eliminated.find((e) => e.car.id === car.id)?.reasons.map((e) => reason(car, e)) ?? [],
    model: catalog.models.find((m) => m.generationId === car.generationId),
  }));
  const no = <span className="font-normal text-muted">{t("common.noData")}</span>;
  const none = <span className="font-normal text-muted">{t("compare.notApplicable")}</span>;
  const unscored = <span className="font-normal text-muted">{t("compare.unscored")}</span>;
  const num = (key: string, label: string, get: (c: Column) => number | null, show: (v: number) => string, better?: "low" | "high", applies?: (c: Column) => boolean, otherwise: ReactNode = none): Line => ({
    key, label, value: get, better, cell: (c) => { const v = get(c); return v !== null ? show(v) : applies && !applies(c) ? otherwise : no; },
  });
  const liquid = (c: Column) => c.car.powertrain !== "bev", plug = (c: Column) => c.car.powertrain === "bev" || c.car.powertrain === "phev";
  const known = (c: Column, kind: "issues" | "recalls") => {
    if (!c.model) return <span className="font-normal text-muted">{t("compare.notScanned")}</span>;
    const n = matchModel(c.car, c.model)[kind].length;
    return n ? <Link href={{ pathname: "/cars/[slug]", params: { slug: c.car.slug }, query: carry, hash: kind }} className="link">{t("compare.records", { n })}</Link> : <span className="font-normal">{t("compare.noRecords")}</span>;
  };

  const sections: { title: string; lines: Line[] }[] = [
    { title: t("compare.sectionScore"), lines: ranking ? [
      { key: "total", label: t("common.score"), better: "high", value: (c) => c.item?.total ?? null, cell: (c) => c.item
        ? <span className="text-2xl font-extrabold">{f.score(c.item.total)}</span>
        : <span>{t("compare.eliminated")}</span> },
      ...CRITERIA.map((k) => num(`s-${k}`, criterion(k), (c) => c.item?.criteria[k].score ?? null, (v) => f.score(v), "high", (c) => !!c.item, unscored)),
    ] : [] },
    { title: t("compare.sectionMoney"), lines: [
      { ...num("price", t("common.price"), (c) => c.car.priceTry, f.money, "low"), cell: (c) => <PriceLine car={c.car} small /> },
      { ...num("cost", t("cost.label"), (c) => c.cost.yearlyTry, f.money, "low"), cell: (c) => c.cost.yearlyTry === null ? no : <><span className="max-sm:text-[0.95rem]">{f.money(c.cost.yearlyTry)}</span><span className="block text-[0.9375rem] font-normal text-muted">{t(c.cost.factor === 1 ? "cost.factoryShort" : "cost.realShort")}</span></> },
    ] },
    { title: t("part.title"), lines: PART_KINDS.flatMap((kind) => PART_GRADES.flatMap((grade): Line[] => {
      const of = (c: Column) => c.parts.filter((x) => x.kind === kind && x.grade === grade);
      if (!columns.some((c) => of(c).length)) return [];
      return [{ key: `${kind}-${grade}`, label: `${t(`part.kind.${kind}`)}, ${t(`part.gradeInText.${grade}`)}`, cell: (c) => of(c).length
        ? of(c).map((x, i) => <span key={i} className="block max-sm:text-[0.95rem]">{partPrice(x)}<span className="block text-[0.9375rem] font-normal text-muted">{f.list([t(`part.per.${x.per}`), ...(x.brand ? [x.brand] : [])])}</span></span>)
        : no }];
    })) },
    { title: t("compare.sectionUse"), lines: [
      { key: "fuel", label: t("spec.powertrain"), cell: (c) => fuelOf(c.car) },
      num("l", t("spec.fuelCombined"), (c) => c.car.consumption.fuelCombined, (v) => t("unit.fuelPer100", { v: f.n(v, 1) }), columns.some((c) => c.car.powertrain === "phev") ? undefined : "low", liquid),
      ...(columns.some((c) => c.car.powertrain === "phev") ? [num("cs", t("spec.chargeSustaining"), (c) => c.car.consumption.chargeSustaining, (v) => t("unit.fuelPer100", { v: f.n(v, 1) }), "low", (c) => c.car.powertrain === "phev")] : []),
      ...(columns.some(plug) ? [
        num("kwh", t("spec.electricCombined"), (c) => c.car.consumption.electricCombined, (v) => t("unit.electricPer100", { v: f.n(v, 1) }), "low", plug),
        num("range", t("spec.electricRangeKm"), (c) => c.car.electricRangeKm, (v) => t("unit.km", { v: f.n(v) }), "high", plug),
      ] : []),
      num("co2", t("spec.co2"), (c) => c.car.co2, (v) => raw("emissions", v), "low"),
    ] },
    { title: t("compare.sectionCar"), lines: [
      { key: "gear", label: t("spec.transmission"), cell: (c) => t(`gear.${c.car.transmission}`) },
      { key: "body", label: t("spec.bodyType"), cell: (c) => t(`body.${c.car.bodyType}`) },
      num("seats", t("spec.seats"), (c) => c.car.seats, (v) => String(v)),
      num("boot", t("spec.bootLitres"), (c) => c.car.bootLitres, (v) => raw("space", v), "high"),
      num("length", t("spec.lengthMm"), (c) => c.car.lengthMm, (v) => t("unit.metres", { v: f.n(v / 1000, 2) })),
      num("hp", t("spec.powerHp"), (c) => c.car.powerHp, (v) => t("unit.hp", { v: f.n(v) })),
      num("accel", t("spec.accel0100"), (c) => c.car.accel0100, (v) => raw("performance", v), "low"),
    ] },
    { title: t("compare.sectionSafety"), lines: [
      { ...num("ncap", t("spec.ncap"), (c) => ncapAverage(c.car), (v) => raw("safety", v), "high"), cell: (c) => { const v = ncapAverage(c.car); return v === null ? no : <><span>{raw("safety", v)}</span><span className="block font-normal text-muted">{t("spec.ncapYear", { year: String(c.car.ncap!.year), stars: c.car.ncap!.stars })}</span></>; } },
      { key: "issues", label: t("issue.title"), cell: (c) => known(c, "issues") },
      { key: "recalls", label: t("recall.title"), cell: (c) => known(c, "recalls") },
    ] },
  ];

  return (
    <div className="grid gap-8">
      <Picker cars={catalog.cars} picked={picked} />
      <section aria-labelledby="with">
        <h2 id="with" className="!text-xl">{t("compare.with")}</h2>
        <p className="mb-3 text-muted">{t("compare.withHint")}</p>
        <PreferenceTags choice={choice} onChange={(c) => updateUrl(writeChoice(c))} />
        {!ranking && <div className="mt-4 max-w-sm"><BudgetField value={undefined} onCommit={(v) => { if (v !== undefined) patchUrl({ budgetTry: v }); }} hint={t("compare.budgetHint")} /></div>}
      </section>
      {columns.length > 1 ? (
        <>
          <p className="max-w-[85ch] text-muted">{t("cost.only")} <FactorNote file={catalog.assumptions} /> {t("compare.legend")}</p>
          <table role="table" className="block w-full table-fixed border-collapse md:table" style={{ ["--n" as string]: columns.length }}>
            <caption className="sr-only">{t("compare.caption")}</caption>
            <thead role="rowgroup" className="sticky top-0 z-[1] block bg-bg md:table-header-group">
              <tr role="row" className="grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-x-3 border-b-2 border-ink md:table-row">
                <th role="columnheader" scope="col" className="hidden w-[22%] md:table-cell"><span className="sr-only">{t("compare.feature")}</span></th>
                {columns.map(({ car }) => (
                  <th key={car.id} role="columnheader" scope="col" className="pb-3 pt-2 text-left align-bottom md:pr-4">
                    <span data-fuel={car.powertrain} className="tint mb-3 hidden rounded-field px-3 pb-3 pt-4 md:block"><CarPhoto car={car} className="mx-auto h-32 w-full max-w-56" sizes="14rem" /></span>
                    <Link href={{ pathname: "/cars/[slug]", params: { slug: car.slug }, query: carry }} className="tap text-base font-bold leading-tight underline-offset-4 hover:underline md:text-lg">{carName(car)}</Link>
                    <span className="block font-normal leading-tight text-muted max-md:text-sm">{car.trim}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {sections.filter((s) => s.lines.length).map((s) => (
              <tbody key={s.title} role="rowgroup" className="block md:table-row-group">
                <tr role="row" className="block md:table-row"><th role="rowheader" scope="rowgroup" colSpan={columns.length + 1} className="block pb-1 pt-7 text-left text-lg font-extrabold md:table-cell">{s.title}</th></tr>
                {s.lines.map((line) => {
                  const best = winner(line, columns);
                  return (
                    <tr key={line.key} role="row" className="grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-x-3 border-b border-line py-2.5 md:table-row md:py-0">
                      <th role="rowheader" scope="row" className="col-span-full text-left font-normal text-muted md:py-3 md:pr-4 md:align-top">{line.label}</th>
                      {columns.map((c, i) => (
                        <td key={c.car.id} role="cell" className="font-semibold [overflow-wrap:anywhere] md:py-3 md:pr-4 md:align-top">
                          {line.cell(c)}
                          {best === i && <span className="mt-0.5 flex w-fit items-center gap-1 text-[0.9375rem] font-bold"><Icon name="check" className="size-4" />{t("compare.better")}</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
          <p className="max-w-[85ch] text-muted">{t("compare.issuesNote")}{columns.some((c) => c.parts.length) && ` ${t("compare.partsNote")}`}</p>
          <section aria-labelledby="notes">
            <h2 id="notes" className="!text-xl">{t("compare.how")}</h2>
            <dl className="mt-2">
              {columns.map((c) => (
                <div key={c.car.id} className="grid gap-x-8 gap-y-1 border-t border-line py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                  <dt className="font-semibold">{fullName(c.car)}</dt>
                  <dd className="grid gap-1.5">
                    {c.reasons.length > 0 && <p>{t("compare.eliminated")}. {c.reasons.join(" ")}</p>}
                    <p className="text-muted">{notes(c.cost).join(" ")}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      ) : <p className="text-lg">{t(columns.length ? "compare.needOne" : "compare.needTwo")}</p>}
    </div>
  );
}

function Picker({ cars, picked }: { cars: Car[]; picked: Car[] }) {
  const { t } = useWords();
  const id = useId();
  const [value, setValue] = useState("");
  const full = picked.length >= MAX_COMPARE, slugs = picked.map((c) => c.slug);
  const free = cars.filter((c) => !slugs.includes(c.slug)).sort((a, b) => fullName(a).localeCompare(fullName(b), "tr"));
  return (
    <section aria-labelledby={`${id}-t`} className="grid gap-4">
      <h2 id={`${id}-t`} className="!text-xl">{t("compare.cars", { n: picked.length, max: MAX_COMPARE })}</h2>
      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {picked.map((c) => (
            <li key={c.id}><button type="button" className="flex min-h-11 items-center gap-2 rounded-field bg-soft px-3 py-1.5 text-left font-semibold leading-tight" onClick={() => updateUrl(writeCompare(slugs.filter((s) => s !== c.slug)))}><span><span className="sr-only">{t("compareTool.remove")}: </span>{fullName(c)}</span><Icon name="close" className="size-4" /></button></li>
          ))}
        </ul>
      )}
      {full ? <p className="font-semibold">{t("compareTool.full", { n: MAX_COMPARE })}</p> : (
        <form className="flex max-w-2xl flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (value) { updateUrl(writeCompare([...slugs, value])); setValue(""); } }}>
          <div className="grid min-w-0 flex-[1_1_16rem] gap-1.5">
            <label htmlFor={id} className="font-semibold">{t("compare.pick")}</label>
            <select id={id} className="input" value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">{t("compare.choose")}</option>
              {free.map((c) => <option key={c.id} value={c.slug}>{fullName(c)}</option>)}
            </select>
          </div>
          <button type="submit" className="btn min-h-12">{t("compare.add")}</button>
        </form>
      )}
    </section>
  );
}
