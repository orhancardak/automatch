/**
 * The only place that reads and writes the address bar. A URL is user input: anything malformed is dropped,
 * numbers are clamped. A missing parameter means "not answered", so the default is used and shown as a default.
 * What the visitor typed as free text never gets here.
 */
import { DEFAULT_PREFERENCES, DEFAULT_WEIGHTS, MAX_WEIGHT } from "@/lib/engine";
import { BODY_TYPES, CRITERIA, POWERTRAINS, TRANSMISSIONS } from "@/lib/engine/domain";
import type { Assumptions, BodyType, Criterion, ParsedPreferences, Powertrain, Preferences, Transmission } from "@/lib/engine/types";

export const PRICE_KEYS = ["petrolTry", "dieselTry", "lpgTry", "homeElectricityTry", "publicElectricityTry"] as const;
export type PriceKey = (typeof PRICE_KEYS)[number];

/** What the visitor said. Everything else falls back to the defaults. */
export interface Choice {
  prefs: ParsedPreferences;
  /** Energy prices the visitor typed on the scenario page. */
  prices: Partial<Record<PriceKey, number>>;
  /** Asked for a trouble-free car: warnings come first, the score stays the same. */
  reliability: boolean;
}
export const EMPTY_CHOICE: Choice = { prefs: {}, prices: {}, reliability: false };

export const LIMITS = {
  budget: [100_000, 100_000_000], km: [1_000, 200_000], people: [1, 9], price: [0.1, 1_000],
} as const;
export const MAX_COMPARE = 3;
export const SCENARIO_PREFIX = "s_";

type Reader = Pick<URLSearchParams, "get">;
export type Query = Record<string, string>;
export type Changes = Record<string, string | null>;

const clamp = (n: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, n));
const whole = (raw: string | null, range: readonly [number, number]) => (raw && /^\d{1,12}$/.test(raw) ? clamp(Number(raw), range) : undefined);
const share = (raw: string | null) => { const n = whole(raw, [0, 100]); return n === undefined ? undefined : n / 100; };
const ANY = "any";
function list<T extends string>(raw: string | null, all: readonly T[]): T[] | undefined {
  if (raw === ANY) return [];
  const asked = new Set(raw?.split(".") ?? []);
  const known = all.filter((x) => asked.has(x));
  return known.length ? known : undefined;
}
const PRICE_PARAM: Record<PriceKey, string> = { petrolTry: "petrol", dieselTry: "diesel", lpgTry: "lpg", homeElectricityTry: "elhome", publicElectricityTry: "elpublic" };

export function readChoice(params: Reader, prefix = ""): Choice {
  const get = (k: string) => params.get(prefix + k);
  const prefs: ParsedPreferences = {};
  const set = <K extends keyof ParsedPreferences>(k: K, v: ParsedPreferences[K] | undefined) => { if (v !== undefined) prefs[k] = v; };
  // "budget" is accepted for links written by hand. The site itself always writes "b".
  set("budgetTry", whole(get("b") ?? get("budget"), LIMITS.budget));
  set("kmPerYear", whole(get("km"), LIMITS.km));
  set("cityShare", share(get("city")));
  set("people", whole(get("people"), LIMITS.people));
  set("powertrains", list<Powertrain>(get("fuel"), POWERTRAINS));
  set("transmissions", list<Transmission>(get("gear"), TRANSMISSIONS));
  set("bodyTypes", list<BodyType>(get("body"), BODY_TYPES));
  const charge = get("charge");
  if (charge === "1" || charge === "0") prefs.canCharge = charge === "1";
  set("homeChargeShare", share(get("home")));
  set("phevElectricShare", share(get("ev")));
  const w = get("w");
  if (w && /^[0-5-]{6}$/.test(w)) {
    const weights = Object.fromEntries(CRITERIA.flatMap((k, i) => (w[i] === "-" ? [] : [[k, Number(w[i])]]))) as Partial<Record<Criterion, number>>;
    if (Object.keys(weights).length) prefs.weights = weights;
  }
  const prices: Choice["prices"] = {};
  for (const k of PRICE_KEYS) {
    const raw = get(PRICE_PARAM[k]);
    if (raw && /^\d{1,4}(\.\d{1,2})?$/.test(raw)) prices[k] = clamp(Number(raw), LIMITS.price);
  }
  return { prefs, prices, reliability: get("rel") === "1" };
}

/** Every key is present. Null means "remove it from the address". */
export function writeChoice({ prefs: p, prices, reliability }: Choice, prefix = ""): Changes {
  const pct = (v: number | null | undefined) => (v === null || v === undefined ? null : String(Math.round(clamp(v, [0, 1]) * 100)));
  const num = (v: number | undefined, range: readonly [number, number]) => (v === undefined ? null : String(clamp(Math.round(v), range)));
  const many = (v: readonly string[] | undefined) => (v === undefined ? null : v.length ? v.join(".") : ANY);
  const weights = CRITERIA.map((k) => { const v = p.weights?.[k]; return v === undefined ? "-" : String(clamp(Math.round(v), [0, MAX_WEIGHT])); }).join("");
  const out: Changes = {
    b: num(p.budgetTry, LIMITS.budget), budget: null, km: num(p.kmPerYear, LIMITS.km), city: pct(p.cityShare), people: num(p.people, LIMITS.people),
    fuel: many(p.powertrains), gear: many(p.transmissions), body: many(p.bodyTypes),
    charge: p.canCharge === undefined ? null : p.canCharge ? "1" : "0", home: pct(p.homeChargeShare), ev: pct(p.phevElectricShare),
    w: weights === "------" ? null : weights, rel: reliability ? "1" : null,
  };
  for (const k of PRICE_KEYS) out[PRICE_PARAM[k]] = prices[k] === undefined ? null : String(Math.round(clamp(prices[k], LIMITS.price) * 100) / 100);
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [prefix + k, v]));
}

export const compact = (changes: Changes): Query => Object.fromEntries(Object.entries(changes).filter((e): e is [string, string] => e[1] !== null));
/** Passes any outside value through the same limits as the address bar. */
export const cleanChoice = (c: Choice): Choice => readChoice(new URLSearchParams(compact(writeChoice(c))));
export const sameChoice = (a: Choice, b: Choice) => JSON.stringify(writeChoice(a)) === JSON.stringify(writeChoice(b));

export const mergeChoice = (base: Choice, over: Choice): Choice => ({
  prefs: { ...base.prefs, ...over.prefs, ...(base.prefs.weights || over.prefs.weights ? { weights: { ...base.prefs.weights, ...over.prefs.weights } } : {}) },
  prices: { ...base.prices, ...over.prices },
  reliability: base.reliability || over.reliability,
});

/** Undefined in the patch means "forget the answer". */
export function withPref(c: Choice, patch: ParsedPreferences): Choice {
  const prefs = { ...c.prefs, ...patch };
  for (const k of Object.keys(prefs) as (keyof ParsedPreferences)[]) if (prefs[k] === undefined) delete prefs[k];
  return { ...c, prefs };
}

/** Null when the budget is missing: it is always asked, never guessed. */
export function toPreferences({ prefs }: Choice): Preferences | null {
  const { weights, budgetTry, ...rest } = prefs;
  return budgetTry === undefined ? null : { ...DEFAULT_PREFERENCES, ...rest, budgetTry, weights: { ...DEFAULT_WEIGHTS, ...weights } };
}
/** For values that do not depend on the budget, such as the yearly fuel cost. */
export const withoutBudget = (c: Choice): Omit<Preferences, "budgetTry"> => toPreferences({ ...c, prefs: { ...c.prefs, budgetTry: c.prefs.budgetTry ?? 1 } })!;
export const withPrices = (a: Assumptions, prices: Choice["prices"]): Assumptions => ({ ...a, ...prices });

/** Charging matters only while an electric or plug-in car can still be recommended. */
export const chargingMatters = (p: ParsedPreferences) => !p.powertrains?.length || p.powertrains.includes("bev") || p.powertrains.includes("phev");

/* ---------- compared cars ---------- */
export const readCompare = (params: Reader): string[] => [...new Set((params.get("cars") ?? "").split(".").filter((s) => /^[a-z0-9-]+$/.test(s)))].slice(0, MAX_COMPARE);
export const writeCompare = (slugs: string[]): Changes => ({ cars: slugs.length ? slugs.slice(0, MAX_COMPARE).join(".") : null });

/** What every link between pages takes along: preferences and compared cars, cleaned. */
export const carryFrom = (params: Reader): Query => compact({ ...writeChoice(readChoice(params)), ...writeCompare(readCompare(params)) });

/* ---------- catalogue filters ---------- */
export const SORTS = ["priceAsc", "priceDesc", "consumption", "boot", "safety"] as const;
export type Sort = (typeof SORTS)[number];
export interface Filters { q: string; min?: number; max?: number; fuels: Powertrain[]; bodies: BodyType[]; gears: Transmission[]; seats?: number; make: string; sort: Sort;
  /** Most litres per 100 km, smallest boot in litres. */
  litres?: number; boot?: number }
export const NO_FILTERS: Filters = { q: "", fuels: [], bodies: [], gears: [], make: "", sort: "priceAsc" };
const PRICE_RANGE = [0, 100_000_000] as const;

const decimal = (raw: string | null) => (raw && /^\d{1,2}(\.\d)?$/.test(raw) ? Number(raw) : undefined);

export function readFilters(params: Reader): Filters {
  const sort = params.get("sort");
  return {
    q: (params.get("q") ?? "").slice(0, 60), min: whole(params.get("min"), PRICE_RANGE), max: whole(params.get("max"), PRICE_RANGE),
    fuels: list<Powertrain>(params.get("cfuel"), POWERTRAINS) ?? [], bodies: list<BodyType>(params.get("cbody"), BODY_TYPES) ?? [],
    gears: list<Transmission>(params.get("cgear"), TRANSMISSIONS) ?? [], seats: whole(params.get("seats"), LIMITS.people),
    litres: decimal(params.get("lmax")), boot: whole(params.get("boot"), [0, 5_000]),
    make: (params.get("make") ?? "").slice(0, 40), sort: SORTS.find((s) => s === sort) ?? "priceAsc",
  };
}
export const writeFilters = (f: Filters): Changes => ({
  q: f.q.slice(0, 60) || null, min: f.min?.toString() ?? null, max: f.max?.toString() ?? null,
  cfuel: f.fuels.join(".") || null, cbody: f.bodies.join(".") || null, cgear: f.gears.join(".") || null,
  seats: f.seats?.toString() ?? null, lmax: f.litres?.toString() ?? null, boot: f.boot?.toString() ?? null, make: f.make || null, sort: f.sort === "priceAsc" ? null : f.sort,
});
