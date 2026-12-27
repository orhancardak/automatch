import type { Criterion } from "@/lib/engine/types";

const NB = "\u00a0";

/** Numbers, money and dates per language. The currency is TL in both. */
export function formatters(locale: string) {
  const en = locale === "en", tag = en ? "en-GB" : "tr-TR";
  const n = (v: number, digits = 0) => new Intl.NumberFormat(tag, { maximumFractionDigits: digits }).format(v);
  const tl = (s: string) => (en ? `TRY${NB}${s}` : `${s}${NB}TL`);
  const money = (v: number) => tl(n(v));
  const unitPrice = (v: number) => tl(new Intl.NumberFormat(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v));
  const score = (v: number) => new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
  const percent = (v: number) => new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 0 }).format(v);
  /** YYYY-MM-DD or YYYY-MM */
  const date = (iso: string) => {
    const monthOnly = iso.length === 7;
    const d = new Date(monthOnly ? `${iso}-01T00:00:00Z` : `${iso}T00:00:00Z`);
    return new Intl.DateTimeFormat(tag, { timeZone: "UTC", year: "numeric", month: monthOnly ? "long" : "short", ...(monthOnly ? {} : { day: "numeric" }) }).format(d);
  };
  /** "DE" as a country name. Anything that is not a region code stays as written. */
  const region = (code: string) => { try { return new Intl.DisplayNames(tag, { type: "region" }).of(code) ?? code; } catch { return code; } };
  const list = (items: string[]) => items.join(", ");
  /** "a, b ve c" inside a sentence. */
  const and = (items: string[]) => new Intl.ListFormat(tag, { type: "conjunction" }).format(items);
  const signedMoney = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${money(Math.abs(v))}`;
  return { n, money, unitPrice, score, percent, date, list, region, and, signedMoney };
}
export type Format = ReturnType<typeof formatters>;

/** The raw value behind a sub-score, with its unit. */
export function rawText(k: Criterion, raw: number, f: Format, t: (key: "perYearValue" | "outOf100" | "litres" | "seconds" | "gramsPerKm", v: { v: string }) => string) {
  switch (k) {
    case "price": return f.money(raw);
    case "runningCost": return t("perYearValue", { v: f.money(raw) });
    case "safety": return t("outOf100", { v: f.n(raw, 1) });
    case "space": return t("litres", { v: f.n(raw) });
    case "performance": return t("seconds", { v: f.n(raw, 1) });
    case "emissions": return t("gramsPerKm", { v: f.n(raw) });
  }
}
