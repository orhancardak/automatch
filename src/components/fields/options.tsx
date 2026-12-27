"use client";
import { useId, type ReactNode } from "react";
import { MAX_WEIGHT } from "@/lib/engine";
import { BODY_TYPES, CRITERIA, POWERTRAINS } from "@/lib/engine/domain";
import type { BodyType, Criterion, Powertrain, Transmission } from "@/lib/engine/types";
import { CarShape } from "../car-shape";
import { Icon } from "../icons";
import { useWords } from "../words";

export function Opt({ type, name, checked, onChange, children, label }: { type: "radio" | "checkbox"; name: string; checked: boolean; onChange: () => void; children: ReactNode; label?: string }) {
  return (
    <label className="opt">
      <input type={type} name={name} checked={checked} onChange={onChange} aria-label={label} />
      <span>{type === "checkbox" && <Icon name="check" className="tick size-4" />}{children}</span>
    </label>
  );
}

export function Group({ legend, hint, hideLegend, children, className = "flex flex-wrap gap-2" }: { legend: ReactNode; hint?: string; hideLegend?: boolean; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <fieldset aria-describedby={hint ? id : undefined}>
      <legend className={hideLegend ? "sr-only" : "mb-2 font-semibold"}>{legend}</legend>
      <div className={className}>{children}</div>
      {hint && <p id={id} className="mt-2 text-muted">{hint}</p>}
    </fieldset>
  );
}

/** One of a few. Undefined means nothing has been picked yet. */
export function OneOf<T extends string | number>({ legend, hideLegend, options, value, onChange, hint }: { legend: string; hideLegend?: boolean; options: { value: T; label: string }[]; value: T | undefined; onChange: (v: T) => void; hint?: string }) {
  const name = useId();
  return (
    <Group legend={legend} hideLegend={hideLegend} hint={hint}>
      {options.map((o) => <Opt key={o.value} type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)}>{o.label}</Opt>)}
    </Group>
  );
}

type Many<T> = { value: T[] | undefined; onChange: (v: T[]) => void; hideLegend?: boolean };
const toggle = <T extends string>(all: readonly T[], value: T[] | undefined, x: T) => all.filter((k) => (k === x ? !value?.includes(x) : value?.includes(k)));

export function FuelField({ value, onChange, hideLegend }: Many<Powertrain>) {
  const { t } = useWords(), name = useId();
  return (
    <Group legend={t("field.fuel")} hideLegend={hideLegend} hint={t("field.fuelHint")}>
      <Opt type="checkbox" name={name} checked={value?.length === 0} onChange={() => onChange([])}>{t("common.any")}</Opt>
      {POWERTRAINS.map((p) => <Opt key={p} type="checkbox" name={name} checked={!!value?.includes(p)} onChange={() => onChange(toggle(POWERTRAINS, value, p))}>{t(`fuel.${p}`)}</Opt>)}
    </Group>
  );
}
export function BodyField({ value, onChange, hideLegend }: Many<BodyType>) {
  const { t } = useWords(), name = useId();
  return (
    <Group legend={t("field.body")} hideLegend={hideLegend}>
      <Opt type="checkbox" name={name} checked={value?.length === 0} onChange={() => onChange([])}>{t("common.any")}</Opt>
      {BODY_TYPES.map((b) => (
        <Opt key={b} type="checkbox" name={name} checked={!!value?.includes(b)} onChange={() => onChange(toggle(BODY_TYPES, value, b))}>
          <CarShape small body={b} className="w-12 !text-current" />{t(`body.${b}`)}
        </Opt>
      ))}
    </Group>
  );
}
export function GearField({ value, onChange, hideLegend }: Many<Transmission>) {
  const { t } = useWords();
  return <OneOf legend={t("field.gear")} hideLegend={hideLegend} value={value === undefined ? undefined : value.length === 1 ? value[0] : "any"} onChange={(v) => onChange(v === "any" ? [] : [v])}
    options={[{ value: "any", label: t("common.any") }, { value: "automatic", label: t("gear.automatic") }, { value: "manual", label: t("gear.manual") }]} />;
}
export function PeopleField({ value, onChange, hideLegend }: { value: number | undefined; onChange: (v: number) => void; hideLegend?: boolean }) {
  const { t } = useWords();
  return <OneOf legend={t("field.people")} hideLegend={hideLegend} value={value} onChange={onChange} options={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: n, label: String(n) }))} hint={t("field.peopleHint")} />;
}
export function ChargeField({ value, onChange, hideLegend }: { value: boolean | undefined; onChange: (v: boolean) => void; hideLegend?: boolean }) {
  const { t } = useWords();
  return <OneOf legend={t("field.charge")} hideLegend={hideLegend} value={value === undefined ? undefined : value ? "yes" : "no"} onChange={(v) => onChange(v === "yes")}
    options={[{ value: "yes", label: t("common.yes") }, { value: "no", label: t("common.no") }]} hint={t("field.chargeHint")} />;
}

/** Six criteria, 0 to 5. */
export function WeightsField({ value, onChange, hideLegend }: { value: Partial<Record<Criterion, number>>; onChange: (k: Criterion, v: number) => void; hideLegend?: boolean }) {
  const { t, criterion } = useWords(), name = useId();
  return (
    <Group legend={t("field.weights")} hideLegend={hideLegend} hint={t("field.weightsHint")} className="grid gap-4">
      {CRITERIA.map((k) => (
        <div key={k} role="radiogroup" aria-labelledby={`${name}-${k}`} className="grid gap-1.5">
          <span id={`${name}-${k}`} className="font-semibold">{criterion(k)}</span>
          <div className="scale">
            {Array.from({ length: MAX_WEIGHT + 1 }, (_, i) => (
              <Opt key={i} type="radio" name={`${name}-${k}`} checked={value[k] === i} onChange={() => onChange(k, i)} label={i === 0 ? t("field.weight0") : i === MAX_WEIGHT ? t("field.weight5") : String(i)}>{i}</Opt>
            ))}
          </div>
        </div>
      ))}
    </Group>
  );
}
