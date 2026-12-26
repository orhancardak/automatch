import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { assumptionsSchema, carSchema, modelFileSchema } from "@/lib/engine/types";

/** The only reader of `data/`. An invalid record stops the build. `data/leads` is never read. */
const root = path.join(process.cwd(), "data");
const read = (...file: string[]): unknown => JSON.parse(readFileSync(path.join(root, ...file), "utf8"));

export const cars = z.array(carSchema).parse(read("cars.json"));
export const models = readdirSync(path.join(root, "models")).filter((f) => f.endsWith(".json")).sort().map((f) => modelFileSchema.parse(read("models", f)));
export const assumptionsFile = assumptionsSchema.parse(read("assumptions.json"));
/** Date of the newest price in the catalogue. */
export const catalogDate = cars.map((c) => c.sources[c.fieldSources.priceTry ?? -1]?.retrievedAt ?? "").sort().at(-1) || null;
