"use client";
import { useId } from "react";
import { CRITERIA } from "@/lib/engine/domain";
import type { RankedCar } from "@/lib/engine/types";
import { useWords } from "./words";

/** The bezel of a watch from 0 to 100: one tick per point, lit up to the score. The number itself is always written next to it. */
const SWEEP = 300, START = -SWEEP / 2;
const at = (v: number, r: number) => { const a = ((START + (v / 100) * SWEEP - 90) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
const ring = (r: number) => `M${at(0, r)}A${r} ${r} 0 1 1 ${at(100, r)}`;
const lines = (step: number, from: number) => Array.from({ length: 100 / step + 1 }, (_, i) => `M${at(i * step, from)}L${at(i * step, 97)}`).join("");
const POINTS = lines(1, 92.5), TENS = lines(10, 88);

export function Bezel({ value, className = "" }: { value: number; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={`block ${className}`} fill="none" stroke="currentColor">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><path d={ring(92)} pathLength={100} className="dial-arc" stroke="#fff" strokeWidth="16" style={{ strokeDasharray: `${value + 0.3} 101` }} /></mask>
      <path d={ring(99.4)} className="text-edge" strokeWidth="0.35" />
      <g className="text-edge" opacity="0.6"><path d={POINTS} strokeWidth="0.45" /><path d={TENS} strokeWidth="0.8" /></g>
      <g className="text-gold" mask={`url(#${id})`}><path d={POINTS} strokeWidth="0.7" /><path d={TENS} strokeWidth="1.3" /></g>
      <g className="dial-hand text-gold" style={{ transform: `rotate(${START + (value / 100) * SWEEP}deg)` }}><path d="M100 1.500L102.300 7H97.700z" fill="currentColor" stroke="none" /><path d="M100 7V21" strokeWidth="0.9" /></g>
    </svg>
  );
}

export function Dial({ value, className = "" }: { value: number; className?: string }) {
  const { t, f } = useWords();
  return (
    <div className={`relative ${className}`}>
      <Bezel value={value} className="w-full" />
      <p className="absolute inset-0 grid content-center text-center leading-none">
        <span className="sr-only">{t("common.score")}: </span>
        <span className="wide block text-5xl">{f.score(value)}</span>
        <span className="mt-2 block text-[0.9375rem] text-muted">/ 100</span>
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
