"use client";
import { useEffect, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/routing";
import type { ParsedPreferences } from "@/lib/engine/types";
import { BudgetField } from "./fields/number-field";
import { Icon } from "./icons";
import { PreferenceEditor } from "./preference-tags";
import { carryFrom, chargingMatters, readChoice, withPref, writeChoice, EMPTY_CHOICE, type Choice } from "./state/choice";
import { updateUrl, useChoice } from "./state/use-choice";
import { useWords, type TagKey } from "./words";

const STEPS = ["budget", "km", "city", "people", "musts", "charge", "weights"] as const;
type Step = (typeof STEPS)[number];
const FIELDS: Record<Step, TagKey[]> = { budget: ["budgetTry"], km: ["kmPerYear"], city: ["cityShare"], people: ["people"], musts: ["powertrains", "transmissions", "bodyTypes"], charge: ["canCharge"], weights: ["weights"] };
const stepsFor = (c: Choice) => STEPS.filter((s) => s !== "charge" || chargingMatters(c.prefs));

/** Step and answers live in the address, so back, refresh and a shared link all work. */
export function Quiz({ prices }: { prices: { min: number; max: number } | null }) {
  const { t, f } = useWords();
  const router = useRouter();
  const { params, choice } = useChoice();
  const [needBudget, setNeedBudget] = useState(false);
  const form = useRef<HTMLFormElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const steps = stepsFor(choice);
  const wanted = STEPS.find((s) => s === params.get("step")) ?? "budget";
  // Later steps need the budget first, and a skipped step falls back to the one before it.
  const step: Step = choice.prefs.budgetTry === undefined ? "budget" : steps.includes(wanted) ? wanted : "musts";
  const index = steps.indexOf(step), last = index === steps.length - 1;
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } heading.current?.focus(); }, [step]);

  const save = (c: Choice) => updateUrl(writeChoice(c), "replace");
  function go(from: Choice, by: 1 | -1) {
    const list = stepsFor(from), next = list[list.indexOf(step) + by];
    if (next) { updateUrl({ step: next }); return; }
    if (by > 0) router.push({ pathname: "/results", query: carryFrom(new URLSearchParams(window.location.search)) });
  }
  function submit() {
    const invalid = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    const now = readChoice(new URLSearchParams(window.location.search));
    if (now.prefs.budgetTry === undefined) { setNeedBudget(true); form.current?.querySelector<HTMLInputElement>("input[name=budget]")?.focus(); return; }
    if (invalid) { invalid.focus(); return; }
    // An answer about charging means nothing once electric and plug-in cars are out.
    const clean = chargingMatters(now.prefs) ? now : withPref(now, { canCharge: undefined, homeChargeShare: undefined, phevElectricShare: undefined });
    save(clean); go(clean, 1);
  }
  function skip() {
    const blank: ParsedPreferences = Object.fromEntries(FIELDS[step].map((k) => [k, undefined]));
    const next = withPref(choice, blank);
    save(next); go(next, 1);
  }
  // The buttons change places between steps, so the second half of a double click would land on another one.
  const once = (e: { detail: number; preventDefault: () => void }, act?: () => void) => { if (e.detail > 1) e.preventDefault(); else act?.(); };
  const started = Object.keys(choice.prefs).length > 0;
  return (
    <form ref={form} noValidate className="grid gap-7" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div>
        <p className="font-semibold text-muted">{t("quiz.progress", { n: index + 1, total: steps.length })}</p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">{steps.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-accent" : "bg-line"}`} />)}</div>
      </div>
      <div className="grid gap-5">
        <div>
          <h2 ref={heading} tabIndex={-1} className="outline-none">{t(`quiz.${step}.title`)}</h2>
          <p className="mt-1.5 text-muted">{t(`quiz.${step}.hint`)}</p>
        </div>
        {step === "budget" ? (
          <div className="max-w-sm">
            <BudgetField value={choice.prefs.budgetTry} onCommit={(v) => { save(withPref(choice, { budgetTry: v })); setNeedBudget(v === undefined); }}
              hint={prices && t("quiz.priceRange", { min: f.money(prices.min), max: f.money(prices.max) })} required={needBudget ? t("field.budgetRequired") : undefined} />
          </div>
        ) : FIELDS[step].map((k) => <PreferenceEditor key={k} field={k} choice={choice} onChange={save} hideLegend={step !== "musts"} />)}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <button type="submit" className="btn btn-main order-2" onClick={(e) => once(e)}>{t(last ? "common.showCars" : "quiz.next")}<Icon name="right" /></button>
        {index > 0 && <button type="button" className="btn order-1" onClick={(e) => once(e, () => go(choice, -1))}><Icon name="left" />{t("quiz.back")}</button>}
        {index > 0 && <button type="button" className="btn btn-text order-3" onClick={(e) => once(e, skip)}>{t("quiz.skip")}</button>}
        {started && <button type="button" className="btn btn-text order-4 sm:ml-auto" onClick={() => { updateUrl({ ...writeChoice(EMPTY_CHOICE), step: null }); setNeedBudget(false); }}>{t("quiz.restart")}</button>}
      </div>
      {index === 0 && <p className="text-muted">{t("quiz.preferText")} <Link href="/" className="link">{t("quiz.preferTextLink")}</Link></p>}
    </form>
  );
}
