"use client";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/routing";
import { rank, toAssumptions } from "@/lib/engine";
import type { AssumptionsFile, Car } from "@/lib/engine/types";
import { parseText } from "@/lib/text/parse";
import { READERS, type ParseResponse, type Reader } from "@/server/parse/contract";
import { CarPhoto } from "./car-photo";
import { BudgetField } from "./fields/number-field";
import { Opt } from "./fields/options";
import { Icon } from "./icons";
import { PreferenceTags } from "./preference-tags";
import { cleanChoice, compact, readCompare, toPreferences, withoutBudget, withPref, writeChoice, writeCompare, type Choice } from "./state/choice";
import { carName, groupByModel, useWords, visibleTags } from "./words";

const EXAMPLES = ["a", "b", "c", "d"] as const;
const MAX_TEXT = 500, WAIT_MS = 12_000, EXAMPLE_MS = 6_000;

const isReading = (v: unknown): v is ParseResponse => {
  const r = v as Partial<ParseResponse> | null;
  return !!r && typeof r.preferences === "object" && r.preferences !== null && Array.isArray(r.unknown) && Array.isArray(r.conflicts);
};
const byRules = (text: string): ParseResponse => ({ ...parseText(text), source: "rules", conflicts: [] });
/** The rules run in the browser, also when the AI cannot answer, so nobody gets stuck here. */
async function understand(text: string, reader: Reader): Promise<ParseResponse> {
  if (reader === "ai") try {
    const res = await fetch("/api/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, reader }), signal: AbortSignal.timeout(WAIT_MS) });
    const body: unknown = res.ok ? await res.json() : null;
    if (isReading(body)) return body;
  } catch { /* offline, slow or a broken answer */ }
  return byRules(text);
}
async function aiIsOn(): Promise<boolean> {
  try { return ((await (await fetch("/api/health", { signal: AbortSignal.timeout(WAIT_MS) })).json()) as { aiEnabled?: boolean }).aiEnabled === true; } catch { return false; }
}
const toChoice = (r: Pick<ParseResponse, "preferences" | "wantsReliability">) => cleanChoice({ prefs: r.preferences, prices: {}, reliability: r.wantsReliability });

/** The words on the left change the car on the right while they are typed. Rules and engine are the real ones. */
export function Hero({ cars, assumptions }: { cars: Car[]; assumptions: AssumptionsFile }) {
  const { t, f, preference, fuelOf } = useWords();
  const router = useRouter(), id = useId();
  const [text, setText] = useState(""), [example, setExample] = useState(0), [paused, setPaused] = useState(false);
  const [reader, setReader] = useState<Reader>("rules"), [ai, setAi] = useState<"unasked" | "asking" | "on" | "off">("unasked");
  const [busy, setBusy] = useState(false), [empty, setEmpty] = useState(false), [needBudget, setNeedBudget] = useState(false);
  const [reading, setReading] = useState<ParseResponse | null>(null), [choice, setChoice] = useState<Choice | null>(null);
  const box = useRef<HTMLTextAreaElement>(null), panel = useRef<HTMLDivElement>(null);
  const typed = text.trim() !== "", words = t(`home.examples.${EXAMPLES[example]!}`);

  // The examples take turns until somebody types, pauses them, or has asked for less motion.
  const running = !typed && !paused && !reading;
  useEffect(() => {
    if (!running || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => { if (!document.hidden) setExample((n) => (n + 1) % EXAMPLES.length); }, EXAMPLE_MS);
    return () => clearInterval(timer);
  }, [running]);

  const shown = useDeferredValue(typed ? text : words);
  const live = useMemo(() => {
    const r = parseText(shown), c = toChoice(r), known = visibleTags(c).filter((k) => c.prefs[k] !== undefined);
    const scored = c.prefs.budgetTry !== undefined;
    // Without a budget the other wishes still filter, but there is no score to show.
    const p = toPreferences(scored ? c : withPref(c, { budgetTry: Math.max(...cars.map((x) => x.priceTry ?? 0)) }))!;
    const { ranked } = rank(cars, p, toAssumptions(assumptions, ""));
    return { choice: c, known, scored, unknown: r.unknown, n: ranked.length, top: groupByModel(ranked).slice(0, 3).map((g) => g.best) };
  }, [shown, cars, assumptions]);
  const [first, ...next] = live.top, values = { ...withoutBudget(live.choice), budgetTry: live.choice.prefs.budgetTry };
  const query = compact(writeChoice(live.choice));

  function go(c: Choice) {
    const compare = readCompare(new URLSearchParams(window.location.search));
    router.push({ pathname: "/results", query: compact({ ...writeChoice(c), ...writeCompare(compare) }) });
  }
  async function submit() {
    if (!typed) { setEmpty(true); box.current?.focus(); return; }
    setBusy(true);
    const r = await understand(text.trim(), reader), c = toChoice(r);
    setBusy(false);
    // With the rules everything was already on screen while typing. The page stops only when something is missing.
    if (r.source === "rules" && reader === "rules" && c.prefs.budgetTry !== undefined) { go(c); return; }
    setReading(r); setChoice(c); setNeedBudget(false);
    requestAnimationFrame(() => { panel.current?.focus({ preventScroll: true }); panel.current?.scrollIntoView({ block: "start" }); });
  }
  function show() {
    if (!choice || choice.prefs.budgetTry === undefined) { setNeedBudget(true); panel.current?.querySelector<HTMLInputElement>("input[name=budget]")?.focus(); return; }
    go(choice);
  }
  async function pick(r: Reader) {
    setReader(r);
    if (r === "rules" || ai === "on") return;
    setAi("asking");
    const on = await aiIsOn();
    setAi(on ? "on" : "off");
    if (!on) setReader("rules");
  }
  const type = (words: string) => { setText(words); setEmpty(false); setReading(null); box.current?.focus(); };
  const understood = choice && (Object.keys(choice.prefs).length > 0 || choice.reliability);
  const format = (field: string, v: number) => (field === "budgetTry" ? f.money(v) : field === "kmPerYear" ? t("unit.km", { v: f.n(v) }) : t("tag.people", { n: v }));

  return (
    <>
      <section aria-labelledby={`${id}-t`} data-fuel={first?.car.powertrain} className="stage overflow-hidden">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-10 lg:min-h-[39rem] lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)]">
          <div className="self-center py-8 lg:py-9">
            <h1 id={`${id}-t`}>{t("home.title")}</h1>
            <p className="mb-6 mt-3 max-w-[44ch] text-lg leading-snug text-muted">{t("home.lead")}</p>
            <form onSubmit={(e) => { e.preventDefault(); if (!busy) void submit(); }}>
              <div className="paper p-2 shadow-[0_1.25rem_3rem_-1rem_#00000073] has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-offset-3 has-[textarea:focus-visible]:outline-lane">
                <label htmlFor={id} className="block px-3 pt-2.5 font-bold">{t("home.label")}</label>
                <textarea id={id} ref={box} rows={2} maxLength={MAX_TEXT} value={text} placeholder={words} aria-invalid={empty || undefined} aria-describedby={`${id}-e`}
                  onChange={(e) => { setText(e.target.value); setEmpty(false); setReading(null); }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                  className="block w-full resize-none bg-transparent px-3 py-1.5 text-xl leading-snug outline-none placeholder:text-muted" />
                <p id={`${id}-e`} role="alert" className="px-3 pb-2 font-semibold text-bad empty:hidden">{empty ? t("home.empty") : ""}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <fieldset className="flex min-w-0 rounded-field bg-soft p-1">
                    <legend className="sr-only">{t("home.reader.legend")}</legend>
                    {READERS.map((r) => (
                      <label key={r} className="relative flex min-h-11 items-center gap-1.5 rounded-[0.45rem] px-3 font-semibold has-checked:bg-bg has-checked:shadow-sm has-focus-visible:outline-3 has-focus-visible:outline-ink">
                        <input type="radio" name="reader" value={r} checked={reader === r} onChange={() => void pick(r)} className="absolute inset-0 cursor-pointer opacity-0" />
                        <Icon name={r === "ai" ? "spark" : "check"} className="size-4" />{t(`home.reader.${r}`)}
                      </label>
                    ))}
                  </fieldset>
                  <button type="submit" className="btn min-h-[3.25rem] !border-lane !bg-lane !px-5 text-lg text-[#10141c] hover:brightness-95 max-sm:w-full" aria-disabled={busy}>{busy ? t("home.reading") : t("common.showCars")}<Icon name="right" /></button>
                </div>
              </div>
              <p role="status" className="mt-2.5 text-[0.9375rem] leading-snug text-muted">{t(ai === "asking" ? "home.reader.asking" : ai === "off" ? "home.reader.off" : reader === "ai" ? "home.reader.aiNote" : "home.reader.rulesNote")}</p>
            </form>

            {typed ? (
              <div className="mt-5 min-h-24 lg:min-h-[14.75rem]">
                <h2 className="wide mb-2 !text-base !tracking-normal">{t("home.live.understood")}</h2>
                {live.known.length > 0 || live.choice.reliability ? (
                  <ul className="flex flex-wrap gap-2">
                    {live.known.map((k) => { const v = preference(k, values); return <li key={k + v} className="rise rounded-full bg-white px-3 py-1 font-semibold text-[#10141c]"><span className="font-normal">{t(`tag.name.${k}`)}: </span>{v}</li>; })}
                    {live.choice.reliability && <li className="rise rounded-full bg-white px-3 py-1 font-semibold text-[#10141c]">{t("home.live.reliable")}</li>}
                  </ul>
                ) : <p>{t("home.live.nothing")}</p>}
                {live.known.length > 0 && !live.scored && <p className="mt-2 font-semibold">{t("home.live.noBudget")}</p>}
              </div>
            ) : (
              <div className="mt-5 min-h-24">
                <h2 className="wide mb-2 !text-base !tracking-normal">{t("home.examplesTitle")}</h2>
                <ul className="flex flex-wrap gap-2">
                  {EXAMPLES.map((k, i) => (
                    <li key={k}><button type="button" onClick={() => type(t(`home.examples.${k}`))} className={`min-h-11 rounded-full border px-3.5 py-1.5 text-left font-semibold leading-tight hover:bg-soft ${i === example ? "border-white bg-soft" : "border-edge"}`}>{t(`home.examples.${k}`)}</button></li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {first && (
            <div className="relative flex flex-col justify-end lg:pt-10">
              <div className="flex items-start justify-between gap-4">
                <div key={first.car.id} className="rise min-w-0">
                  <p className="font-semibold text-muted">{t(typed ? "home.live.top" : "home.live.example")}</p>
                  <p className="wide mt-0.5 text-3xl font-extrabold leading-none tracking-tight sm:text-4xl"><Link href={{ pathname: "/cars/[slug]", params: { slug: first.car.slug }, query }} className="underline-offset-4 hover:underline">{carName(first.car)}</Link></p>
                  <p className="mt-2 text-lg leading-snug">{first.car.priceTry !== null && f.money(first.car.priceTry)}<span className="block text-base text-muted">{fuelOf(first.car)}{first.cost.yearlyTry !== null && `, ${t("home.live.yearly", { v: f.money(first.cost.yearlyTry) })}`}</span></p>
                </div>
                {live.scored && <p className="text-right leading-none"><span className="sr-only">{t("common.score")}: </span><span className="wide text-6xl font-black tracking-tighter sm:text-7xl">{f.score(first.total)}</span><span className="mt-1 block text-muted">/ 100</span></p>}
              </div>
              <div key={`${first.car.id}-p`} className="arrive relative z-[1] -mb-11 mt-4 flex aspect-[2/1] items-end lg:-ml-8 lg:aspect-[1.75/1]"><CarPhoto car={first.car} eager className="max-h-full w-full" sizes="(min-width: 64rem) 42rem, 95vw" /></div>
            </div>
          )}
        </div>
        <div className="road relative pt-14 text-white">
          <div key={first?.car.id} aria-hidden="true" className="lane lane-move" />
          <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
            <p className="font-semibold">{t("home.live.count", { n: live.n, total: cars.length })}</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {next.map((r, i) => <li key={r.car.id}><Link href={{ pathname: "/cars/[slug]", params: { slug: r.car.slug }, query }} className="tap underline-offset-4 hover:underline"><span className="text-[#b9c0cc]">{i + 2}.</span> <span className="font-semibold">{carName(r.car)}</span>{live.scored && <span className="text-[#b9c0cc]">{f.score(r.total)}</span>}</Link></li>)}
            </ul>
            {!typed && <button type="button" className="tap font-semibold underline-offset-4 hover:underline motion-reduce:hidden" onClick={() => setPaused(!paused)}><Icon name={paused ? "play" : "pause"} className="size-4" />{t(paused ? "home.live.play" : "home.live.pause")}</button>}
          </div>
        </div>
      </section>

      {reading && choice && (
        <div className="wrap">
          <div ref={panel} tabIndex={-1} className="mt-8 grid grid-cols-[minmax(0,1fr)] scroll-mt-4 gap-5 rounded-panel bg-soft p-5 outline-none sm:p-8" role="group" aria-labelledby={`${id}-r`}>
            <div>
              <h2 id={`${id}-r`}>{t(understood ? "home.understood" : "home.nothing")}</h2>
              <p className="mt-1 text-muted">{t(!understood ? "home.nothingHint" : reading.source === "ai" ? "home.byAi" : reader === "ai" ? "home.aiFailed" : "home.byRules")}</p>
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
            <div><button type="button" className="btn btn-main" onClick={show}>{t("home.toResults")}<Icon name="right" /></button></div>
          </div>
        </div>
      )}
    </>
  );
}
