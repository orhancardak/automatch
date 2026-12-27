import type { Page } from "@playwright/test";
import { cars, cheapest, expect, isPhone, open, order, param, results, slide, test } from "./helpers";

for (const l of [
  { lang: "tr", quiz: "/tr/anket", budget: "2,5 milyon", next: "İleri", km: "25.000 km", city: "Çoğunlukla şehir dışı", gear: "Otomatik", yes: "Evet", show: "Arabaları göster", to: /\/tr\/oneriler\?/ },
  { lang: "en", quiz: "/en/quiz", budget: "2.5 million", next: "Next", km: "25,000 km", city: "Mostly highway", gear: "Automatic", yes: "Yes", show: "Show the cars", to: /\/en\/results\?/ },
]) {
  test(`the quiz leads to results, ${l.lang}`, async ({ page }) => {
    await open(page, l.quiz);
    const next = page.getByRole("button", { name: l.next }), pick = (name: string) => page.getByRole("radio", { name, exact: true }).check();
    await next.click();
    await expect(page.getByRole("alert").filter({ hasText: /./ }).first()).toBeVisible();
    await page.locator("input[name=budget]").fill(l.budget);
    await next.click(); await pick(l.km);
    await next.click(); await pick(l.city);
    await next.click(); await pick("5");
    await next.click(); await pick(l.gear);
    await next.click(); await pick(l.yes);
    await next.click();
    await page.getByRole("button", { name: l.show }).click();
    await expect(page).toHaveURL(l.to);
    for (const [k, v] of Object.entries({ b: "2500000", km: "25000", city: "20", people: "5", gear: "automatic", charge: "1" })) expect(param(page, k), k).toBe(v);
    await expect(results(page).first()).toBeVisible();
  });
}

test("a double click on Next moves one step, and refresh and back keep the answers", async ({ page }) => {
  await open(page, "/tr/anket");
  await page.locator("input[name=budget]").fill("2000000");
  await page.getByRole("button", { name: "İleri" }).dblclick();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Yılda kaç km yapıyorsun?");
  await page.reload();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Yılda kaç km yapıyorsun?");
  await page.goBack();
  await expect(page.locator("input[name=budget]")).toHaveValue("2.000.000");
});

test("the budget box reads real amounts and refuses the rest", async ({ page }) => {
  await open(page, "/tr/anket");
  const box = page.locator("input[name=budget]");
  for (const [typed, value] of [["500.000,00", "500000"], ["1.500.000", "1500000"], ["2 milyon 250 bin", "2250000"]] as const) {
    await box.fill(typed); await box.blur();
    await expect.poll(() => param(page, "b"), typed).toBe(value);
  }
  for (const typed of ["0", "-500000", "999999999", "🚗", "<script>alert(1)</script>", "x".repeat(5000)]) {
    await box.fill(typed); await box.blur();
    await expect(box, typed.slice(0, 20)).toHaveAttribute("aria-invalid", "true");
  }
});

const ask = (page: Page) => page.locator("main textarea");

for (const l of [
  { at: "/tr", text: "1,5 milyon bütçem var otomatik suv", budget: "Bütçe: en fazla 1.500.000 TL", gear: "Vites: Otomatik", body: "Gövde: SUV", show: "Arabaları göster" },
  { at: "/en", text: "I have a 1.5 million budget, automatic SUV", budget: "Budget: up to TRY 1,500,000", gear: "Gearbox: Automatic", body: "Body type: SUV", show: "Show the cars" },
]) {
  test(`free text becomes preferences while it is typed, ${l.at}`, async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => { if (r.url().includes("/api/")) sent.push(r.url()); });
    await open(page, l.at);
    await ask(page).fill(l.text);
    for (const name of [l.budget, l.gear, l.body]) await expect(page.getByRole("listitem").filter({ hasText: name })).toBeVisible();
    expect(page.url()).not.toContain("1500000");
    await page.getByRole("button", { name: l.show }).click();
    await expect.poll(() => [param(page, "b"), param(page, "gear"), param(page, "body")]).toEqual(["1500000", "automatic", "suv"]);
    expect(sent, "the rules read the text in the browser").toEqual([]);
  });
}

test("the car on the home page is the one the results put first", async ({ page }) => {
  await open(page, "/tr");
  await ask(page).fill("2,5 milyon bütçe, benzinli, yılda 30 bin km");
  const front = page.locator("main section").first().getByRole("link").first();
  await expect(page.getByText("Şu an önde")).toBeVisible();
  const name = await front.innerText();
  await page.getByRole("button", { name: "Arabaları göster" }).click();
  await expect(results(page).first().getByRole("heading", { level: 3 })).toHaveText(name);
});

test("text without a budget asks for it, and shows what was not understood", async ({ page }) => {
  await open(page, "/tr");
  await ask(page).fill("ucuz bir şey, asdfgh");
  await page.getByRole("button", { name: "Arabaları göster" }).click();
  await expect(page.getByText("“asdfgh”")).toBeVisible();
  await page.getByRole("button", { name: "Önerilere geç" }).click();
  await expect(page.getByText("Devam etmek için bütçeni yaz.")).toBeVisible();
  await page.locator("input[name=budget]").fill("2 milyon");
  await page.locator("input[name=budget]").blur();
  await page.getByRole("button", { name: "Önerilere geç" }).click();
  await expect(page).toHaveURL(/\/tr\/oneriler\?.*b=2000000/);
});

test("AI can be picked only where it is switched on", async ({ page }) => {
  await open(page, "/tr");
  await page.getByRole("radio", { name: "Yapay zekayla" }).click();
  await expect(page.getByText("Yapay zeka bu sitede şu an açık değil.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Kurallarla" })).toBeChecked();
});

test("with AI the visitor sees and settles what was read", async ({ page }) => {
  await page.route("**/api/health", (r) => r.fulfill({ json: { aiEnabled: true } }));
  let body: unknown;
  await page.route("**/api/parse", (r) => { body = r.request().postDataJSON(); return r.fulfill({ json: { preferences: { budgetTry: 2_000_000, people: 5 }, unknown: [], budgetMissing: false, wantsReliability: false, source: "ai", conflicts: [{ field: "budgetTry", rules: 2_000_000, ai: 2_500_000 }] } }); });
  await open(page, "/tr");
  await page.getByRole("radio", { name: "Yapay zekayla" }).check();
  await ask(page).fill("2 milyon, zorlarsam 2,5");
  await page.getByRole("button", { name: "Arabaları göster" }).click();
  await page.getByRole("radio", { name: "2.500.000 TL" }).check();
  expect(body).toEqual({ text: "2 milyon, zorlarsam 2,5", reader: "ai" });
  await page.getByRole("button", { name: "Önerilere geç" }).click();
  await expect.poll(() => [param(page, "b"), param(page, "people")]).toEqual(["2500000", "5"]);
});

test("the text box still works when the server cannot answer", async ({ page, quiet }) => {
  await page.route("**/api/health", (r) => r.fulfill({ json: { aiEnabled: true } }));
  await page.route("**/api/parse", (r) => r.abort());
  await open(page, "/tr");
  await page.getByRole("radio", { name: "Yapay zekayla" }).check();
  await ask(page).fill("2 milyon, dizel olmasın");
  await page.getByRole("button", { name: "Arabaları göster" }).click();
  await expect(page.getByText("Yapay zeka cevap veremedi")).toBeVisible();
  await expect(page.getByRole("button", { name: "en fazla 2.000.000 TL" })).toBeVisible();
  expect(quiet.splice(0).join()).toContain("ERR_FAILED"); // the request we broke on purpose
});

test("the home sliders reorder the cards", async ({ page }) => {
  await open(page, "/tr");
  const list = page.locator("section[aria-labelledby=shelf] ol > li"), ids = () => list.evaluateAll((x) => x.map((e) => (e as HTMLElement).dataset.id));
  await expect(list).toHaveCount(4);
  await slide(page, "Yılda", 5_000);
  const low = await ids();
  await slide(page, "Yılda", 50_000);
  await expect.poll(ids).not.toEqual(low);
  await slide(page, "Bütçe", 3_500_000);
  await page.getByRole("link", { name: /^Uyan \d+ modelin hepsi/ }).click();
  await expect.poll(() => [param(page, "b"), param(page, "km")]).toEqual(["3500000", "50000"]);
});

test("four picks turn into preferences, and a pick can be taken back", async ({ page }) => {
  await open(page, "/tr");
  const duel = page.locator("section[aria-labelledby=duel]"), pick = (name: RegExp) => duel.getByRole("button", { name }).click();
  await pick(/Yüksekten bakayım/);
  await duel.getByRole("button", { name: "Geri" }).click();
  await pick(/Her boşluğa sığsın/);
  await pick(/Güvenliğe gitsin/);
  await pick(/İkisi de olur/);
  await pick(/Anahtarı bırakır çıkarım/);
  await duel.getByRole("link", { name: /^Uyan \d+ modeli gör/ }).click();
  await expect.poll(() => [param(page, "body"), param(page, "fuel"), param(page, "w")]).toEqual(["hatchback", "petrol.diesel.lpg.hybrid", "3-5---"]);
  await expect(results(page).first()).toBeVisible();
});

test("every eliminated car says why, and the two lists add up to the catalogue", async ({ page }) => {
  await open(page, "/tr/oneriler?b=2000000&gear=manual");
  const n = async (t: RegExp) => Number((await page.getByRole("heading", { name: t }).innerText()).match(/\d+/)![0]);
  expect(await n(/araç uyuyor/) + await n(/^Elenenler/)).toBe(cars.length);
  const rows = page.locator("section[aria-labelledby=out] > ul > li");
  for (const row of await rows.all()) await expect(row.locator("li").first()).toHaveText(/\S/);
  await expect(rows.filter({ hasText: "Seçtiğin: Manuel." }).first()).toBeVisible();
  while (await page.getByRole("button", { name: /tane daha göster/ }).last().isVisible()) await page.getByRole("button", { name: /tane daha göster/ }).last().click();
  await expect(rows.filter({ hasText: /Bütçenin üstünde: fiyatı [\d.]+\sTL, sınırın 2\.000\.000\sTL/ }).first()).toBeVisible();
});

test("an impossible budget says what to change, and the change works", async ({ page }) => {
  await open(page, `/tr/oneriler?b=${Math.max(100_000, cheapest - 200_000)}`);
  await expect(page.getByRole("heading", { name: "0 araç uyuyor" })).toBeVisible();
  const way = page.getByRole("button", { name: /^Bütçeyi/ }), promised = Number((await way.innerText()).match(/(\d+) araç daha/)![1]);
  await way.click();
  await expect(page.getByRole("heading", { name: `${promised} araç uyuyor` })).toBeVisible();
});

test("more km changes the order and the cost, and says what moved", async ({ page }) => {
  await open(page, "/tr/oneriler?b=2500000&km=5000&w=553311");
  const before = await order(page);
  if (isPhone(page)) await page.getByRole("button", { name: "Km ve öncelikleri değiştir" }).click();
  await slide(page, "Yıllık km", 45_000);
  await expect.poll(() => param(page, "km")).toBe("45000");
  await expect.poll(() => order(page)).not.toEqual(before);
  await expect(results(page).filter({ hasText: /basamak (yükseldi|düştü)/ }).first()).toContainText("En çok etkileyen: Yakıt masrafı");
  await page.getByRole("button", { name: "Başlangıca dön" }).click();
  await expect.poll(() => order(page)).toEqual(before);
});

test("the contributions add up to the score on the card", async ({ page }) => {
  await open(page, "/tr/oneriler?b=2500000");
  const card = results(page).first(), num = (s: string) => Number(s.replace(",", "."));
  await card.getByText("Puan nasıl oluştu?").click();
  const parts = await card.locator("tbody td:last-child").allInnerTexts(), total = num(await card.locator("tfoot td").innerText());
  expect(Math.abs(parts.reduce((s, x) => s + (Number.isNaN(num(x)) ? 0 : num(x)), 0) - total)).toBeLessThan(0.4);
  await expect(card).toContainText(total.toFixed(1).replace(".", ","));
});

test("a charger nobody asked about is called an assumption", async ({ page }) => {
  await open(page, "/tr/oneriler?b=2500000&fuel=bev");
  await expect(results(page).first()).toContainText("Şarj imkanını belirtmedin");
  await expect(results(page).first()).toContainText("menzil (WLTP)");
  await open(page, "/tr/oneriler?b=2500000&fuel=bev&charge=0");
  await expect(results(page).first()).toContainText("Evde ve işte şarjın yok.");
  await open(page, "/tr/oneriler?b=2500000&fuel=bev&charge=1");
  await expect(results(page).first()).not.toContainText("halka açık istasyona");
});

test("someone without a charger can hide plug-in cars in one step", async ({ page }) => {
  await open(page, "/tr/oneriler?b=2500000&km=40000&city=20&charge=0");
  await page.getByRole("button", { name: "Fişe takılanları çıkar" }).click();
  await expect.poll(() => param(page, "fuel")).toBe("petrol.diesel.lpg.hybrid");
  await expect(results(page).first()).not.toContainText("menzil (WLTP)");
  await expect(page.getByRole("button", { name: "Fişe takılanları çıkar" })).toHaveCount(0);
  await open(page, "/tr/oneriler?b=2500000&km=40000&city=20");
  await expect(results(page).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Fişe takılanları çıkar" })).toHaveCount(0);
});

test("untouched defaults wait behind a button on a phone", async ({ page }) => {
  await open(page, "/tr/oneriler?b=2500000");
  const tag = page.getByRole("button", { name: /^Yıllık km:/ }), more = page.getByRole("button", { name: "Varsayılan 8 tercihi göster" });
  if (isPhone(page)) { await expect(tag).toBeHidden(); await more.click(); } else await expect(more).toBeHidden();
  await expect(tag).toContainText("(varsayılan)");
  await tag.click();
  await page.getByRole("radio", { name: "40.000 km", exact: true }).check();
  await expect.poll(() => param(page, "km")).toBe("40000");
  await expect(tag).not.toContainText("varsayılan");
});
