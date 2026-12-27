"use client";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import type { Car } from "@/lib/engine/types";
import { Icon } from "./icons";
import { MAX_COMPARE, readCompare, writeCompare, type Query } from "./state/choice";
import { updateUrl } from "./state/use-choice";
import { fullName, useWords } from "./words";

const current = () => readCompare(new URLSearchParams(window.location.search));

export function CompareButton({ car, compare, small }: { car: Car; compare: string[]; small?: boolean }) {
  const { t } = useWords();
  const [refused, setRefused] = useState(false);
  const inside = compare.includes(car.slug), full = compare.length >= MAX_COMPARE;
  function toggle() {
    const now = current();
    if (now.includes(car.slug)) updateUrl(writeCompare(now.filter((s) => s !== car.slug)), "replace");
    else if (now.length >= MAX_COMPARE) setRefused(true);
    else updateUrl(writeCompare([...now, car.slug]), "replace");
  }
  return (
    <span className="inline-grid gap-1">
      <button type="button" className={`btn ${small ? "!min-h-11 !border-line !px-3 text-[0.9375rem]" : ""}`} aria-pressed={inside} aria-label={`${t(inside ? "compareTool.inside" : "compareTool.add")}: ${fullName(car)}`} onClick={toggle}>
        <Icon name={inside ? "check" : "plus"} />{t(small ? (inside ? "compareTool.insideShort" : "compareTool.go") : inside ? "compareTool.inside" : "compareTool.add")}
      </button>
      <span role="status" className="max-w-60 text-[0.9375rem] font-semibold empty:hidden">{refused && full && !inside ? t("compareTool.full", { n: MAX_COMPARE }) : ""}</span>
    </span>
  );
}

/** Drops cars that left the catalogue from an old link, so that they neither count nor take up a place. */
export function useKnownCompare(cars: Car[], compare: string[]) {
  useEffect(() => {
    const known = compare.filter((s) => cars.some((c) => c.slug === s));
    if (known.length < compare.length) updateUrl(writeCompare(known), "replace");
  }, [cars, compare]);
}

/** Stays at the bottom while cars are picked. */
export function CompareBar({ cars, compare, carry }: { cars: Car[]; compare: string[]; carry: Query }) {
  const { t } = useWords();
  useKnownCompare(cars, compare);
  const picked = compare.flatMap((s) => cars.find((c) => c.slug === s) ?? []);
  if (!picked.length) return null;
  return (
    <section aria-label={t("compareTool.bar")} className="sticky bottom-0 z-10 -mx-5 mt-2 border-t-2 border-ink bg-bg px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-4">
        <p className="font-bold" role="status">{t("compareTool.count", { n: picked.length })}</p>
        <ul className="hidden flex-1 flex-wrap gap-2 md:flex">
          {picked.map((c) => (
            <li key={c.id}>
              <button type="button" className="flex min-h-11 items-center gap-2 rounded-field bg-soft px-3 text-left font-semibold leading-tight" onClick={() => updateUrl(writeCompare(current().filter((s) => s !== c.slug)), "replace")}>
                <span className="max-w-56 truncate"><span className="sr-only">{t("compareTool.remove")}: </span>{fullName(c)}</span><Icon name="close" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-text ml-auto md:hidden" onClick={() => updateUrl(writeCompare([]), "replace")}>{t("compareTool.clear")}</button>
        {picked.length > 1 ? <Link href={{ pathname: "/compare", query: carry }} className="btn btn-main max-sm:!px-4">{t("compareTool.go")}</Link> : <p className="w-full text-muted sm:w-auto">{t("compareTool.oneMore")}</p>}
      </div>
    </section>
  );
}
