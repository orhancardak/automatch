"use client";
import { useId, useState, type ReactNode } from "react";
import { parseText } from "@/lib/text/parse";
import { useWords } from "../words";
import { LIMITS } from "../state/choice";

interface Props {
  label: string; value: number | undefined; onCommit: (v: number | undefined) => void;
  /** Undefined = cannot be read as a number. */
  read: (text: string) => number | undefined;
  show: (v: number) => string;
  range: readonly [number, number]; error: string;
  unit?: string; hint?: ReactNode; placeholder?: string; name: string; required?: string; hideLabel?: boolean;
}

/** Text box for a number. The value is taken on Enter or when leaving the box. */
export function NumberField({ label, value, onCommit, read, show, range: [min, max], error, unit, hint, placeholder, name, required, hideLabel }: Props) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const text = draft ?? (value === undefined ? "" : show(value));
  function commit() {
    if (draft === null) return;
    if (!draft.trim()) { setDraft(null); setBad(false); onCommit(undefined); return; }
    const n = read(draft);
    if (n === undefined || n < min || n > max) { setBad(true); return; }
    setBad(false); setDraft(null); onCommit(n);
  }
  // Goes away while typing. If it went on leaving the box, the page would move under a click on the next button.
  const message = bad ? error : draft === null ? required : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "font-semibold"}>{label}</label>
      <div className="flex items-center gap-2">
        <input id={id} name={name} className="input" inputMode="decimal" autoComplete="off" placeholder={placeholder} value={text}
          aria-invalid={message ? true : undefined} aria-describedby={`${id}-e ${id}-h`}
          onChange={(e) => { setDraft(e.target.value); setBad(false); }} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); }} />
        {unit && <span className="flex-none font-semibold">{unit}</span>}
      </div>
      <p id={`${id}-e`} role="alert" className="font-semibold text-bad empty:hidden">{message}</p>
      {hint && <p id={`${id}-h`} className="text-muted">{hint}</p>}
    </div>
  );
}

/** Reads thousands separators. "1.500.000,00" is a price with kurus, not a hundred times as much. */
export const readWhole = (s: string) => { const d = s.replace(/\s/g, "").replace(/(\d{3})[.,]\d{1,2}$/, "$1").replace(/[.,]/g, ""); return /^\d{1,12}$/.test(d) ? Number(d) : undefined; };
const readDecimal = (s: string) => { const d = s.trim().replace(",", "."); return /^\d{1,4}(\.\d+)?$/.test(d) ? Math.round(Number(d) * 100) / 100 : undefined; };

type FieldProps = { value: number | undefined; onCommit: (v: number | undefined) => void };

/** Reads "1.250.000" and "1,5 milyon" alike, with the same rules as the free text box. */
export function BudgetField({ value, onCommit, hint, required }: FieldProps & { hint?: ReactNode; required?: string }) {
  const { t, f } = useWords();
  return <NumberField name="budget" label={t("field.budget")} value={value} onCommit={onCommit} show={(v) => f.n(v)} range={LIMITS.budget} unit={t("unit.currency")}
    read={(s) => (/^\s*[-−–]/.test(s) ? undefined : readWhole(s) ?? parseText(s).preferences.budgetTry)} placeholder={t("field.budgetPlaceholder")} error={t("field.budgetError")} hint={hint} required={required} />;
}
export function KmField({ value, onCommit }: FieldProps) {
  const { t, f } = useWords();
  return <NumberField name="km" label={t("field.kmManual")} value={value} onCommit={onCommit} show={(v) => f.n(v)} range={LIMITS.km} unit="km" read={readWhole}
    error={t("field.kmError", { min: f.n(LIMITS.km[0]), max: f.n(LIMITS.km[1]) })} />;
}
export function PriceField({ label, value, onCommit, name }: FieldProps & { label: string; name: string }) {
  const { t, f } = useWords();
  return <NumberField name={name} label={label} value={value} onCommit={onCommit} show={(v) => f.n(v, 2)} range={LIMITS.price} unit={t("unit.currency")} read={readDecimal} error={t("field.priceError")} />;
}
