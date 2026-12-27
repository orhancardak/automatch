"use client";
import { CRITERIA } from "@/lib/engine/domain";
import type { RankedCar } from "@/lib/engine/types";
import { useWords } from "./words";

/** An instrument dial from 0 to 100. The hand and the arc repeat the number written in the middle. */
const SWEEP = 240, START = -SWEEP / 2;
const angle = (v: number) => START + (v / 100) * SWEEP;
const at = (v: number, r: number) => { const a = ((angle(v) - 90) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
const ARC = `M${at(0, 88)}A88 88 0 1 1 ${at(100, 88)}`;
const TICKS = Array.from({ length: 21 }, (_, i) => i * 5);

export function Dial({ value, className = "" }: { value: number; className?: string }) {
  const { t, f } = useWords();
  return (
    <div className={`relative ${className}`}>
      <svg viewBox="0 0 200 152" aria-hidden="true" className="block w-full" fill="none" stroke="currentColor">
        <path d={ARC} className="text-line" strokeWidth="13" />
        <path d={ARC} pathLength={100} className="dial-arc text-accent" strokeWidth="13" style={{ strokeDasharray: `${value} 101` }} />
        {TICKS.map((v) => <path key={v} d={`M${at(v, 77)}L${at(v, v % 25 ? 73 : 68)}`} className="text-muted" strokeWidth={v % 25 ? 1.5 : 2.5} />)}
        <g className="dial-hand text-ink" style={{ transform: `rotate(${angle(value)}deg)` }}><path d="M100 26L94.500 40H105.500z" fill="currentColor" stroke="none" /></g>
      </svg>
      <p className="absolute inset-x-0 top-[38%] text-center leading-none">
        <span className="sr-only">{t("common.score")}: </span>
        <span className="block text-5xl font-extrabold tracking-tight">{f.score(value)}</span>
        <span className="mt-1 block text-muted">/ 100</span>
      </p>
    </div>
  );
}

/** The six sub-scores. One hue: longer means better, and the number stands next to every bar. */
export function CriteriaBars({ item, tight }: { item: RankedCar; tight?: boolean }) {
  const { t, f, criterion, raw } = useWords();
  return (
    <ul className={`grid ${tight ? "gap-1.5" : "gap-3"}`}>
      {CRITERIA.map((k) => {
        const r = item.criteria[k];
        const bar = <span aria-hidden="true" className={`bar ${r.weight === 0 ? "opacity-50" : ""}`}><span style={{ width: `${r.score ?? 0}%` }} /></span>;
        const number = <span className="text-right font-bold">{r.score === null ? "–" : f.score(r.score)}</span>;
        return tight ? (
          <li key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.75rem] items-center gap-x-2.5 text-[0.9375rem] leading-snug"><span className="text-muted">{criterion(k)}</span>{bar}{number}</li>
        ) : (
          <li key={k}>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 leading-snug"><span className="font-semibold">{criterion(k)}</span><span className="text-muted">{r.raw === null ? t("common.noData") : raw(k, r.raw)}{r.weight === 0 && `, ${t("results.notCounted")}`}</span></span>
            <span className="mt-1 grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-3">{bar}{number}</span>
          </li>
        );
      })}
    </ul>
  );
}
