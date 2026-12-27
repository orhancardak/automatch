/**
 * Contract between the engine, the server, the data scripts and the UI. Owner: motor.
 * Data shapes are Zod schemas, because `data/` is external input. Everything else is a plain type.
 */
import { z } from "zod";

import { BODY_TYPES, PART_GRADES, PART_KINDS, POWERTRAINS, TRANSMISSIONS, USE_TRIGGERS } from "./domain.ts";
import type { BodyType, Criterion, Powertrain, Transmission } from "./domain.ts";
export * from "./domain.ts";

/* ---------- data files ---------- */

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Production limits are often published as a month only. */
export const isoMonthOrDate = z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/);
const httpsUrl = z.url({ protocol: /^https?$/ });
const bilingual = z.object({ tr: z.string().min(1), en: z.string().min(1) }).strict();

export const sourceSchema = z.object({
  url: httpsUrl, title: z.string().min(1), publisher: z.string().min(1), market: z.string().min(2),
  retrievedAt: isoDate, publishedAt: isoDate.nullable().optional(),
}).strict();
export type Source = z.infer<typeof sourceSchema>;

const measure = z.number().finite().nonnegative().nullable();
const percent = z.number().min(0).max(100);

/**
 * `fieldSources` maps a filled field to an index in `sources`. Keys are the field's own path:
 * "priceTry", "consumption.fuelCombined", "co2", "electricRangeKm", "bootLitres", "accel0100", "ncap",
 * "seats", "powerHp", "lengthMm", "engineCode", "transmissionCode", "batteryKwh", "dcChargeKw".
 */
export const carSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/), slug: z.string().regex(/^[a-z0-9-]+$/),
  make: z.string().min(1), model: z.string().min(1), modelYear: z.number().int(), trim: z.string().min(1),
  generationId: z.string().regex(/^[a-z0-9-]+$/).nullable(),
  powertrain: z.enum(POWERTRAINS),
  /** Petrol engine with a 48 V or similar assist. It is filed under "petrol", and the UI says so. */
  mildHybrid: z.boolean(),
  transmission: z.enum(TRANSMISSIONS), bodyType: z.enum(BODY_TYPES), seats: z.number().int().min(2).max(9),
  priceTry: measure,
  /** True when priceTry is a published campaign price; listPriceTry then holds the normal price. */
  priceIsCampaign: z.boolean(), listPriceTry: measure,
  consumption: z.object({
    fuelCombined: measure, fuelCity: measure, fuelHighway: measure, electricCombined: measure, chargeSustaining: measure,
  }).strict(),
  co2: measure, electricRangeKm: measure, bootLitres: measure, accel0100: measure,
  ncap: z.object({ adult: percent, child: percent, vulnerable: percent, assist: percent, stars: z.number().int().min(0).max(5), year: z.number().int() }).strict().nullable(),
  powerHp: measure, lengthMm: measure, engineCode: z.string().nullable(), transmissionCode: z.string().nullable(),
  batteryKwh: measure, dcChargeKw: measure,
  /** Production window of this package, used to match known issues. Null when unknown. */
  productionFrom: isoMonthOrDate.nullable(), productionTo: isoMonthOrDate.nullable(),
  sources: z.array(sourceSchema).min(1),
  fieldSources: z.record(z.string(), z.number().int().nonnegative()),
}).strict();
export type Car = z.infer<typeof carSchema>;

export const SEVERITIES = ["safety", "strands", "costly", "annoying"] as const;
/** "lead" exists only under data/leads and never reaches this schema. */
export const EVIDENCE = ["official", "statistical", "expert"] as const;
export const ISSUE_STATUS = ["open", "fixed_from", "recall_remedy", "unknown"] as const;
export const COMPONENTS = ["engine", "transmission", "electrics", "battery", "chassis", "brakes", "body", "interior", "other"] as const;

/** Empty arrays and nulls mean "not known", not "all". At least one of the first four must be filled. */
const appliesTo = z.object({
  engineCodes: z.array(z.string()), transmissionCodes: z.array(z.string()),
  producedFrom: isoMonthOrDate.nullable(), producedTo: isoMonthOrDate.nullable(), markets: z.array(z.string()),
}).strict().refine((a) => a.engineCodes.length || a.transmissionCodes.length || a.producedFrom || a.producedTo, "appliesTo is empty");
export type AppliesTo = z.infer<typeof appliesTo>;

export const issueSchema = z.object({
  id: z.string(), title: bilingual, summary: bilingual, component: z.enum(COMPONENTS), appliesTo,
  severity: z.enum(SEVERITIES), evidence: z.enum(EVIDENCE), frequency: bilingual.nullable(),
  status: z.enum(ISSUE_STATUS), fixedFrom: isoMonthOrDate.nullable(),
  /** Kinds of use a source names as making this more likely. Empty when no source does. */
  triggers: z.array(z.enum(USE_TRIGGERS)).default([]),
  remedy: bilingual.nullable(), buyerCheck: bilingual, repairCost: bilingual.nullable(),
  sources: z.array(sourceSchema).min(1),
}).strict();
export type Issue = z.infer<typeof issueSchema>;

export const recallSchema = z.object({
  id: z.string(), market: z.string(), authority: z.string(), number: z.string().nullable(), date: isoMonthOrDate,
  title: bilingual, risk: bilingual, remedy: bilingual, appliesTo, sources: z.array(sourceSchema).min(1),
}).strict();
export type Recall = z.infer<typeof recallSchema>;

/** Price of one part or service in Turkey, seen on a page that was opened. */
export const partSchema = z.object({
  kind: z.enum(PART_KINDS), grade: z.enum(PART_GRADES), brand: z.string().nullable(),
  /** TL including VAT, for one piece or one set as `per` says. min = max when one price was found. */
  minTry: z.number().positive(), maxTry: z.number().positive(), per: z.enum(["piece", "set", "service"]),
  /** Packages it fits. Empty powertrains = every version of this generation. */
  powertrains: z.array(z.enum(POWERTRAINS)), engineCodes: z.array(z.string()),
  note: bilingual.nullable(), sources: z.array(sourceSchema).min(1),
}).strict().refine((p) => p.minTry <= p.maxTry, "minTry is above maxTry");
export type Part = z.infer<typeof partSchema>;

export const COVERAGE_ITEMS = ["recalls", "engine", "transmission", "electrics", "battery", "chassis", "body", "reliability", "price", "consumption", "safety", "dimensions", "ownership", "warranty", "popularity"] as const;
export const COVERAGE_STATUS = ["found", "searched_none", "blocked", "not_applicable"] as const;
export const modelFileSchema = z.object({
  generationId: z.string(), make: z.string(), model: z.string(), generation: z.string(),
  producedFrom: isoMonthOrDate.nullable(), producedTo: isoMonthOrDate.nullable(),
  issues: z.array(issueSchema), recalls: z.array(recallSchema), parts: z.array(partSchema).default([]),
  reliability: z.array(z.object({
    source: z.enum(["TUV", "ADAC", "MOT"]), year: z.number().int(), carAge: bilingual, result: bilingual, sample: bilingual.nullable(), sources: z.array(sourceSchema).min(1),
  }).strict()),
  coverage: z.record(z.enum(COVERAGE_ITEMS), z.object({ status: z.enum(COVERAGE_STATUS), checkedAt: isoDate, note: z.string().optional() }).strict()),
}).strict();
export type ModelFile = z.infer<typeof modelFileSchema>;

const sourcedNumber = z.object({ value: z.number().positive(), source: sourceSchema }).strict();
export type SourcedNumber = z.infer<typeof sourcedNumber>;
export const assumptionsSchema = z.object({
  petrolTry: sourcedNumber, dieselTry: sourcedNumber, lpgTry: sourcedNumber,
  homeElectricityTry: sourcedNumber, publicElectricityTry: sourcedNumber,
  /** Real-world consumption divided by WLTP, per powertrain. Null = no sourced factor, 1 is used and the UI says so. */
  realWorldFactor: z.record(z.enum(POWERTRAINS), sourcedNumber.nullable()),
}).strict();
export type AssumptionsFile = z.infer<typeof assumptionsSchema>;

/* ---------- engine input ---------- */

/** Plain numbers the engine calculates with. The scenario page edits a copy of these. */
export interface Assumptions {
  petrolTry: number; dieselTry: number; lpgTry: number; homeElectricityTry: number; publicElectricityTry: number;
  realWorldFactor: Record<Powertrain, number>;
  /** YYYY-MM-DD. Passed in, because the engine never reads the clock. */
  today: string;
}

export interface Preferences {
  budgetTry: number;
  kmPerYear: number;
  /** 0..1 */
  cityShare: number;
  /** Number of people the car must seat. */
  people: number;
  /** Empty array = no preference. */
  powertrains: Powertrain[]; transmissions: Transmission[]; bodyTypes: BodyType[];
  /** Can charge at home or at work. */
  canCharge: boolean;
  /** 0..1, share of charging done at the home price. Null = 0.8 with a charger, 0 without. */
  homeChargeShare: number | null;
  /** 0..1, share of plug-in hybrid distance driven electrically. Null = 0.5 with a charger, 0 without. */
  phevElectricShare: number | null;
  /** 0..5 each */
  weights: Record<Criterion, number>;
}

/* ---------- engine output: codes and values, never sentences ---------- */

export type Elimination =
  | { code: "OVER_BUDGET"; actual: number; limit: number }
  | { code: "PRICE_UNKNOWN" }
  | { code: "NOT_ENOUGH_SEATS"; actual: number; limit: number }
  | { code: "FUEL_NOT_WANTED"; actual: Powertrain; wanted: Powertrain[] }
  | { code: "TRANSMISSION_NOT_WANTED"; actual: Transmission; wanted: Transmission[] }
  | { code: "BODY_NOT_WANTED"; actual: BodyType; wanted: BodyType[] }
  /** actual and limit are shares of the total weight, 0..1 */
  | { code: "NOT_ENOUGH_DATA"; actual: number; limit: number; missing: Criterion[] };
export type EliminationCode = Elimination["code"];

/** Known issues and recalls are linked by engine code, transmission code and production window. */
export type MatchState = "match" | "unknown";
export interface MatchedIssue { issue: Issue; match: MatchState }
export interface MatchedRecall { recall: Recall; match: MatchState }

export type Warning =
  | { code: "DIESEL_SHORT_TRIPS"; kmPerYear: number; cityShare: number }
  | { code: "BEV_NO_CHARGER" } | { code: "PHEV_NO_CHARGER" }
  | { code: "KNOWN_ISSUE"; issueId: string; severity: Issue["severity"]; match: MatchState }
  | { code: "RECALL"; recallId: string; match: MatchState }
  | { code: "OLD_PRICE"; date: string; days: number };

export interface CriterionResult {
  criterion: Criterion;
  /** Raw value the sub-score came from: TL, TL per year, NCAP average, litres, seconds, g/km. Null = no data. */
  raw: number | null;
  /** 0..100, null = no data */
  score: number | null;
  weight: number;
  /** Points added to the total. The contributions add up to the total. 0 when there is no data. */
  contribution: number;
}

export interface RunningCost {
  /** TL per year, fuel and electricity only. Null when it cannot be calculated. */
  yearlyTry: number | null;
  /** L/100 km and kWh/100 km used after the city mix and the real-world factor. */
  fuelPer100: number | null; electricPer100: number | null;
  /** True only when both city and highway values exist, so that cityShare changes the result. */
  usesCityShare: boolean;
  factor: number;
  /** Average charging price used, when electricity is used. */
  electricityTry: number | null;
  phevElectricShare: number | null;
}

export interface RankedCar {
  car: Car; rank: number;
  /** Unrounded 0..100. Round only for display. */
  total: number;
  criteria: Record<Criterion, CriterionResult>;
  /** The two largest contributions, largest first. */
  strongest: Criterion[];
  /** Lowest sub-score among weighted criteria that have data. */
  weakest: Criterion | null;
  missing: Criterion[];
  cost: RunningCost;
  warnings: Warning[];
}
export interface EliminatedCar { car: Car; reasons: Elimination[]; cost: RunningCost }
/** "Remove or loosen this condition and N more cars appear." */
export interface Relaxation {
  code: Exclude<EliminationCode, "PRICE_UNKNOWN">;
  gain: number;
  /** Apply on top of the current preferences. */
  patch: Partial<Preferences>;
}
export interface RankResult {
  ranked: RankedCar[];
  /** Cars with a single reason first. */
  eliminated: EliminatedCar[];
  relaxations: Relaxation[];
}
export interface RankChange {
  id: string; before: number | null; after: number | null;
  /** Positive = moved up. Null when the car entered or left the list. */
  moved: number | null;
  totalBefore: number | null; totalAfter: number | null; yearlyBefore: number | null; yearlyAfter: number | null;
  /** Criterion whose contribution changed most. Null when nothing changed. */
  driver: Criterion | null;
}

/* ---------- free text ---------- */

/** Only what the text said. Missing keys were not mentioned. */
export type ParsedPreferences = Partial<Omit<Preferences, "weights">> & { weights?: Partial<Record<Criterion, number>> };
export interface ParseResult {
  preferences: ParsedPreferences;
  /** Pieces of the input that were not understood, in order. */
  unknown: string[];
  /** The user asked for a trouble-free car: this does not change the score, and the UI must say so. */
  wantsReliability: boolean;
  budgetMissing: boolean;
}
