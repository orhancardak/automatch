import { describe, expect, it } from "vitest";
import { fold, parseText } from "@/lib/text/parse";

const notDiesel = ["petrol", "lpg", "hybrid", "phev", "bev"];

describe("examples from SPEC 5", () => {
  it.each([
    ["1,5 milyona otomatik aile arabası", { budgetTry: 1_500_000, transmissions: ["automatic"], weights: { space: 5, safety: 5 } }],
    ["1.250.000 TL bütçem var, yılda 20 bin km yapıyorum", { budgetTry: 1_250_000, kmPerYear: 20_000 }],
    ["900 bin, dizel olmasın", { budgetTry: 900_000, powertrains: notDiesel }],
    ["en fazla 2 milyon, suv veya sedan, az yaksın", { budgetTry: 2_000_000, bodyTypes: ["sedan", "suv"], weights: { runningCost: 5 } }],
    ["sehir ici kullaniyorum, elektrikli istiyorum evde sarj var", { cityShare: 0.8, powertrains: ["bev"], canCharge: true }],
    ["7 kişilik, 2.2 milyon", { people: 7, budgetTry: 2_200_000 }],
    ["manuel fark etmez", { transmissions: [] }],
    ["under 1.5m, automatic, no diesel", { budgetTry: 1_500_000, transmissions: ["automatic"], powertrains: notDiesel }],
    ["I drive 30k km a year, mostly highway, budget 1.8 million", { kmPerYear: 30_000, cityShare: 0.2, budgetTry: 1_800_000 }],
    ["safe car for two kids, around 1,400,000", { budgetTry: 1_400_000, people: 4, weights: { safety: 5 } }],
    ["ucuz bir şey", { weights: { price: 5 } }],
  ])("%s", (text, expected) => {
    const r = parseText(text);
    expect(r.preferences).toEqual(expected);
    expect(r.budgetMissing).toBe(!("budgetTry" in expected));
    expect(r.unknown).toEqual([]);
  });
  it("asdfgh", () => expect(parseText("asdfgh")).toMatchObject({ preferences: {}, unknown: ["asdfgh"], budgetMissing: true }));
});

describe("more everyday wording", () => {
  it.each([
    ["bir buçuk milyon", { budgetTry: 1_500_000 }], ["2 milyon 300 bin TL", { budgetTry: 2_300_000 }], ["1-1,5 milyon arası", { budgetTry: 1_500_000 }],
    ["bütçe 2 milyon 100 bin km yol yaparım", { budgetTry: 2_000_000, kmPerYear: 100_000 }], ["günde 60 km", { kmPerYear: 18_000 }], ["1,200 km a month", { kmPerYear: 14_400 }],
    ["two and a half million, plug-in hybrid", { budgetTry: 2_500_000, powertrains: ["phev"] }], ["SUV istemiyorum", { bodyTypes: ["hatchback", "sedan", "wagon", "mpv"] }],
    ["performans önemli değil", { weights: { performance: 0 } }], ["evde şarj yok", { canCharge: false }], ["I can't charge at home", { canCharge: false }],
    ["DİZEL, YAKITI AZ", { powertrains: ["diesel"], weights: { runningCost: 5 } }], ["Ev almak istiyorum", {}], ["", {}],
  ])("%s", (text, expected) => expect(parseText(text).preferences).toEqual(expected));
  it("does not read a down payment or an instalment as the budget", () => {
    const r = parseText("peşinatım 500 bin, aylık 130 bin ödeyebilirim");
    expect(r.preferences.budgetTry).toBeUndefined();
    expect(r.unknown.join(" ")).toContain("500 bin");
  });
  it("says what it did not understand", () => expect(parseText("Togg istiyorum, 2 milyon").unknown).toEqual(["Togg"]));
  it("flags a wish for reliability", () => expect(parseText("sorunsuz olsun, 1 milyon").wantsReliability).toBe(true));
  it("survives hostile input", () => { for (const s of ["🚗🚗", "<script>alert(1)</script>", "1".repeat(500), "bir ".repeat(120), "-5 milyon"]) expect(() => parseText(s)).not.toThrow(); });
});

describe("Turkish letters", () => it.each([["İSTANBUL", "istanbul"], ["IŞIK", "isik"], ["Şehir İçi", "sehir ici"]])("%s", (a, b) => { expect(fold(a)).toBe(b); expect(fold(a)).toHaveLength(a.length); }));
