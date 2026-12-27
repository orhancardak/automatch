/**
 * Catalogue audit behind `npm run data:check`. `audit` is pure so it can be unit-tested.
 * Exit code 1 when there is at least one error. Warnings never fail the run.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { assumptionsSchema, carSchema, COVERAGE_ITEMS, modelFileSchema } from "../../src/lib/engine/types.ts";
import type { AssumptionsFile, Car, ModelFile, Source } from "../../src/lib/engine/types.ts";

export const PRICE_MAX_AGE_DAYS = 45;
export const RECALL_SCAN_MAX_AGE_DAYS = 90;
export const NCAP_MAX_AGE_YEARS = 6;

/** Plausible values. A value outside is almost always a misread table, not a remarkable car. */
export const RANGES: Record<string, readonly [number, number]> = {
  priceTry: [700_000, 60_000_000], listPriceTry: [700_000, 60_000_000],
  "consumption.fuelCombined": [0.2, 20], "consumption.fuelCity": [2, 30], "consumption.fuelHighway": [2, 20],
  "consumption.electricCombined": [9, 35], "consumption.chargeSustaining": [3, 15],
  co2: [0, 400], electricRangeKm: [20, 1000], bootLitres: [80, 2500], accel0100: [2, 25], seats: [2, 9],
  powerHp: [40, 1100], lengthMm: [2400, 5700], batteryKwh: [0.5, 150], dcChargeKw: [7, 500],
};
export const ASSUMPTION_RANGES: Record<string, readonly [number, number]> = {
  petrolTry: [20, 200], dieselTry: [20, 200], lpgTry: [10, 120], homeElectricityTry: [1, 15], publicElectricityTry: [4, 50],
  realWorldFactor: [0.8, 6],
};
/** Grams of CO2 per litre burned, divided by 100: links L/100 km to g/km. */
const CO2_PER_LITRE = { petrol: 23.2, hybrid: 23.2, diesel: 26.3, lpg: 16.3 } as const;

export interface AuditInput { cars: unknown; models: { file: string; data: unknown }[]; leads: { file: string; data: unknown }[]; assumptions: unknown; today: string }
export interface AuditResult { errors: string[]; warnings: string[] }

const dayMs = 86_400_000;
export const daysBetween = (from: string, to: string): number => Math.floor((Date.parse(to) - Date.parse(from)) / dayMs);

/** Filled measures of a record as "path -> value". */
export function filledFields(car: Car): Map<string, unknown> {
  const out = new Map<string, unknown>();
  const direct = ["priceTry", "listPriceTry", "co2", "electricRangeKm", "bootLitres", "accel0100", "ncap", "seats", "powerHp", "lengthMm", "engineCode", "transmissionCode", "batteryKwh", "dcChargeKw"] as const;
  for (const key of direct) if (car[key] !== null) out.set(key, car[key]);
  for (const [key, value] of Object.entries(car.consumption)) if (value !== null) out.set(`consumption.${key}`, value);
  return out;
}

function schemaErrors(where: string, error: z.ZodError): string[] {
  return error.issues.map((i) => `${where}: ${i.path.join(".") || "(kayıt)"}: ${i.message}`);
}

/** Every string value stored under one of `keys`, at any depth. */
function collect(node: unknown, keys: readonly string[], out: string[] = []): string[] {
  if (Array.isArray(node)) for (const child of node) collect(child, keys, out);
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (keys.includes(key) && typeof value === "string") out.push(value);
      else collect(value, keys, out);
    }
  }
  return out;
}

function checkSource(where: string, s: Source, today: string, r: AuditResult): void {
  for (const key of ["retrievedAt", "publishedAt"] as const) {
    const date = s[key];
    if (!date) continue;
    if (Number.isNaN(Date.parse(date))) r.errors.push(`${where}: geçersiz tarih ${key}=${date}`);
    else if (date > today) r.errors.push(`${where}: gelecekteki kaynak tarihi ${key}=${date} (${s.url})`);
  }
}

function checkCar(car: Car, today: string, r: AuditResult): void {
  const at = `cars/${car.id}`;
  if (car.slug !== car.id) r.errors.push(`${at}: slug id ile aynı değil`);
  car.sources.forEach((s) => checkSource(at, s, today, r));

  const filled = filledFields(car);
  for (const [field, value] of filled) {
    const index = car.fieldSources[field];
    if (index === undefined) {
      // The schema requires a seat count, and many makers do not print it. It has to stay visible, not block.
      if (field === "seats") r.warnings.push(`${at}: seats için kaynak yok`);
      else r.errors.push(`${at}: ${field} kaynaksız`);
    } else if (!car.sources[index]) r.errors.push(`${at}: ${field} olmayan kaynağı gösteriyor (${index})`);
    const range = RANGES[field];
    if (range && typeof value === "number" && (value < range[0] || value > range[1])) r.errors.push(`${at}: ${field}=${value} makul aralık dışında (${range.join("-")})`);
  }
  for (const field of Object.keys(car.fieldSources)) if (!filled.has(field)) r.errors.push(`${at}: fieldSources.${field} boş ya da tanınmayan alana ait`);
  const used = new Set(Object.values(car.fieldSources));
  car.sources.forEach((s, i) => { if (!used.has(i)) r.warnings.push(`${at}: kullanılmayan kaynak ${s.url}`); });

  const { fuelCombined, fuelCity, fuelHighway, electricCombined, chargeSustaining } = car.consumption;
  if (car.powertrain === "bev") {
    if (fuelCombined !== null || fuelCity !== null || fuelHighway !== null || chargeSustaining !== null) r.errors.push(`${at}: elektrikli araçta yakıt tüketimi var`);
    if (car.co2 !== null && car.co2 !== 0) r.errors.push(`${at}: elektrikli araçta co2=${car.co2}`);
  } else {
    if (car.co2 === 0) r.errors.push(`${at}: içten yanmalı araçta co2=0`);
    if (car.powertrain !== "phev") {
      if (electricCombined !== null || car.electricRangeKm !== null) r.errors.push(`${at}: ${car.powertrain} araçta elektrik tüketimi ya da menzili var`);
      if (chargeSustaining !== null) r.errors.push(`${at}: chargeSustaining yalnızca plug-in içindir`);
      if (fuelCombined !== null && car.co2 !== null) {
        const ratio = car.co2 / (fuelCombined * CO2_PER_LITRE[car.powertrain]);
        if (ratio < 0.88 || ratio > 1.12) r.warnings.push(`${at}: tüketim ile CO2 uyuşmuyor (${fuelCombined} L, ${car.co2} g/km)`);
      }
    }
  }
  if (car.mildHybrid && car.powertrain !== "petrol" && car.powertrain !== "diesel") r.errors.push(`${at}: mildHybrid yalnızca petrol ya da diesel içindir`);
  if (car.priceIsCampaign) {
    if (car.priceTry === null || car.listPriceTry === null || car.listPriceTry <= car.priceTry) r.errors.push(`${at}: kampanya fiyatı liste fiyatından düşük olmalı`);
  } else if (car.listPriceTry !== null) r.errors.push(`${at}: listPriceTry yalnızca kampanyada doldurulur`);
  if (car.productionFrom && car.productionTo && car.productionFrom > car.productionTo) r.errors.push(`${at}: üretim aralığı ters`);

  const price = car.sources[car.fieldSources.priceTry ?? -1];
  if (price && daysBetween(price.retrievedAt, today) > PRICE_MAX_AGE_DAYS) r.warnings.push(`${at}: fiyat ${PRICE_MAX_AGE_DAYS} günden eski (${price.retrievedAt})`);
  if (car.ncap) {
    const year = Number(today.slice(0, 4));
    if (car.ncap.year > year || car.ncap.year < 1997) r.errors.push(`${at}: ncap yılı ${car.ncap.year}`);
    else if (year - car.ncap.year > NCAP_MAX_AGE_YEARS) r.warnings.push(`${at}: güvenlik testi ${NCAP_MAX_AGE_YEARS} yıldan eski (${car.ncap.year})`);
  }
}

function checkModel(file: string, m: ModelFile, today: string, r: AuditResult): void {
  const at = `models/${file}`;
  if (`${m.generationId}.json` !== file) r.errors.push(`${at}: dosya adı generationId ile aynı değil (${m.generationId})`);
  const ids = new Set<string>();
  for (const record of [...m.issues, ...m.recalls]) {
    if (ids.has(record.id)) r.errors.push(`${at}: tekrarlanan id ${record.id}`);
    ids.add(record.id);
    record.sources.forEach((s) => checkSource(`${at}/${record.id}`, s, today, r));
  }
  m.reliability.forEach((x) => x.sources.forEach((s) => checkSource(`${at}/reliability`, s, today, r)));
  for (const recall of m.recalls) if (recall.date > today) r.errors.push(`${at}/${recall.id}: gelecekteki çağrı tarihi ${recall.date}`);
  for (const issue of m.issues) {
    if (issue.evidence === "expert") {
      const publishers = new Set(issue.sources.map((s) => s.publisher.trim().toLowerCase()));
      const hosts = new Set(issue.sources.map((s) => new URL(s.url).hostname.replace(/^www\./, "")));
      if (publishers.size < 2 || hosts.size < 2) r.errors.push(`${at}/${issue.id}: expert kaydının bağımsız iki kaynağı yok`);
    }
    if (issue.status === "fixed_from" && !issue.fixedFrom) r.errors.push(`${at}/${issue.id}: fixed_from tarihi yok`);
  }
  for (const item of COVERAGE_ITEMS) {
    const entry = m.coverage[item];
    if (!entry) r.errors.push(`${at}: eksik coverage maddesi ${item}`);
    else if (entry.checkedAt > today) r.errors.push(`${at}: coverage.${item} tarihi gelecekte (${entry.checkedAt})`);
  }
  const scan = m.coverage.recalls;
  if (scan && daysBetween(scan.checkedAt, today) > RECALL_SCAN_MAX_AGE_DAYS) r.warnings.push(`${at}: geri çağırma taraması ${RECALL_SCAN_MAX_AGE_DAYS} günden eski (${scan.checkedAt})`);
}

function checkAssumptions(a: AssumptionsFile, today: string, r: AuditResult): void {
  const { realWorldFactor, ...prices } = a;
  const entries = [
    ...Object.entries(prices).map(([key, v]) => ({ key, range: ASSUMPTION_RANGES[key], v, isPrice: true })),
    ...Object.entries(realWorldFactor).map(([key, v]) => ({ key: `realWorldFactor.${key}`, range: ASSUMPTION_RANGES.realWorldFactor, v, isPrice: false })),
  ];
  for (const { key, range, v, isPrice } of entries) {
    if (!v) continue;
    const at = `assumptions/${key}`;
    checkSource(at, v.source, today, r);
    if (range && (v.value < range[0] || v.value > range[1])) r.errors.push(`${at}=${v.value} makul aralık dışında (${range.join("-")})`);
    if (isPrice && daysBetween(v.source.retrievedAt, today) > PRICE_MAX_AGE_DAYS) r.warnings.push(`${at}: fiyat ${PRICE_MAX_AGE_DAYS} günden eski (${v.source.retrievedAt})`);
  }
}

export function audit(input: AuditInput): AuditResult {
  const r: AuditResult = { errors: [], warnings: [] };
  const { today } = input;

  if (!Array.isArray(input.cars)) r.errors.push("cars.json bir liste değil");
  const seen = new Set<string>();
  const generations = new Map<string, string>();
  for (const [i, raw] of (Array.isArray(input.cars) ? input.cars : []).entries()) {
    const parsed = carSchema.safeParse(raw);
    const id = (raw as { id?: unknown } | null)?.id;
    if (typeof id === "string") {
      if (seen.has(id)) r.errors.push(`cars/${id}: tekrarlanan id`);
      seen.add(id);
    }
    if (!parsed.success) { r.errors.push(...schemaErrors(`cars/${typeof id === "string" ? id : i}`, parsed.error)); continue; }
    checkCar(parsed.data, today, r);
    if (parsed.data.generationId) generations.set(parsed.data.generationId, parsed.data.id);
  }

  const generationFiles = new Set<string>();
  for (const { file, data } of input.models) {
    const parsed = modelFileSchema.safeParse(data);
    if (!parsed.success) { r.errors.push(...schemaErrors(`models/${file}`, parsed.error)); continue; }
    if (generationFiles.has(parsed.data.generationId)) r.errors.push(`models/${file}: tekrarlanan generationId ${parsed.data.generationId}`);
    generationFiles.add(parsed.data.generationId);
    checkModel(file, parsed.data, today, r);
    if (!generations.has(parsed.data.generationId)) r.warnings.push(`models/${file}: bu nesle bağlı araç yok`);
  }

  // Leads stay private: neither the level nor a lead's own id may appear in the published files.
  if (collect([input.cars, input.models], ["evidence"]).includes("lead")) r.errors.push("cars.json ya da models içinde lead düzeyi var");
  const published = new Set(collect(input.models, ["id"]));
  for (const { file, data } of input.leads) for (const id of collect(data, ["id"])) if (published.has(id)) r.errors.push(`leads/${file}: ${id} yayımlanan kayıtlarda da var`);

  const assumptions = assumptionsSchema.safeParse(input.assumptions);
  if (assumptions.success) checkAssumptions(assumptions.data, today, r);
  else r.errors.push(...schemaErrors("assumptions.json", assumptions.error));
  return r;
}

export function load(root: string, today: string): AuditInput {
  const read = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
  const folder = (name: string) => {
    const dir = path.join(root, name);
    return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((file) => ({ file, data: read(path.join(dir, file)) })) : [];
  };
  const assumptions = path.join(root, "assumptions.json");
  return { cars: read(path.join(root, "cars.json")), models: folder("models"), leads: folder("leads"), assumptions: existsSync(assumptions) ? read(assumptions) : null, today };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Turkish calendar day, so that a source read in the evening here is not "in the future".
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul" }).format(new Date());
  const input = load(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data"), today);
  const { errors, warnings } = audit(input);
  warnings.forEach((w) => console.warn(`uyarı  ${w}`));
  errors.forEach((e) => console.error(`HATA   ${e}`));
  const count = Array.isArray(input.cars) ? input.cars.length : 0;
  console.log(`${count} araç, ${input.models.length} nesil: ${errors.length} hata, ${warnings.length} uyarı`);
  if (errors.length) process.exitCode = 1;
}
