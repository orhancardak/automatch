"use client";
import { Link } from "@/i18n/routing";
import { CompareButton } from "./compare-tools";
import { Breakdown, CostLine, Score, useWarningText } from "./score-parts";
import { Icon } from "./icons";
import { useChoice, useRanking, type Catalog } from "./state/use-choice";
import { useWords } from "./words";

/** The same engine call as the results page. A score depends on the car and the preferences only, so one car is enough. */
export function DetailScore({ catalog }: { catalog: Catalog }) {
  const { t, reason } = useWords();
  const { choice, compare, carry } = useChoice();
  const text = useWarningText();
  const car = catalog.cars[0]!, result = useRanking(catalog, choice);
  const item = result?.ranked[0], out = result?.eliminated[0];
  return (
    <div className="grid gap-5">
      <h2 className="!text-xl">{t("detail.forYou")}</h2>
      {item && (
        <>
          <div className="flex flex-wrap items-start gap-x-10 gap-y-4"><Score value={item.total} /><div><p className="text-muted">{t("cost.label")}</p><CostLine cost={item.cost} /></div></div>
          {item.warnings.length > 0 && <ul className="grid gap-1.5">{item.warnings.map((w, i) => <li key={i} className="flex gap-2"><Icon name="warn" className="mt-0.5 size-5 text-warn" /><span>{text(w, catalog.models[0])}</span></li>)}</ul>}
          <details className="disclosure"><summary>{t("breakdown.title")}</summary><div className="pt-2"><Breakdown car={item} /><p className="mt-2 text-muted">{t("cost.only")}</p></div></details>
        </>
      )}
      {out && <div><p className="font-semibold">{t("detail.eliminated")}</p><ul>{out.reasons.map((e) => <li key={e.code}>{reason(car, e)}</li>)}</ul></div>}
      {!result && <p>{t("detail.noBudget")}</p>}
      <div className="flex flex-wrap items-start gap-3">
        {result ? <Link href={{ pathname: "/results", query: carry }} className="btn">{t("detail.toResults")}</Link> : <Link href={{ pathname: "/quiz", query: carry }} className="btn btn-main">{t("detail.toQuiz")}</Link>}
        <CompareButton car={car} compare={compare} />
        {compare.length > 1 && <Link href={{ pathname: "/compare", query: carry }} className="btn">{t("compareTool.go")} ({compare.length})</Link>}
      </div>
    </div>
  );
}
