import { readFileSync } from "node:fs";
import { expect, test as base, type Page } from "@playwright/test";
import type { Car } from "../../src/lib/engine/types";

/** Read from the catalogue, so that a price update does not break the tests. */
const file: unknown = JSON.parse(readFileSync("data/cars.json", "utf8"));
export const cars = (Array.isArray(file) ? file : (file as { cars: Car[] }).cars) as Car[];
export const PRICED = cars.filter((c) => c.priceTry !== null);
export const cheapest = Math.min(...PRICED.map((c) => c.priceTry!));

/** Every test fails on a console error, an uncaught exception or a broken request. */
export const test = base.extend<{ quiet: string[] }>({
  quiet: [async ({ page }, run) => {
    const seen: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") seen.push(m.text()); });
    page.on("pageerror", (e) => seen.push(e.message));
    page.on("response", (r) => { if (r.status() >= 400) seen.push(`${r.status()} ${r.url()}`); });
    await run(seen);
    expect(seen).toEqual([]);
  }, { auto: true }],
});
export { expect };

export const isPhone = (page: Page) => page.viewportSize()!.width < 640;
export const results = (page: Page) => page.locator("section[aria-labelledby=list] > ol > li");
export const order = (page: Page) => results(page).evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.id!));
export const param = (page: Page, key: string) => new URL(page.url()).searchParams.get(key);
/** "1.884.980 TL" as a number. */
export const digits = (s: string) => Number(s.replace(/\D/g, ""));

/** React must be listening before a slider or a box is changed. */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => { const e = document.querySelector("header a"); return !!e && Object.keys(e).some((k) => k.startsWith("__react")); });
}
export async function slide(page: Page, name: string, value: number) {
  await page.getByRole("slider", { name }).fill(String(value));
}
