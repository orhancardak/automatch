"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const DELAY = 250;

/** Slider that shows the value at once and hands it over shortly after the last movement. */
export function RangeField({ label, value, min, max, step, show, onCommit, disabled, hint }: {
  label: string; value: number; min: number; max: number; step: number; show: (v: number) => string; onCommit: (v: number) => void; disabled?: boolean; hint?: ReactNode;
}) {
  const id = useId();
  const [draft, setDraft] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const v = draft ?? value;
  function finish(n: number) { clearTimeout(timer.current); setDraft(null); if (n !== value) onCommit(n); }
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-semibold">{label}</label>
        <output htmlFor={id} className="text-right font-bold">{show(v)}</output>
      </div>
      <input id={id} type="range" className="range" min={min} max={max} step={step} value={v} disabled={disabled} aria-valuetext={show(v)} aria-describedby={hint ? `${id}-h` : undefined}
        onChange={(e) => { const n = Number(e.target.value); setDraft(n); clearTimeout(timer.current); timer.current = setTimeout(() => finish(n), DELAY); }}
        onBlur={() => { if (draft !== null) finish(draft); }} />
      {hint && <p id={`${id}-h`} className="text-[0.9375rem] text-muted">{hint}</p>}
    </div>
  );
}
