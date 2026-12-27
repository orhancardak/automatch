"use client";
import { Link } from "@/i18n/routing";
import { RUNNING_COST, runningCost } from "@/lib/engine";
import type { RunningCost } from "@/lib/engine/types";
import { CompareButton } from "./compare-tools";
import { Dial } from "./dial";
import { BudgetField } from "./fields/number-field";
import { Breakdown, CostLine, FactorNote, useWarningText } from "./score-parts";
import { Icon } from "./icons";
import { withoutBudget } from "./state/choice";
import { patchUrl, useAssumptions, useChoice, useRanking, type Catalog } from "./state/use-choice";
import { useWords } from "./words";

/** Keeps the answers and the compared cars on the way back to the list. */
export function BackToCars() {
  const { t } = useWords();
  return <Link href={{ pathname: "/cars", query: useChoice().carry }} className="link tap">{t("detail.back")}</Link>;
}

/** The same engine call as the results page. A score depends on the car and the preferences only, so one car is enough. */
export function DetailScore({ catalog }: { catalog: Catalog }) {
  const { t, f, reason, criterion } = useWords();
  const { choice, compare, carry } = useChoice();
  const text = useWarningText();
  const car = catalog.cars[0]!, result = useRanking(catalog, choice);
  const p = { ...withoutBudget(choice), budgetTry: choice.prefs.budgetTry ?? 1 };
  const cost = runningCost(car, p, useAssumptions(catalog.assumptions, choice.prices));
  const item = result?.ranked[0], out = result?.eliminated[0];
  return (
    <div className="grid gap-5">
      <h2 className="!text-xl">{t("detail.forYou")}</h2>
      {item && (
        <>
          <Dial value={item.total} className="mx-auto w-full max-w-60" />
          {item.missing.length > 0 && <p className="text-center font-semibold">{t("results.missing")}: {f.list(item.missing.map(criterion))}</p>}
        </>
      )}
      <Costs cost={cost} own={Object.keys(choice.prices).length > 0} km={p.kmPerYear} city={p.cityShare} />
      {item && item.warnings.length > 0 && <ul className="grid gap-1.5">{item.warnings.map((w, i) => <li key={i} className="flex gap-2"><Icon name="warn" className="mt-0.5 size-5 text-warn" /><span>{text(w, catalog.models[0])}</span></li>)}</ul>}
      {item && <details className="disclosure"><summary>{t("breakdown.title")}</summary><div className="pt-2"><Breakdown car={item} /><p className="mt-2 text-muted">{t("cost.only")} <FactorNote file={catalog.assumptions} /></p></div></details>}
      {out && <div><p className="font-semibold">{t("detail.eliminated")}</p><ul>{out.reasons.map((e) => <li key={e.code}>{reason(car, e)}</li>)}</ul></div>}
      {!result && <BudgetField value={undefined} onCommit={(v) => { if (v !== undefined) patchUrl({ budgetTry: v }); }} hint={t("detail.noBudget")} />}
      <div className="flex flex-wrap items-start gap-3">
        {result ? <Link href={{ pathname: "/results", query: carry }} className="btn">{t("detail.toResults")}</Link> : <Link href={{ pathname: "/quiz", query: carry }} className="btn">{t("detail.toQuiz")}</Link>}
        <CompareButton car={car} compare={compare} />
        {compare.length > 1 && <Link href={{ pathname: "/compare", query: carry }} className="btn">{t("compareTool.go")} ({compare.length})</Link>}
      </div>
    </div>
  );
}

/** Yearly amount from the engine, and the same amount over the years the score looks at. Works without a budget. */
function Costs({ cost, own, km, city }: { cost: RunningCost; own: boolean; km: number; city: number }) {
  const { t, f } = useWords();
  return (
    <div>
      <p className="text-muted">{t("cost.label")}</p>
      <CostLine cost={cost} />
      {cost.yearlyTry !== null && <p className="mt-1.5 leading-snug">{t(own ? "detail.yearsOwn" : "detail.yearsToday", { n: RUNNING_COST.years, v: f.money(cost.yearlyTry * RUNNING_COST.years) })}</p>}
      <p className="mt-1.5 text-[0.9375rem] leading-snug text-muted">{t("detail.costBasis", { km: f.n(km), city: f.percent(city) })}</p>
    </div>
  );
}
