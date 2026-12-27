"use client";
import { Link } from "@/i18n/routing";
import { CRITERIA, POWERTRAINS } from "@/lib/engine/domain";
import type { AssumptionsFile, Car, ModelFile, RankedCar, RunningCost, Warning } from "@/lib/engine/types";
import { Icon } from "./icons";
import type { Query } from "./state/choice";
import { useChoice } from "./state/use-choice";
import { priceSource, useWords } from "./words";

export function Score({ value, size = "text-4xl" }: { value: number; size?: string }) {
  const { t, f } = useWords();
  return <p className="leading-none"><span className="sr-only">{t("common.score")}: </span><span className={`font-extrabold tracking-tight ${size}`}>{f.score(value)}</span><span className="text-muted"> / 100</span></p>;
}

export function PriceLine({ car, small }: { car: Car; small?: boolean }) {
  const { t, f } = useWords();
  if (car.priceTry === null) return <span className="text-muted">{t("common.priceUnknown")}</span>;
  const src = priceSource(car);
  return (
    <>
      <span className={`block whitespace-nowrap font-bold leading-tight ${small ? "max-sm:text-[0.95rem]" : "text-xl"}`}>{f.money(car.priceTry)}</span>
      <span className="block text-[0.9375rem] font-normal text-muted">
        {car.priceIsCampaign && <>{car.listPriceTry ? t("common.campaignFrom", { v: f.money(car.listPriceTry) }) : t("common.campaign")}<br /></>}
        {src && t("common.priceDate", { date: f.date(src.retrievedAt) })}
      </span>
    </>
  );
}

/** Which fuels carry a real-world correction and which do not, read from the assumptions file. */
export function FactorNote({ file }: { file: AssumptionsFile }) {
  const { t, f } = useWords();
  const adjusted = POWERTRAINS.filter((p) => file.realWorldFactor[p] !== null), factory = POWERTRAINS.filter((p) => file.realWorldFactor[p] === null);
  if (!adjusted.length || !factory.length) return null;
  return <>{t("cost.mixed", { adjusted: f.and(adjusted.map((p) => t("cost.factorOf", { fuel: t(`fuelInText.${p}`), v: f.n(file.realWorldFactor[p]!.value, 2) }))), factory: f.and(factory.map((p) => t(`fuelInText.${p}`))) })}</>;
}

/** Which consumption figures the yearly cost used. */
export function useCostNotes() {
  const { t, f } = useWords();
  return (cost: RunningCost): string[] => {
    if (cost.yearlyTry === null) return [t("cost.unknown")];
    const used = [cost.fuelPer100 === null ? null : t("unit.fuelPer100", { v: f.n(cost.fuelPer100, 1) }), cost.electricPer100 === null ? null : t("unit.electricPer100", { v: f.n(cost.electricPer100, 1) })].filter((x) => x !== null);
    return [
      t("cost.used", { v: f.list(used) }),
      cost.factor === 1 ? t("cost.factory") : t("cost.factor", { v: f.n(cost.factor, 2) }),
      ...(cost.usesCityShare ? [] : [t("cost.noCityShare")]),
      ...(cost.phevElectricShare === null ? [] : [t("cost.phev", { v: f.percent(cost.phevElectricShare) })]),
      ...(cost.electricityTry === null ? [] : [t("cost.electricity", { v: f.unitPrice(cost.electricityTry) })]),
    ];
  };
}
export function CostLine({ cost }: { cost: RunningCost }) {
  const { t, f } = useWords();
  if (cost.yearlyTry === null) return <span className="text-muted">{t("common.noData")}</span>;
  return (
    <>
      <span className="block whitespace-nowrap text-xl font-bold leading-tight">{f.money(cost.yearlyTry)}</span>
      <span className="block text-[0.9375rem] text-muted">{t(cost.factor === 1 ? "cost.factoryShort" : "cost.realShort")}</span>
    </>
  );
}

/** The table adds up to the score on the card. */
export function Breakdown({ car }: { car: RankedCar }) {
  const { t, f, criterion, raw } = useWords();
  const notes = useCostNotes();
  return (
    <div className="grid gap-3">
      <table className="cell-table">
        <thead><tr><th scope="col">{t("breakdown.criterion")}</th><th scope="col" className="num">{t("breakdown.score")}</th><th scope="col" className="num">{t("breakdown.weight")}</th><th scope="col" className="num">{t("breakdown.points")}</th></tr></thead>
        <tbody>
          {CRITERIA.map((k) => {
            const r = car.criteria[k];
            return (
              <tr key={k}>
                <th scope="row" className="font-semibold">
                  {criterion(k)}<span className="block font-normal text-muted">{r.raw === null ? t("common.noData") : raw(k, r.raw)}</span>
                  {r.score !== null && <span aria-hidden="true" className="mt-1 block h-1.5 max-w-52 rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${r.score}%` }} /></span>}
                </th>
                <td className="num">{r.score === null ? "–" : f.score(r.score)}</td><td className="num">{r.weight}</td><td className="num font-semibold">{r.score === null ? "–" : f.score(r.contribution)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot><tr><th scope="row" colSpan={3}>{t("breakdown.total")}</th><td className="num text-lg font-extrabold">{f.score(car.total)}</td></tr></tfoot>
      </table>
      {car.missing.length > 0 && <p>{t("breakdown.missing", { list: f.list(car.missing.map(criterion)) })}</p>}
      <p className="text-muted">{notes(car.cost).join(" ")}</p>
    </div>
  );
}

export function useWarningText() {
  const { t, f, locale } = useWords();
  // Nobody may be told "you have no charger" on the strength of a default.
  const asked = useChoice().choice.prefs.canCharge !== undefined;
  return (w: Warning, model: ModelFile | undefined): string => {
    const lang = locale === "en" ? "en" : "tr";
    switch (w.code) {
      case "DIESEL_SHORT_TRIPS": return t("warning.DIESEL_SHORT_TRIPS", { km: f.n(w.kmPerYear), city: f.percent(w.cityShare) });
      case "BEV_NO_CHARGER": return t(asked ? "warning.BEV_NO_CHARGER" : "warning.BEV_ASSUMED");
      case "PHEV_NO_CHARGER": return t(asked ? "warning.PHEV_NO_CHARGER" : "warning.PHEV_ASSUMED");
      case "KNOWN_ISSUE": return t("warning.KNOWN_ISSUE", { title: model?.issues.find((i) => i.id === w.issueId)?.title[lang] ?? "", severity: t(`issue.severity.${w.severity}`) });
      case "RECALL": return t("warning.RECALL", { title: model?.recalls.find((r) => r.id === w.recallId)?.title[lang] ?? "" });
      case "OLD_PRICE": return t("warning.OLD_PRICE", { date: f.date(w.date), days: w.days });
    }
  };
}
export function Warnings({ car, warnings, models, carry, all }: { car: Car; warnings: Warning[]; models: ModelFile[]; carry: Query; all?: boolean }) {
  const { t } = useWords(), text = useWarningText();
  if (!warnings.length) return null;
  const model = models.find((m) => m.generationId === car.generationId);
  const shown = all ? warnings : warnings.slice(0, 2), rest = warnings.length - shown.length;
  const linked = warnings.some((w) => w.code === "KNOWN_ISSUE" || w.code === "RECALL");
  return (
    <div>
      <h4 className="mb-1 font-bold">{t("warning.title")}</h4>
      <ul className="grid gap-1.5">
        {shown.map((w, i) => <li key={i} className="flex gap-2"><Icon name="warn" className="mt-0.5 size-5 text-warn" /><span>{text(w, model)}</span></li>)}
      </ul>
      {(linked || rest > 0) && <Link href={{ pathname: "/cars/[slug]", params: { slug: car.slug }, query: carry, hash: linked ? "issues" : undefined }} className="link tap">{rest > 0 ? t("warning.more", { n: rest }) : t("warning.details")}</Link>}
    </div>
  );
}
