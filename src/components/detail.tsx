import type { ReactNode } from "react";
import { generationHistory, matchModel, ncapAverage } from "@/lib/engine";
import type { AppliesTo, Car, Issue, MatchedIssue, MatchedRecall, MatchState, ModelFile, Source } from "@/lib/engine/types";
import { Icon } from "./icons";
import { lightIssue } from "./page-parts";
import { UseTriggers } from "./use-triggers";
import { useWords } from "./words";

export function SourceLink({ source }: { source: Source }) {
  const { t, f } = useWords();
  return (
    <span>
      <a href={source.url} target="_blank" rel="noopener noreferrer" className="link">{source.title}<Icon name="out" className="ml-1 inline size-3.5" /><span className="sr-only"> ({t("common.newTab")})</span></a>
      <span className="block text-[0.9375rem] text-muted">{f.list([source.publisher, t("source.market", { v: f.region(source.market) }), t("source.retrieved", { date: f.date(source.retrievedAt) }), ...(source.publishedAt ? [t("source.published", { date: f.date(source.publishedAt) })] : [])])}</span>
    </span>
  );
}

function Spec({ car, field, label, value, note }: { car: Car; field: string; label: string; value: ReactNode | null; note?: string }) {
  const { t } = useWords();
  const source = value === null ? undefined : car.sources[car.fieldSources[field] ?? -1];
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-x-4 border-t border-line py-2.5">
      <dt className="text-muted">{label}{note && <span className="block text-[0.9375rem]">{note}</span>}</dt>
      <dd className="flex flex-wrap items-start justify-between gap-x-4">
        <span className={value === null ? "text-muted" : "font-semibold"}>{value ?? t("common.noData")}</span>
        {source && <details className="disclosure -my-2 text-[0.9375rem] open:mb-0 open:w-full"><summary className="!font-normal text-muted">{t("source.open")}<span className="sr-only">: {label}</span></summary><SourceLink source={source} /></details>}
      </dd>
    </div>
  );
}

type SpecRow = Omit<Parameters<typeof Spec>[0], "car">;
/** Two or more missing values share one line, so that the known ones are not buried under "No data". */
function SpecRows({ car, rows }: { car: Car; rows: SpecRow[] }) {
  const { t } = useWords();
  const missing = rows.filter((r) => r.value === null), together = missing.length > 1;
  return (
    <>
      {rows.filter((r) => !together || r.value !== null).map((r) => <Spec key={r.field} car={car} {...r} />)}
      {together && <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-x-4 border-t border-line py-2.5 text-muted"><dt>{t("common.noData")}</dt><dd>{missing.map((r) => <span key={r.field} className="block">{r.label}</span>)}</dd></div>}
    </>
  );
}

export function Specs({ car }: { car: Car }) {
  const { t, f, raw, fuelOf } = useWords();
  const c = car.consumption, liquid = car.powertrain !== "bev", plug = car.powertrain === "bev" || car.powertrain === "phev";
  const show = (v: number | null, text: (v: number) => string) => (v === null ? null : text(v));
  const litres = (v: number) => t("unit.fuelPer100", { v: f.n(v, 1) });
  const spec = (field: string, label: string, value: ReactNode | null, note?: string) => ({ field, label, value, note });
  const groups: [string, ReturnType<typeof spec>[]][] = [
    [t("detail.groupPrice"), [
      spec("priceTry", car.priceIsCampaign ? t("common.campaign") : t("common.price"), show(car.priceTry, f.money)),
      ...(car.priceIsCampaign ? [spec("listPriceTry", t("spec.listPriceTry"), show(car.listPriceTry, f.money))] : []),
    ]],
    [t("detail.groupUse"), [
      ...(liquid ? [
        spec("consumption.fuelCombined", t("spec.fuelCombined"), show(c.fuelCombined, litres), car.powertrain === "phev" ? t("detail.phevNote") : undefined),
        ...(car.powertrain === "phev" ? [spec("consumption.chargeSustaining", t("spec.chargeSustaining"), show(c.chargeSustaining, litres))] : [
          spec("consumption.fuelCity", t("spec.fuelCity"), show(c.fuelCity, litres)), spec("consumption.fuelHighway", t("spec.fuelHighway"), show(c.fuelHighway, litres))]),
      ] : []),
      ...(plug ? [
        spec("consumption.electricCombined", t("spec.electricCombined"), show(c.electricCombined, (v) => t("unit.electricPer100", { v: f.n(v, 1) }))),
        spec("electricRangeKm", t("spec.electricRangeKm"), show(car.electricRangeKm, (v) => t("unit.km", { v: f.n(v) }))),
        spec("batteryKwh", t("spec.batteryKwh"), show(car.batteryKwh, (v) => t("unit.kwh", { v: f.n(v, 1) }))),
        spec("dcChargeKw", t("spec.dcChargeKw"), show(car.dcChargeKw, (v) => t("unit.kw", { v: f.n(v) }))),
      ] : []),
      spec("co2", t("spec.co2"), show(car.co2, (v) => raw("emissions", v))),
    ]],
    [t("detail.groupBody"), [
      spec("bodyType", t("spec.bodyType"), t(`body.${car.bodyType}`)), spec("seats", t("spec.seats"), String(car.seats)),
      spec("bootLitres", t("spec.bootLitres"), show(car.bootLitres, (v) => raw("space", v))), spec("lengthMm", t("spec.lengthMm"), show(car.lengthMm, (v) => t("unit.metres", { v: f.n(v / 1000, 2) }))),
    ]],
    [t("detail.groupEngine"), [
      spec("powertrain", t("spec.powertrain"), fuelOf(car)), spec("transmission", t("spec.transmission"), t(`gear.${car.transmission}`)),
      spec("powerHp", t("spec.powerHp"), show(car.powerHp, (v) => t("unit.hp", { v: f.n(v) }))), spec("accel0100", t("spec.accel0100"), show(car.accel0100, (v) => raw("performance", v))),
      spec("engineCode", t("spec.engineCode"), car.engineCode), spec("transmissionCode", t("spec.transmissionCode"), car.transmissionCode),
    ]],
    [t("detail.groupSafety"), [
      spec("ncap", t("spec.ncap"), car.ncap && (
        <>{raw("safety", ncapAverage(car)!)}
          <span className="block font-normal">{t("spec.ncapYear", { year: String(car.ncap.year), stars: car.ncap.stars })}</span>
          <span className="block font-normal text-muted">{t("spec.ncapParts", { adult: car.ncap.adult, child: car.ncap.child, vulnerable: car.ncap.vulnerable, assist: car.ncap.assist })}</span></>
      )),
    ]],
  ];
  return (
    <div className="gap-x-12 lg:columns-2">
      {groups.map(([title, rows]) => <section key={title} className="mb-8 break-inside-avoid"><h3 className="mb-2">{title}</h3><dl><SpecRows car={car} rows={rows} /></dl></section>)}
    </div>
  );
}

function Range({ a }: { a: AppliesTo }) {
  const { t, f } = useWords();
  const parts = [
    a.engineCodes.length ? t("applies.engine", { v: f.list(a.engineCodes) }) : null, a.transmissionCodes.length ? t("applies.transmission", { v: f.list(a.transmissionCodes) }) : null,
    a.producedFrom && a.producedTo ? t("applies.between", { from: f.date(a.producedFrom), to: f.date(a.producedTo) }) : a.producedFrom ? t("applies.from", { from: f.date(a.producedFrom) }) : a.producedTo ? t("applies.to", { to: f.date(a.producedTo) }) : t("applies.noDates"),
    a.markets.length ? t("applies.markets", { v: f.list(a.markets.map(f.region)) }) : null,
  ].filter((x) => x !== null);
  return <>{parts.join(" ")}</>;
}
function Applies({ a, match }: { a: AppliesTo; match: MatchState }) {
  const { t } = useWords();
  return <><p><Range a={a} /></p>{match === "unknown" && <p className="font-semibold">{t("applies.unverified")}</p>}</>;
}
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div className="sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4"><dt className="font-semibold">{label}</dt><dd>{children}</dd></div>;
}
function Sources({ sources }: { sources: Source[] }) {
  const { t } = useWords();
  return <Fact label={t("source.title")}><ul className="grid gap-2">{sources.map((s) => <li key={s.url + s.title}><SourceLink source={s} /></li>)}</ul></Fact>;
}
function IssueItem({ issue: i, match }: MatchedIssue) {
  const { t, f, locale } = useWords(), lang = locale === "en" ? "en" : "tr";
  const status = i.status === "fixed_from" ? (i.fixedFrom ? t("issue.status.fixedFrom", { date: f.date(i.fixedFrom) }) : t("issue.status.fixed")) : t(`issue.status.${i.status}`);
  return (
    <li className="border-t border-line py-5">
      <h3>{i.title[lang]}</h3>
      <Applies a={i.appliesTo} match={match} />
      <p className="mt-3">{i.summary[lang]}</p>
      <UseTriggers issue={lightIssue(i)} />
      <dl className="mt-3 grid gap-2">
        <Fact label={t("issue.severityLabel")}>{t(`issue.severity.${i.severity}`)}</Fact>
        <Fact label={t("issue.evidenceLabel")}>{t(`issue.evidence.${i.evidence}`)}</Fact>
        {i.frequency && <Fact label={t("issue.frequency")}>{i.frequency[lang]}</Fact>}
        <Fact label={t("issue.statusLabel")}>{status}</Fact>
        {i.remedy && <Fact label={t("issue.remedy")}>{i.remedy[lang]}</Fact>}
        <Fact label={t("issue.buyerCheck")}>{i.buyerCheck[lang]}</Fact>
        {i.repairCost && <Fact label={t("issue.repairCost")}>{i.repairCost[lang]}</Fact>}
        <Sources sources={i.sources} />
      </dl>
    </li>
  );
}

function RecallItem({ recall: r, match }: MatchedRecall) {
  const { t, f, locale } = useWords(), lang = locale === "en" ? "en" : "tr";
  return (
    <li className="border-t border-line py-5">
      <h3>{r.title[lang]}</h3>
      <Applies a={r.appliesTo} match={match} />
      <dl className="mt-3 grid gap-2">
        <Fact label={t("recall.authority")}>{f.list([r.authority, f.region(r.market), ...(r.number ? [r.number] : []), f.date(r.date)])}</Fact>
        <Fact label={t("recall.risk")}>{r.risk[lang]}</Fact><Fact label={t("issue.remedy")}>{r.remedy[lang]}</Fact><Sources sources={r.sources} />
      </dl>
    </li>
  );
}

/** Records of the same generation that do not touch this package. Useful to someone looking at a used one. */
function History({ car, model }: { car: Car; model: ModelFile | undefined }) {
  const { t, f, locale } = useWords(), lang = locale === "en" ? "en" : "tr";
  const { issues, recalls } = generationHistory(car, model);
  if (!issues.length && !recalls.length) return null;
  return (
    <section id="history" aria-labelledby="history-t">
      <h2 id="history-t">{t("history.title")}</h2>
      <p className="mt-2 max-w-[70ch]">{t("history.text")}</p>
      <ul className="mt-4">
        {issues.map((i) => (
          <li key={i.id} className="border-t border-line py-3.5">
            <h3>{i.title[lang]}</h3>
            <p className="text-muted">{t("history.issue")} <Range a={i.appliesTo} /></p>
            <details className="disclosure"><summary>{t("history.more")}<span className="sr-only">: {i.title[lang]}</span></summary>
              <p>{i.summary[lang]}</p>
              <dl className="mt-3 grid gap-2 pb-2">
                {i.remedy && <Fact label={t("issue.remedy")}>{i.remedy[lang]}</Fact>}
                <Fact label={t("issue.buyerCheck")}>{i.buyerCheck[lang]}</Fact>
                <Fact label={t("issue.evidenceLabel")}>{t(`issue.evidence.${i.evidence}`)}</Fact>
                <Sources sources={i.sources} />
              </dl>
            </details>
          </li>
        ))}
        {recalls.map((r) => (
          <li key={r.id} className="border-t border-line py-3.5">
            <h3>{r.title[lang]}</h3>
            <p className="text-muted">{t("history.recall", { date: f.date(r.date) })} <Range a={r.appliesTo} /></p>
            <details className="disclosure"><summary>{t("history.more")}<span className="sr-only">: {r.title[lang]}</span></summary>
              <dl className="grid gap-2 pb-2">
                <Fact label={t("recall.risk")}>{r.risk[lang]}</Fact><Fact label={t("issue.remedy")}>{r.remedy[lang]}</Fact>
                <Fact label={t("recall.authority")}>{f.list([r.authority, f.region(r.market), ...(r.number ? [r.number] : [])])}</Fact>
                <Sources sources={r.sources} />
              </dl>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SEARCHED: Issue["component"][] = ["engine", "transmission", "electrics", "battery", "chassis", "body"];
export function KnownIssues({ car, model }: { car: Car; model: ModelFile | undefined }) {
  const { t, f, locale } = useWords(), lang = locale === "en" ? "en" : "tr";
  const { issues, recalls } = matchModel(car, model);
  const fixed = issues.filter((m) => m.issue.status === "fixed_from"), live = issues.filter((m) => m.issue.status !== "fixed_from");
  const coverage = model?.coverage as Partial<ModelFile["coverage"]> | undefined;
  // A search that was blocked is not a search that found nothing.
  const last = (keys: (keyof ModelFile["coverage"])[]) => keys.flatMap((k) => { const c = coverage?.[k]; return c && c.status !== "blocked" ? [c.checkedAt] : []; }).sort().at(-1);
  const issueScan = last(SEARCHED as (keyof ModelFile["coverage"])[]), recallScan = last(["recalls"]);
  const scan = (date: string | undefined) => <p className="text-muted">{date ? t("detail.lastScan", { date: f.date(date) }) : t("detail.neverScanned")}</p>;
  return (
    <>
      <section id="issues" aria-labelledby="issues-t">
        <h2 id="issues-t">{t("issue.title")}</h2>
        {live.length ? <ul className="mt-4">{live.map((m) => <IssueItem key={m.issue.id} {...m} />)}</ul> : <p className="mt-3">{t("detail.noRecords")}</p>}
        {scan(issueScan)}
        {fixed.length > 0 && <details className="disclosure mt-3"><summary>{t("detail.fixedIssues", { n: fixed.length })}</summary><ul>{fixed.map((m) => <IssueItem key={m.issue.id} {...m} />)}</ul></details>}
      </section>
      <section id="recalls" aria-labelledby="recalls-t">
        <h2 id="recalls-t">{t("recall.title")}</h2>
        {recalls.length ? (
          <ul className="mt-4">
            {recalls.map((m) => <RecallItem key={m.recall.id} {...m} />)}
          </ul>
        ) : <p className="mt-3">{t("detail.noRecords")}</p>}
        {scan(recallScan)}
        <p className="mt-4 rounded-panel bg-soft p-5">{t("recall.vin")}</p>
      </section>
      <History car={car} model={model} />
      {model && model.reliability.length > 0 && (
        <section aria-labelledby="rel-t">
          <h2 id="rel-t">{t("detail.inspection")}</h2>
          <p className="text-muted">{t("detail.inspectionNote")}</p>
          <ul className="mt-4">{model.reliability.map((r, i) => <li key={i} className="border-t border-line py-4"><h3>{t(`detail.report.${r.source}`)} {r.year}</h3><p>{r.carAge[lang]}. {r.result[lang]}{r.sample && ` ${r.sample[lang]}`}</p>{r.sources.map((s) => <SourceLink key={s.url} source={s} />)}</li>)}</ul>
        </section>
      )}
    </>
  );
}
