import { afterEach, describe, expect, it, vi } from "vitest";
import { aiAnswerSchema, aiJsonSchema } from "@/server/parse/ai-schema";
import { anthropicProvider } from "@/server/parse/anthropic";
import { fakeProvider } from "@/server/parse/fake";

const provider = anthropicProvider({ apiKey: "test-key", model: "test-model" });
const signal = new AbortController().signal;
const reply = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
afterEach(() => vi.unstubAllGlobals());

describe("anthropicProvider", () => {
  it("sends the documented request, with the text as data and without tools", async () => {
    reply({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: '{"a":1}' }], usage: {} });
    expect(await provider.extract('say "hi"', signal)).toEqual({ a: 1 });
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init?.headers).toEqual({ authorization: "Bearer test-key", "anthropic-version": "2026-10-21", "content-type": "application/json" });
    const body = JSON.parse(init?.body as string);
    expect(Object.keys(body).sort()).toEqual(["max_tokens", "messages", "model", "output_config", "system"]);
    expect(body.model).toBe("test-model");
    expect(JSON.parse(body.messages[0].content)).toEqual({ text: 'say "hi"' });
    expect(body.output_config.format).toEqual({ type: "json_schema", schema: aiJsonSchema });
  });
  it("reports an HTTP error by its number only", async () => {
    reply({ error: { message: "secret detail" } }, 529);
    await expect(provider.extract("x", signal)).rejects.toMatchObject({ reason: "http_529", message: "http_529" });
  });
  it.each(["max_tokens", "refusal", "schema_enforcement_failed"])("does not read an answer that stopped with %s", async (stop_reason) => {
    reply({ stop_reason, content: [{ type: "text", text: "{}" }] });
    await expect(provider.extract("x", signal)).rejects.toMatchObject({ reason: "stopped" });
  });
  it("rejects a reply of another shape, no text and broken JSON", async () => {
    reply({ hello: 1 }); await expect(provider.extract("x", signal)).rejects.toMatchObject({ reason: "invalid" });
    reply({ stop_reason: "end_turn", content: [] }); await expect(provider.extract("x", signal)).rejects.toThrow(SyntaxError);
    reply({ stop_reason: "end_turn", content: [{ type: "text", text: "Sure! {" }] }); await expect(provider.extract("x", signal)).rejects.toThrow(SyntaxError);
  });
});

it("asks the model for exactly the keys that are validated, without unsupported keywords", () => {
  expect(aiJsonSchema.required.toSorted()).toEqual(Object.keys(aiAnswerSchema.shape).toSorted());
  expect(JSON.stringify(aiJsonSchema)).not.toMatch(/"(minimum|maximum|maxItems|nullable|oneOf)"/);
});
it("the fake answer passes validation", async () => {
  expect(aiAnswerSchema.safeParse(await fakeProvider.extract("x", signal)).success).toBe(true);
});
