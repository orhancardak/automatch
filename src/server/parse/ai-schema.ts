import "server-only";
import { z } from "zod";
import { BODY_TYPES, CRITERIA, POWERTRAINS, TRANSMISSIONS } from "@/lib/engine/domain";

const list = <T extends readonly [string, ...string[]]>(values: T) => z.array(z.enum(values)).max(20).transform((v) => [...new Set(v)]).nullable();
const weight = z.number().int().min(0).max(5).nullable();

/** What a model answer must look like. Null = the text does not mention it. Unknown keys are dropped, anything else invalid rejects the answer. */
export const aiAnswerSchema = z.object({
  budgetTry: z.number().min(100_000).max(100_000_000).nullable(), budgetQuote: z.string().max(500).nullable(),
  kmPerYear: z.number().min(1_000).max(200_000).nullable(), kmQuote: z.string().max(500).nullable(),
  cityShare: z.number().min(0).max(1).nullable(),
  people: z.number().int().min(1).max(9).nullable(),
  powertrains: list(POWERTRAINS), transmissions: list(TRANSMISSIONS), bodyTypes: list(BODY_TYPES),
  canCharge: z.boolean().nullable(),
  weights: z.object(Object.fromEntries(CRITERIA.map((c) => [c, weight])) as Record<(typeof CRITERIA)[number], typeof weight>),
  wantsReliability: z.boolean(),
  notUnderstood: z.array(z.string().max(500)).max(50),
});
export type AiAnswer = z.infer<typeof aiAnswerSchema>;

const object = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const nullable = (type: string) => ({ type: [type, "null"] });
const nullableList = (values: readonly string[]) => ({ anyOf: [{ type: "array", items: { type: "string", enum: values } }, { type: "null" }] });

/**
 * The same shape for the API. Written by hand because structured outputs reject numeric limits (minimum, maximum),
 * so the limits stay in the Zod schema above. A test keeps the keys of the two equal.
 */
export const aiJsonSchema = object({
  budgetTry: nullable("number"), budgetQuote: nullable("string"),
  kmPerYear: nullable("number"), kmQuote: nullable("string"),
  cityShare: nullable("number"), people: nullable("integer"),
  powertrains: nullableList(POWERTRAINS), transmissions: nullableList(TRANSMISSIONS), bodyTypes: nullableList(BODY_TYPES),
  canCharge: nullable("boolean"),
  weights: object(Object.fromEntries(CRITERIA.map((c) => [c, nullable("integer")]))),
  wantsReliability: { type: "boolean" },
  notUnderstood: { type: "array", items: { type: "string" } },
});
