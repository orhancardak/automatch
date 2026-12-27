import { readFileSync } from "node:fs";
import type { Car } from "../../src/lib/engine/types";
import { cars, digits, expect, open, order, param, slide, test } from "./helpers";

const pick = (p: Car["powertrain"]) => cars.filter((c) => c.powertrain === p && c.priceTry !== null).sort((a, b) => a.priceTry! - b.priceTry!)[0]!;
const [bev, petrol, lpg, phev] = [pick("bev"), pick("petrol"), pick("lpg"), pick("phev")];

for (const q of [
  { name: "2 milyon altı", key: "max", n: cars.filter((c) => c.priceTry !== null && c.priceTry <= 2_000_000).length },
  { name: "Bagajı büyük", key: "boot", n: cars.filter((c) => c.bootLitres !== null && c.bootLitres >= 500).length },
  { name: "7 koltuklu", key: "seats", n: cars.filter((c) => c.seats >= 7).length },
  { name: "Elektrikli", key: "cfuel", n: cars.filter((c) => c.powertrain === "bev").length },
  { name: "Hibrit", key: "cfuel", n: cars.filter((c) => c.powertrain === "hybrid" || c.powertrain === "phev").length },
]) {
  test(`quick filter: ${q.name}`, async ({ page }) => {
    await open(page, "/tr/arabalar");
    const button = page.getByRole("list", { name: "Hızlı filtreler" }).getByRole("button", { name: q.name }), count = page.getByRole("status").first();
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(count).toHaveText(new RegExp(`^${q.n} araç`));
    await page.reload(); // the address alone gives the same list
    await expect(count).toHaveText(new RegExp(`^${q.n} araç`));
    await button.click();
    await expect(count).toHaveText(new RegExp(`^${cars.length} araç`));
    expect(param(page, q.key)).toBeNull();
  });
}

test("filters work together with search and sorting", async ({ page }) => {
  await open(page, "/en/cars?cfuel=petrol&cgear=automatic&sort=priceDesc");
  const fit = cars.filter((c) => c.powertrain === "petrol" && c.transmission === "automatic");
  await expect(page.getByRole("status").first()).toHaveText(new RegExp(`^${fit.length} cars`));
  const top = Math.max(...fit.map((c) => c.priceTry ?? 0));
  expect(digits((await page.getByText(/^TRY\s[\d,]+$/).first().innerText()))).toBe(top);
  await page.getByRole("searchbox").fill("zzzz");
  await expect(page.getByText("No car matches all of these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).last().click();
  await expect(page.getByRole("status").first()).toHaveText(new RegExp(`^${cars.length} cars`));
});

test("cars picked in the catalogue are compared, a fourth is refused", async ({ page }) => {
  await open(page, "/tr/arabalar?b=6000000&charge=1");
  const add = page.getByRole("button", { name: /^Karşılaştırmaya ekle/ });
  for (let i = 1; i <= 3; i++) { await add.first().click(); await expect(page.getByText(`${i} araç seçildi`)).toBeVisible(); }
  await add.first().click();
  await expect(page.getByText(/^En fazla 3 araç karşılaştırılır/)).toBeVisible();
  await page.getByRole("region", { name: "Karşılaştırma için seçilenler" }).getByRole("link", { name: "Karşılaştır", exact: true }).click();
  await expect(page).toHaveURL(/\/tr\/karsilastir/);
  await expect(page.getByRole("heading", { name: "Araçlar (3 / 3)" })).toBeVisible();
  expect(param(page, "b")).toBe("6000000");
});

test("nobody wins a row with a missing value", async ({ page }) => {
  await open(page, `/tr/karsilastir?b=9000000&cars=${bev.slug}.${petrol.slug}.${phev.slug}`);
  const row = (name: string) => page.getByRole("row").filter({ has: page.getByRole("rowheader", { name, exact: true }) });
  await expect(row("Fiyat").last()).toContainText("Daha iyi");
  await expect(row("Elektrikli menzil (WLTP)")).toContainText("Bu araçta yok");
  await expect(row("Elektrikli menzil (WLTP)")).not.toContainText("Daha iyi");
});

test("results, comparison, detail and scenario show the same score and cost", async ({ page }) => {
  const q = "b=2400000&km=22000&w=453212";
  await open(page, `/tr/oneriler?${q}`);
  const id = (await order(page))[0]!, car = cars.find((c) => c.id === id)!, card = page.locator(`li[data-id="${id}"]`);
  const score = (await card.innerText()).match(/\d+,\d(?=\s*\/\s*100)/)![0];
  const cost = (await card.locator("dd").nth(1).innerText()).match(/[\d.]+\sTL/)![0];
  // SPEC 4 by hand
  if (car.powertrain === "bev") {
    const price = JSON.parse(readFileSync("data/assumptions.json", "utf8")) as { publicElectricityTry: { value: number }; realWorldFactor: { bev: { value: number } | null } };
    expect(digits(cost)).toBe(Math.round((22_000 / 100) * car.consumption.electricCombined! * (price.realWorldFactor.bev?.value ?? 1) * price.publicElectricityTry.value));
  }
  for (const url of [`/tr/karsilastir?${q}&cars=${car.slug}.${lpg.slug === car.slug ? petrol.slug : lpg.slug}`, `/tr/arabalar/${car.slug}?${q}`, `/tr/senaryo?${q}`]) {
    await open(page, url);
    await expect(page.getByText(cost).first(), url).toBeVisible();
    await expect(page.getByText(new RegExp(`(^|\\D)${score}(\\D|$)`)).first(), url).toBeVisible();
  }
});

test("the scenario puts the old and new order side by side and resets", async ({ page }) => {
  await open(page, "/tr/senaryo?b=2500000&km=15000&w=353000&fuel=bev.petrol");
  await expect(page.getByText("Henüz bir şey değiştirmedin.")).toBeVisible();
  await slide(page, "Yıllık km", 50_000);
  await expect.poll(() => param(page, "s_km")).toBe("50000");
  await expect(page.getByText(/\+[\d.]+\sTL fark/).first()).toBeVisible();
  await page.getByLabel("Halka açık şarj, kWh").fill("60");
  await page.getByLabel("Halka açık şarj, kWh").blur();
  await expect(page.getByText(/^Artık ilk sırada/)).toBeVisible();
  await page.getByRole("button", { name: "Başa dön" }).click();
  await expect(page.getByText("Henüz bir şey değiştirmedin.")).toBeVisible();
  expect(param(page, "km")).toBe("15000");
});

test("a slider that cannot change the cost says so", async ({ page }) => {
  await open(page, "/tr/senaryo?b=2500000");
  const split = cars.some((c) => c.consumption.fuelCity !== null && c.consumption.fuelHighway !== null);
  await expect(page.getByText(/bu oran yıllık tutarı ve sırayı değiştirmiyor/)).toBeVisible({ visible: !split });
});

test("answers survive the way from a car back to the list, and a language change", async ({ page }) => {
  await open(page, `/tr/arabalar/${bev.slug}?b=2500000&km=20000&cars=${petrol.slug}`);
  await page.getByRole("link", { name: "Tüm arabalar" }).click();
  await expect(page).toHaveURL(/\/tr\/arabalar\?/);
  expect([param(page, "b"), param(page, "km"), param(page, "cars")]).toEqual(["2500000", "20000", petrol.slug]);
  await page.goBack();
  await page.getByRole("link", { name: "View this page in English" }).click();
  await expect(page).toHaveURL(new RegExp(`/en/cars/${bev.slug}\\?`));
  expect(param(page, "b")).toBe("2500000");
  await expect(page.getByRole("heading", { name: "Known issues" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("broken addresses fall back instead of failing", async ({ page, quiet }) => {
  await open(page, "/tr/oneriler?b=%3Cscript%3E&km=-1&w=zz");
  await expect(page.getByRole("heading", { name: "Önce bütçeni yaz" })).toBeVisible();
  await open(page, `/tr/arabalar?make=Yok&sort=zz&min=abc`);
  await expect(page.getByRole("status").first()).toHaveText(new RegExp(`^${cars.length} araç`));
  await open(page, `/tr/karsilastir?cars=yok.artik-yok.${bev.slug}`);
  await expect.poll(() => param(page, "cars")).toBe(bev.slug);
  await page.goto("/tr/arabalar/yok");
  await expect(page.getByRole("heading", { name: "Bu sayfayı bulamadık" })).toBeVisible();
  expect(quiet.splice(0).every((x) => x.includes("404"))).toBe(true); // asked for a missing page on purpose
});
