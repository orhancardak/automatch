"use client";
import { DEFAULT_PREFERENCES } from "@/lib/engine";
import { useWords } from "../words";
import { KmField } from "./number-field";
import { OneOf } from "./options";
import { RangeField } from "./range-field";

const KM_PRESETS = [5_000, 10_000, 15_000, 25_000, 40_000];
type Props = { value: number | undefined; onChange: (v: number | undefined) => void; hideLegend?: boolean };

export function KmChoice({ value, onChange, hideLegend }: Props) {
  const { t, f } = useWords();
  return (
    <div className="grid gap-5">
      <OneOf legend={t("field.km")} hideLegend={hideLegend} value={value} onChange={onChange} options={KM_PRESETS.map((n) => ({ value: n, label: t("unit.km", { v: f.n(n) }) }))} />
      <div className="max-w-60"><KmField value={value} onCommit={onChange} /></div>
    </div>
  );
}
export function CityChoice({ value, onChange, hideLegend }: Props) {
  const { t } = useWords();
  return (
    <div className="grid gap-5">
      <OneOf legend={t("field.city")} hideLegend={hideLegend} value={value} onChange={onChange} options={[{ value: 0.8, label: t("field.cityMostly") }, { value: 0.5, label: t("field.cityHalf") }, { value: 0.2, label: t("field.highwayMostly") }]} />
      <div className="max-w-md"><CitySlider value={value ?? DEFAULT_PREFERENCES.cityShare} onChange={onChange} /></div>
    </div>
  );
}
export function CitySlider({ value, onChange, hint }: { value: number; onChange: (v: number) => void; hint?: string }) {
  const { t, f } = useWords();
  return <RangeField label={t("field.cityShare")} value={Math.round(value * 100)} min={0} max={100} step={5} hint={hint} show={(v) => f.percent(v / 100)} onCommit={(v) => onChange(v / 100)} />;
}
/** Slider steps are fixed; a typed value in between still shows as it is. */
export function KmSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { t, f } = useWords();
  return <RangeField label={t("field.kmShort")} value={value} min={1_000} max={Math.max(60_000, value)} step={1_000} show={(v) => t("unit.km", { v: f.n(v) })} onCommit={onChange} />;
}
