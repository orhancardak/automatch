"use client";
import { Suspense } from "react";
import { personalTriggers } from "@/lib/engine";
import type { Issue, ParsedPreferences, UseTrigger } from "@/lib/engine/types";
import { Icon } from "./icons";
import { withoutBudget } from "./state/choice";
import { useChoice } from "./state/use-choice";
import { useWords } from "./words";

/** The answers each trigger rests on. Without them we would be calling a default "your use". */
const NEEDS: Partial<Record<UseTrigger, (keyof ParsedPreferences)[]>> = {
  short_trips: ["kmPerYear", "cityShare"], city: ["cityShare"], motorway: ["cityShare"], high_mileage: ["kmPerYear"], fast_charging: ["canCharge"],
};

/** Kinds of use that a source links to this issue. The visitor's own are pointed out. */
export function UseTriggers({ issue }: { issue: Issue }) {
  if (!issue.triggers.length) return null;
  return <Suspense fallback={<Labels issue={issue} mine={[]} />}><Personal issue={issue} /></Suspense>;
}

function Personal({ issue }: { issue: Issue }) {
  const { t, f } = useWords();
  const { choice } = useChoice();
  const p = { ...withoutBudget(choice), budgetTry: choice.prefs.budgetTry ?? 1 };
  const mine = personalTriggers(issue, p).filter((x) => NEEDS[x]?.every((k) => choice.prefs[k] !== undefined));
  const about = new Set(mine.flatMap((x) => (x === "motorway" ? ["highway"] : NEEDS[x] ?? [])));
  const facts = [
    about.has("kmPerYear") ? t("trigger.km", { v: f.n(p.kmPerYear) }) : null, about.has("cityShare") ? t("trigger.city", { v: f.percent(p.cityShare) }) : null,
    about.has("highway") ? t("trigger.highway", { v: f.percent(1 - p.cityShare) }) : null, about.has("canCharge") ? t("trigger.noCharger") : null,
  ].filter((x) => x !== null);
  return <Labels issue={issue} mine={mine} note={mine.length ? t("trigger.yours", { facts: f.list(facts) }) : undefined} />;
}

function Labels({ issue, mine, note }: { issue: Issue; mine: UseTrigger[]; note?: string }) {
  const { t } = useWords();
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{t("trigger.title")}</span>
        <ul className="flex flex-wrap gap-2">
          {issue.triggers.map((x) => <li key={x} className={`flex items-center gap-1.5 rounded border-2 px-2 py-0.5 leading-snug ${mine.includes(x) ? "border-warn font-bold" : "border-line"}`}>{mine.includes(x) && <Icon name="warn" className="size-4 text-warn" />}{t(`trigger.kind.${x}`)}</li>)}
        </ul>
      </div>
      {note && <p className="mt-2 font-semibold">{note}</p>}
    </div>
  );
}
