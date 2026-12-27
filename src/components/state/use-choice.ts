"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { rank, toAssumptions } from "@/lib/engine";
import type { AssumptionsFile, Car, ModelFile, ParsedPreferences } from "@/lib/engine/types";
import { carryFrom, readChoice, readCompare, toPreferences, withPref, withPrices, writeChoice, type Changes, type Choice } from "./choice";

export interface Catalog { cars: Car[]; models: ModelFile[]; assumptions: AssumptionsFile }

/**
 * Next follows pushState inside a transition, so useSearchParams arrives a moment late and a clicked checkbox
 * would jump back until then. While that lasts, `ahead` holds the newest query and `seen` the ones it replaced.
 */
let ahead: { now: string; seen: Set<string> } | null = null;
const listeners = new Set<() => void>();
const settle = () => { ahead = null; listeners.forEach((l) => l()); };
function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("popstate", settle);
  listeners.add(listener);
  return () => { listeners.delete(listener); if (!listeners.size) { window.removeEventListener("popstate", settle); ahead = null; } };
}
export function useLiveParams(): URLSearchParams {
  const params = useSearchParams().toString();
  const pending = useSyncExternalStore(subscribe, () => ahead, () => null);
  const query = pending?.seen.has(params) ? pending.now : params;
  useEffect(() => { if (ahead && ahead.now === params) settle(); }, [params]);
  return useMemo(() => new URLSearchParams(query), [query]);
}

/** Works on the live address, so two quick changes never overwrite each other. */
export function updateUrl(changes: Changes, mode: "push" | "replace" = "push") {
  const next = new URLSearchParams(window.location.search), old = next.toString();
  for (const [k, v] of Object.entries(changes)) if (v === null) next.delete(k); else next.set(k, v);
  const query = next.toString();
  if (query === old) return;
  const seen = new Set(ahead?.seen).add(old);
  seen.delete(query);
  ahead = { now: query, seen };
  const url = window.location.pathname + (query ? `?${query}` : "");
  if (mode === "push") window.history.pushState(null, "", url); else window.history.replaceState(null, "", url);
  listeners.forEach((l) => l());
}

/** Changes a few answers on top of whatever the address holds right now. */
export const patchUrl = (patch: ParsedPreferences, mode: "push" | "replace" = "push", prefix = "") =>
  updateUrl(writeChoice(withPref(readChoice(new URLSearchParams(window.location.search), prefix), patch), prefix), mode);

export function useChoice(prefix = "") {
  const params = useLiveParams();
  const choice = useMemo(() => readChoice(params, prefix), [params, prefix]);
  const compare = useMemo(() => readCompare(params), [params]);
  const carry = useMemo(() => carryFrom(params), [params]);
  return { params, choice, compare, carry };
}

const never = () => () => {};
function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** The visitor's date. Empty on the server, where the engine then skips the price age check. */
export const useToday = () => useSyncExternalStore(never, localDate, () => "");

export function useAssumptions(file: AssumptionsFile, prices: Choice["prices"]) {
  const today = useToday();
  return useMemo(() => withPrices(toAssumptions(file, today), prices), [file, today, prices]);
}

/** Null while the budget is missing. Results, comparison and scenario all get their numbers here. */
export function useRanking({ cars, models, assumptions }: Catalog, choice: Choice) {
  const a = useAssumptions(assumptions, choice.prices);
  return useMemo(() => {
    const preferences = toPreferences(choice);
    return preferences && { preferences, assumptions: a, ...rank(cars, preferences, a, models) };
  }, [cars, models, a, choice]);
}
