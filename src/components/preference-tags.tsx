"use client";
import { useId, useState } from "react";
import type { ParsedPreferences } from "@/lib/engine/types";
import { CityChoice, KmChoice } from "./fields/driving";
import { BudgetField } from "./fields/number-field";
import { BodyField, ChargeField, FuelField, GearField, PeopleField, WeightsField } from "./fields/options";
import { Icon } from "./icons";
import { withoutBudget, withPref, type Choice } from "./state/choice";
import { useWords, visibleTags, type TagKey } from "./words";

export function PreferenceEditor({ field, choice, onChange, hideLegend }: { field: TagKey; choice: Choice; onChange: (c: Choice) => void; hideLegend?: boolean }) {
  const p = choice.prefs, set = (patch: ParsedPreferences) => onChange(withPref(choice, patch));
  switch (field) {
    case "budgetTry": return <div className="max-w-sm"><BudgetField value={p.budgetTry} onCommit={(v) => { if (v !== undefined) set({ budgetTry: v }); }} /></div>;
    case "kmPerYear": return <KmChoice hideLegend={hideLegend} value={p.kmPerYear} onChange={(v) => set({ kmPerYear: v })} />;
    case "cityShare": return <CityChoice hideLegend={hideLegend} value={p.cityShare} onChange={(v) => set({ cityShare: v })} />;
    case "people": return <PeopleField hideLegend={hideLegend} value={p.people} onChange={(v) => set({ people: v })} />;
    case "powertrains": return <FuelField hideLegend={hideLegend} value={p.powertrains} onChange={(v) => set({ powertrains: v })} />;
    case "transmissions": return <GearField hideLegend={hideLegend} value={p.transmissions} onChange={(v) => set({ transmissions: v })} />;
    case "bodyTypes": return <BodyField hideLegend={hideLegend} value={p.bodyTypes} onChange={(v) => set({ bodyTypes: v })} />;
    case "canCharge": return <ChargeField hideLegend={hideLegend} value={p.canCharge} onChange={(v) => set({ canCharge: v, homeChargeShare: undefined, phevElectricShare: undefined })} />;
    case "weights": return <WeightsField hideLegend={hideLegend} value={withoutBudget(choice).weights} onChange={(k, v) => set({ weights: { ...p.weights, [k]: v } })} />;
  }
}

/** Every preference as a button that opens its own editor. Values nobody gave are marked as defaults. */
export function PreferenceTags({ choice, onChange }: { choice: Choice; onChange: (c: Choice) => void }) {
  const { t, preference } = useWords();
  const [open, setOpen] = useState<TagKey | null>(null);
  const [all, setAll] = useState(false);
  const panel = useId();
  const values = { ...withoutBudget(choice), budgetTry: choice.prefs.budgetTry };
  const custom = Object.keys(choice.prices).length > 0;
  // On a phone the untouched defaults wait behind one button, so the cars start higher up.
  const untouched = visibleTags(choice).filter((k) => k !== "budgetTry" && choice.prefs[k] === undefined).length;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <ul className="flex flex-wrap gap-2">
        {visibleTags(choice).map((k) => {
          const given = choice.prefs[k] !== undefined, missing = k === "budgetTry" && !given;
          return (
            <li key={k} className={`max-w-full ${given || missing || all ? "" : "max-sm:hidden"}`}>
              <button type="button" aria-expanded={open === k} aria-controls={open === k ? panel : undefined} onClick={() => setOpen(open === k ? null : k)}
                className={`flex min-h-11 items-center gap-2 rounded-field border-2 px-2.5 py-1.5 text-left leading-tight hover:bg-soft sm:px-3 ${missing ? "border-bad" : given ? "border-accent" : "border-dashed border-edge"} ${open === k ? "bg-soft" : ""}`}>
                <span><span className="text-muted">{t(`tag.name.${k}`)}: </span><span className="font-semibold">{preference(k, values)}</span>{!given && !missing && <span className="text-muted"> ({t("tag.default")})</span>}</span>
                <Icon name="pen" className="hidden size-4 sm:block" />
              </button>
            </li>
          );
        })}
        {untouched > 0 && !all && <li className="sm:hidden"><button type="button" className="btn !min-h-11 !border-dashed !px-2.5 font-semibold" onClick={() => setAll(true)}>{t("tag.showDefaults", { n: untouched })}</button></li>}
        {custom && (
          <li>
            <button type="button" onClick={() => onChange({ ...choice, prices: {} })} className="flex min-h-11 items-center gap-2 rounded-field border-2 border-accent px-3 py-1.5 text-left leading-tight hover:bg-soft">
              <span><span className="text-muted">{t("tag.name.prices")}: </span><span className="font-semibold">{t("tag.pricesOwn")}</span><span className="sr-only">. {t("tag.pricesReset")}</span></span>
              <Icon name="close" className="size-4" />
            </button>
          </li>
        )}
      </ul>
      {open && (
        <div id={panel} className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-4 rounded-panel bg-soft p-3 sm:p-5 [&>*]:w-full">
          <PreferenceEditor key={open} field={open} choice={choice} onChange={onChange} />
          <button type="button" className="btn !w-auto" onClick={() => setOpen(null)}>{t("common.done")}</button>
        </div>
      )}
    </div>
  );
}
