"use client";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import { compareRanks } from "@/lib/engine";
import { POWERTRAINS } from "@/lib/engine/domain";
import type { ModelFile, Powertrain, RankChange, RankedCar, RankResult } from "@/lib/engine/types";
import { CarPhoto } from "./car-photo";
import { CompareBar, CompareButton } from "./compare-tools";
import { CriteriaBars, Dial } from "./dial";
import { KmSlider } from "./fields/driving";
import { BudgetField } from "./fields/number-field";
import { WeightsField } from "./fields/options";
import { Icon } from "./icons";
import { PreferenceTags } from "./preference-tags";
import { Breakdown, CostLine, FactorNote, PriceLine, Score, Warnings } from "./score-parts";
import { sameChoice, withPref, writeChoice, type Choice, type Query } from "./state/choice";
import { useReorder } from "./state/use-reorder";
import { patchUrl, updateUrl, useChoice, useRanking, type Catalog } from "./state/use-choice";
import { carName, fullName, groupByModel, oneCarPerModel, useWords } from "./words";

const PAGE = 10;
const PLUG_IN: Powertrain[] = ["bev", "phev"];

/** Shown wherever a score needs a budget that nobody has given yet. */
export function NeedBudget({ choice, onReady }: { choice: Choice; onReady?: (c: Choice) => void }) {
  const { t } = useWords();
  const save = (v: number | undefined) => { if (v === undefined) return; const c = withPref(choice, { budgetTry: v }); onReady?.(c); updateUrl(writeChoice(c)); };
  return (
    <section className="max-w-lg rounded-panel bg-soft p-6">
      <h2>{t("needBudget.title")}</h2>
      <p className="mb-4 mt-1.5">{t("needBudget.text")}</p>
      <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
        <BudgetField value={undefined} onCommit={save} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-main">{t("common.showCars")}</button>
          <Link href="/quiz" className="link tap">{t("needBudget.quiz")}</Link>
        </div>
      </form>
    </section>
  );
}

export function Movement({ change }: { change: RankChange | undefined }) {
  const { t, criterion } = useWords();
  if (!change) return null;
  const { before, moved, driver } = change;
  const [icon, tone, text] = before === null ? (["plus", "text-accent", t("move.entered")] as const)
    : !moved ? (["same", "text-muted", t("move.same")] as const)
      : moved > 0 ? (["up", "text-accent", t("move.up", { n: moved })] as const) : (["down", "text-warn", t("move.down", { n: -moved })] as const);
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1.5 font-semibold ${tone}`}>
      <span className="inline-flex items-center gap-1.5"><Icon name={icon} className="size-4" />{text}</span>
      {driver && <span className="font-normal text-muted">{t("move.driver", { criterion: criterion(driver) })}</span>}
    </span>
  );
}

export function RelaxButtons({ result, onPick }: { result: RankResult; onPick: (patch: Partial<Choice["prefs"]>) => void }) {
  const { t, f } = useWords();
  return (
    <div className="grid justify-items-start gap-2">
      {result.relaxations.map((r) => (
        <button key={r.code} type="button" className="btn text-left" onClick={() => onPick(r.patch as Partial<Choice["prefs"]>)}>
          <span>{t(`relax.${r.code}`, { v: r.patch.budgetTry !== undefined ? f.money(r.patch.budgetTry) : String(r.patch.people ?? "") })}</span>
          <span className="font-normal text-muted">{t("relax.gain", { n: r.gain })}</span>
        </button>
      ))}
    </div>
  );
}

interface CardProps {
  item: RankedCar; place: number; others: RankedCar[]; first: boolean; budget: number; change: RankChange | undefined; models: ModelFile[]; carry: Query; compare: string[]; reliability: boolean;
}
function ResultCard({ item, place, others, first, budget, change, models, carry, compare, reliability }: CardProps) {
  const { t, f, fact, fuelOf, rangeOf, criterion, onlyByWeight } = useWords();
  const { car } = item;
  const detail = { pathname: "/cars/[slug]" as const, params: { slug: car.slug }, query: carry };
  const warnings = <Warnings car={car} warnings={item.warnings} models={models} carry={carry} all={reliability} />;
  const name = (
    <>
      <h3 className={first ? "wide text-3xl font-extrabold leading-none tracking-tight sm:text-4xl" : "wide text-2xl font-extrabold leading-tight"}><Link href={detail} className="hover:underline">{carName(car)}</Link></h3>
      <p className={first ? "text-lg" : ""}>{car.trim}</p>
      <p className="text-muted">{f.list([String(car.modelYear), fuelOf(car), t(`gear.${car.transmission}`), t(`body.${car.bodyType}`), ...(car.electricRangeKm === null ? [] : [rangeOf(car)])])}</p>
      {item.missing.length > 0 && <p className="font-semibold">{t("results.missing")}: {f.list(item.missing.map(criterion))}</p>}
      <Movement change={change} />
    </>
  );
  const money = (
    <dl className="grid grid-cols-1 gap-4 min-[26rem]:grid-cols-2">
      <div><dt className="text-muted">{t("common.price")}</dt><dd><PriceLine car={car} /></dd></div>
      <div><dt className="text-muted">{t("cost.label")}</dt><dd><CostLine cost={item.cost} /></dd></div>
    </dl>
  );
  const why = (
    <div className="grid content-start gap-4">
      <div>
        <h4 className="mb-1 font-bold">{t("results.strongest")}</h4>
        <ul className="grid gap-1.5">
          {item.strongest.map((k) => (
            <li key={k}><span className="font-semibold">{criterion(k)}.</span> {fact(car, item.criteria[k], budget)} {onlyByWeight(item.criteria[k]) && t("results.byWeight")}</li>
          ))}
        </ul>
      </div>
      {item.weakest && <div><h4 className="mb-1 font-bold">{t("results.weakest")}</h4><p><span className="font-semibold">{criterion(item.weakest)}.</span> {fact(car, item.criteria[item.weakest], budget)}</p></div>}
    </div>
  );
  return (
    <li data-id={car.id} data-fuel={car.powertrain} className={first ? "stage mb-6 overflow-hidden rounded-panel p-6 sm:p-9" : "border-b border-line bg-bg py-8"}>
      <article className="grid gap-6" aria-label={`${t("results.rank", { n: place })}: ${fullName(car)}`}>
        {first ? (
          <>
            <div className="grid items-start gap-x-8 gap-y-5 sm:grid-cols-[minmax(0,1fr)_13rem]">
              <div><p className="text-lg font-bold text-muted">{t("results.rank", { n: place })}</p>{name}</div>
              <Dial value={item.total} className="w-full max-w-52 max-sm:mx-auto" />
            </div>
            <div key={car.id} className="arrive -mx-2 sm:-mt-10"><CarPhoto car={car} eager className="mx-auto w-full max-w-2xl" sizes="(min-width: 64rem) 42rem, 92vw" /></div>
            {reliability && warnings}
            <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
              <div className="md:order-2 grid content-start gap-6">{money}{why}</div>
              <div><h4 className="mb-2 font-bold">{t("results.criteria")}</h4><CriteriaBars item={item} /></div>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-start gap-x-3 sm:grid-cols-[2.25rem_13rem_minmax(0,1fr)_auto] sm:gap-x-5">
              <p className="wide text-3xl font-black leading-none"><span aria-hidden="true">{place}</span><span className="sr-only">{t("results.rank", { n: place })}</span></p>
              <div className="tint rounded-field px-3 pb-3 pt-4 max-sm:order-last max-sm:col-span-full max-sm:mt-4"><CarPhoto car={car} className="mx-auto w-full max-w-72" sizes="(min-width: 40rem) 13rem, 75vw" /></div>
              <div>{name}</div>
              <Score value={item.total} />
            </div>
            {reliability && warnings}
            <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
              <div className="grid content-start gap-5">{money}<div className="max-md:hidden"><CriteriaBars item={item} tight /></div></div>
              {why}
            </div>
          </>
        )}
        {!reliability && warnings}
        <div className="flex flex-wrap items-start gap-3">
          <Link href={detail} className={`btn ${first ? "btn-main !min-h-[2.875rem]" : ""}`} aria-label={`${t("common.details")}: ${fullName(car)}`}>{t("common.details")}</Link>
          <CompareButton car={car} compare={compare} />
        </div>
        <div className="grid gap-1">
          <details className="disclosure"><summary>{t("breakdown.title")}</summary><div className="pt-2"><Breakdown car={item} /></div></details>
          {others.length > 0 && (
            <details className="disclosure">
              <summary>{t("results.otherPackages", { n: others.length })}</summary>
              <ul className="pt-1">
                {others.map((o) => (
                  <li key={o.car.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-t border-line py-2.5">
                    <span>
                      <Link href={{ pathname: "/cars/[slug]", params: { slug: o.car.slug }, query: carry }} className="link">{o.car.trim}</Link>
                      <span className="block text-muted">{f.list([fuelOf(o.car), t(`gear.${o.car.transmission}`), o.car.priceTry === null ? "" : f.money(o.car.priceTry)])}</span>
                    </span>
                    <span className="font-bold">{t("scenario.points", { v: f.score(o.total) })}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </article>
    </li>
  );
}

function More({ left, onClick }: { left: number; onClick: () => void }) {
  const { t } = useWords();
  return left > 0 ? <button type="button" className="btn mt-5" onClick={onClick}>{t("common.more", { n: left })}</button> : null;
}

function Eliminated({ result, carry }: { result: RankResult; carry: Query }) {
  const { t, reason } = useWords();
  const [count, setCount] = useState(PAGE);
  if (!result.eliminated.length) return null;
  return (
    <section aria-labelledby="out">
      <h2 id="out">{t("results.outTitle", { n: result.eliminated.length })}</h2>
      <p className="mt-1.5 text-muted">{t("results.outHint")}</p>
      <ul className="mt-4">
        {result.eliminated.slice(0, count).map(({ car, reasons }) => (
          <li key={car.id} className="grid gap-x-6 gap-y-1 border-t border-line py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <Link href={{ pathname: "/cars/[slug]", params: { slug: car.slug }, query: carry }} className="tap font-semibold underline-offset-4 hover:underline">{fullName(car)}</Link>
            <ul className="grid gap-1">{reasons.map((e) => <li key={e.code}>{reason(car, e)}</li>)}</ul>
          </li>
        ))}
      </ul>
      <More left={result.eliminated.length - count} onClick={() => setCount(count + 25)} />
    </section>
  );
}

export function Results({ catalog }: { catalog: Catalog }) {
  const { t, f } = useWords();
  const { choice, compare, carry } = useChoice();
  // The order the visitor arrived with. Later changes are measured against it.
  const [base, setBase] = useState(choice);
  const [count, setCount] = useState(PAGE);
  const [tuning, setTuning] = useState(false);
  const now = useRanking(catalog, choice), before = useRanking(catalog, base);
  const changed = !sameChoice(base, choice);
  const changes = useMemo(() => (changed && now && before ? new Map(compareRanks(oneCarPerModel(before, now), oneCarPerModel(now)).map((c) => [c.id, c])) : null), [changed, now, before]);

  const groups = useMemo(() => (now ? groupByModel(now.ranked) : []), [now]);
  const list = useReorder<HTMLOListElement>(groups.map((g) => g.best.car.id).join());

  if (!now) return <NeedBudget choice={choice} onReady={setBase} />;
  const save = (c: Choice) => updateUrl(writeChoice(c));
  const p = now.preferences, top = now.ranked[0];
  // Only for people who said they cannot charge. Hiding cars stays their decision, the score does not change.
  const wanted = p.powertrains.length ? p.powertrains : [...POWERTRAINS], unplugged = wanted.filter((x) => !PLUG_IN.includes(x));
  const plugIns = choice.prefs.canCharge === false && unplugged.length ? groups.filter((g) => PLUG_IN.includes(g.best.car.powertrain)).length : 0;
  return (
    <div className="grid gap-9">
      <p role="status" className="-mb-3 max-w-[62ch] text-xl leading-snug">{top ? t.rich(changed ? "results.topNow" : "results.top", { car: carName(top.car), score: f.score(top.total), b: (x) => <strong className="font-extrabold">{x}</strong> }) : t("results.noneShort")}</p>
      <section aria-labelledby="yours">
        <div className="mb-2.5 flex flex-wrap items-baseline gap-x-3"><h2 id="yours" className="!text-xl">{t("results.yours")}</h2><p className="text-muted">{t("results.yoursHint")}</p></div>
        <PreferenceTags choice={choice} onChange={save} />
        {choice.reliability && <p className="mt-4 flex gap-2"><Icon name="warn" className="mt-0.5 size-5" /><span>{t("common.reliabilityNote")}</span></p>}
      </section>

      <div className="grid gap-8 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-12">
        <aside aria-label={t("results.tune")} className="lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto lg:pb-1 lg:pr-1">
          <button type="button" className="btn w-full lg:hidden" aria-expanded={tuning} aria-controls="tune" onClick={() => setTuning(!tuning)}>{t("results.tune")}</button>
          <div id="tune" className={`mt-3 gap-6 rounded-panel bg-soft p-5 lg:mt-0 lg:grid ${tuning ? "grid" : "hidden"}`}>
            <h2 className="hidden !text-xl lg:block">{t("results.tune")}</h2>
            <KmSlider value={p.kmPerYear} onChange={(v) => patchUrl({ kmPerYear: v }, "replace")} />
            <WeightsField value={p.weights} onChange={(k, v) => patchUrl({ weights: { ...choice.prefs.weights, [k]: v } }, "replace")} />
            {changed && <button type="button" className="btn" onClick={() => save(base)}>{t("results.undo")}</button>}
          </div>
        </aside>

        <section aria-labelledby="list">
          <h2 id="list">{t("results.count", { n: now.ranked.length })}</h2>
          {top ? (
            <>
              <p className="mt-1.5 text-muted">{t("cost.only")}</p>
              {plugIns > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-panel bg-soft p-5">
                  <p className="min-w-0 flex-1 basis-64">{t("results.noCharger", { n: plugIns })}</p>
                  <button type="button" className="btn" onClick={() => patchUrl({ powertrains: unplugged })}>{t("results.hidePlugIns")}</button>
                </div>
              )}
              <p className="mt-1.5 text-muted">{t("common.photoNote")}</p>
              <ol ref={list} className="relative mt-5">
                {groups.slice(0, count).map((g, i) => (
                  <ResultCard key={g.best.car.id} item={g.best} place={i + 1} others={g.others} first={i === 0} budget={p.budgetTry} change={changes?.get(g.best.car.id)} models={catalog.models} carry={carry} compare={compare} reliability={choice.reliability} />
                ))}
              </ol>
              <More left={groups.length - count} onClick={() => setCount(count + PAGE)} />
            </>
          ) : (
            <div className="mt-4 grid gap-4">
              <p>{t(!catalog.cars.length ? "common.emptyCatalog" : now.relaxations.length ? "results.noneRelax" : "results.noneStuck")}</p>
              <RelaxButtons result={now} onPick={(patch) => patchUrl(patch)} />
            </div>
          )}
          {top && <p className="mt-6 max-w-[75ch] text-muted"><FactorNote file={catalog.assumptions} /></p>}
          {top && <p className="mt-4"><Link href={{ pathname: "/scenario", query: carry }} className="link tap">{t("results.toScenario")}<Icon name="right" className="size-4" /></Link></p>}
        </section>
      </div>

      {top && now.relaxations.length > 0 && (
        <section aria-labelledby="relax"><h2 id="relax" className="mb-3">{t("relax.title")}</h2><RelaxButtons result={now} onPick={(patch) => patchUrl(patch)} /></section>
      )}
      <Eliminated result={now} carry={carry} />
      <CompareBar cars={catalog.cars} compare={compare} carry={carry} />
    </div>
  );
}
