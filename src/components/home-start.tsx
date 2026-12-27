"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { Link, useRouter } from "@/i18n/routing";
import { parseText } from "@/lib/text/parse";
import type { ParseResponse } from "@/server/parse/contract";
import { BudgetField } from "./fields/number-field";
import { Opt } from "./fields/options";
import { Icon } from "./icons";
import { PreferenceTags } from "./preference-tags";
import { cleanChoice, compact, readCompare, withPref, writeChoice, writeCompare, type Choice } from "./state/choice";
import { useWords } from "./words";

const EXAMPLES = ["a", "b", "c", "d"] as const;
const MAX_TEXT = 500, WAIT_MS = 12_000;
type Reading = Omit<ParseResponse, "source"> & { source: ParseResponse["source"] };

const isReading = (v: unknown): v is Reading => {
  const r = v as Partial<Reading> | null;
  return !!r && typeof r.preferences === "object" && r.preferences !== null && Array.isArray(r.unknown) && Array.isArray(r.conflicts);
};
/** The same rules run in the browser when the server cannot answer, so nobody gets stuck here. */
async function understand(text: string): Promise<Reading> {
  try {
    const res = await fetch("/api/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(WAIT_MS) });
    const body: unknown = res.ok ? await res.json() : null;
    if (isReading(body)) return body;
  } catch { /* offline, slow or a broken answer */ }
  return { ...parseText(text), source: "rules", conflicts: [] };
}

/** `aside` stands next to the form. What we understood opens below both, on the full width. */
export function HomeStart({ title, aside }: { title: ReactNode; aside: ReactNode }) {
  const { t, f } = useWords();
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [needBudget, setNeedBudget] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null), result = useRef<HTMLDivElement>(null);
  const id = useId();

  async function submit(words = text) {
    if (!words.trim()) { setEmpty(true); box.current?.focus(); return; }
    setBusy(true);
    const r = await understand(words.trim());
    setReading(r);
    setChoice(cleanChoice({ prefs: r.preferences, prices: {}, reliability: r.wantsReliability }));
    setNeedBudget(false); setBusy(false);
    requestAnimationFrame(() => { result.current?.focus({ preventScroll: true }); result.current?.scrollIntoView({ block: "start" }); });
  }
  function show() {
    if (!choice || choice.prefs.budgetTry === undefined) { setNeedBudget(true); result.current?.querySelector<HTMLInputElement>("input[name=budget]")?.focus(); return; }
    const compare = readCompare(new URLSearchParams(window.location.search));
    router.push({ pathname: "/results", query: compact({ ...writeChoice(choice), ...writeCompare(compare) }) });
  }
  const understood = choice && (Object.keys(choice.prefs).length > 0 || choice.reliability);
  const format = (field: string, v: number) => (field === "budgetTry" ? f.money(v) : field === "kmPerYear" ? t("unit.km", { v: f.n(v) }) : t("tag.people", { n: v }));

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      <div className="min-w-0">
      {title}
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <label htmlFor={id} className="text-lg font-bold">{t("home.label")}</label>
        <textarea id={id} ref={box} rows={2} maxLength={MAX_TEXT} value={text} placeholder={t("home.placeholder")} aria-invalid={empty || undefined} aria-describedby={`${id}-e ${id}-h`}
          onChange={(e) => { setText(e.target.value); setEmpty(false); }}
          className="w-full rounded-field border-2 border-white lg:min-h-36 bg-white p-3.5 text-lg leading-snug text-[#15211c] placeholder:text-[#55645d] dark:border-[#d6eae0] dark:bg-[#0f1613] dark:text-[#e9f1ed] dark:placeholder:text-[#a8b8b0]" />
        <p id={`${id}-e`} role="alert" className="font-semibold text-bad empty:hidden">{empty ? t("home.empty") : ""}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-main max-sm:flex-1 max-sm:!px-3" aria-disabled={busy} onClick={(e) => { if (busy) e.preventDefault(); }}>{busy ? t("home.reading") : t("home.submit")}</button>
          <Link href="/quiz" className="btn min-h-[3.125rem] max-sm:flex-1 max-sm:!px-2">{t("home.quiz")}</Link>
        </div>
      </form>
      <div className="mt-6">
        <h2 className="!text-lg">{t("home.examplesTitle")}</h2>
        <ul className="mt-2">
          {EXAMPLES.map((k) => {
            const words = t(`home.examples.${k}`);
            return (
              <li key={k} className="border-t border-line last:border-b">
                <button type="button" className="group flex min-h-11 w-full items-center gap-3 py-1.5 text-left font-semibold leading-snug" onClick={() => { if (busy) return; setText(words); setEmpty(false); void submit(words); }}>
                  <Icon name="right" className="size-4" /><span className="underline-offset-4 group-hover:underline">{words}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p id={`${id}-h`} className="mt-3 text-[0.9375rem] text-muted">{t("home.textNote")}</p>
      </div>
      </div>
      {aside}
      </div>

      {reading && choice && (
        <div ref={result} tabIndex={-1} className="mt-8 grid grid-cols-[minmax(0,1fr)] scroll-mt-4 gap-5 border-t-2 border-line pt-7 outline-none" aria-labelledby={`${id}-r`}>
          <div>
            <h2 id={`${id}-r`}>{t(understood ? "home.understood" : "home.nothing")}</h2>
            <p className="mt-1 text-muted">{t(understood ? (reading.source === "ai" ? "home.byAi" : "home.byRules") : "home.nothingHint")}</p>
          </div>
          {reading.unknown.length > 0 && <p><strong>{t("home.unknown")}</strong> {reading.unknown.map((u) => `“${u}”`).join(", ")}</p>}
          {reading.conflicts.map((c) => (
            <fieldset key={c.field}>
              <legend className="mb-2 font-semibold">{t(`home.conflict.${c.field}`)}</legend>
              <div className="flex flex-wrap gap-2">
                {[c.rules, c.ai].map((v) => <Opt key={v} type="radio" name={`conflict-${c.field}`} checked={choice.prefs[c.field] === v} onChange={() => setChoice(cleanChoice(withPref(choice, { [c.field]: v })))}>{format(c.field, v)}</Opt>)}
              </div>
            </fieldset>
          ))}
          {choice.reliability && <p className="flex gap-2"><Icon name="warn" className="mt-0.5 size-5" /><span>{t("common.reliabilityNote")}</span></p>}
          {(reading.budgetMissing || needBudget) && (
            <div className="max-w-sm">
              <BudgetField value={choice.prefs.budgetTry} onCommit={(v) => { setChoice(withPref(choice, { budgetTry: v })); if (v) setNeedBudget(false); }} hint={choice.prefs.budgetTry === undefined ? t("home.budgetAsk") : undefined} required={needBudget ? t("field.budgetRequired") : undefined} />
            </div>
          )}
          <div className="grid gap-2">
            <p className="text-muted">{t("home.editHint")}</p>
            <PreferenceTags choice={choice} onChange={setChoice} />
          </div>
          <div><button type="button" className="btn btn-main" onClick={show}>{t("common.showCars")}<Icon name="right" /></button></div>
        </div>
      )}
    </>
  );
}
