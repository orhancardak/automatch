import AxeBuilder from "@axe-core/playwright";
import { cars, expect, isPhone, open, test } from "./helpers";

const slug = cars.find((c) => c.powertrain === "phev")!.slug, two = cars.slice(0, 2).map((c) => c.slug).join("."), q = "b=2500000&km=20000";
for (const url of ["/tr", "/en", "/tr/anket?b=2000000&step=musts", "/en/quiz?b=2000000&step=weights", `/tr/oneriler?${q}`, `/en/results?${q}`, "/tr/oneriler?b=200000", "/tr/arabalar", "/en/cars", `/tr/arabalar/${slug}?${q}`, `/tr/karsilastir?${q}&cars=${two}`, `/tr/senaryo?${q}&s_km=40000`, "/tr/yontem", "/en/privacy", "/tr/fotograflar"]) {
  test(`accessible and no wider than the screen: ${url}`, async ({ page }) => {
    await open(page, url);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test("the main path works with the keyboard alone", async ({ page }) => {
  test.skip(isPhone(page), "a phone has no Tab key");
  await open(page, "/tr/anket");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "İçeriğe geç" })).toBeFocused();
  await page.keyboard.press("Enter");
  for (let i = 0; i < 4 && !(await page.locator("input[name=budget]").evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(page.locator("input[name=budget]")).toBeFocused();
  await page.keyboard.type("2,5 milyon");
  await page.keyboard.press("Enter");
  // The new question takes the focus. Tab, arrow and Enter answer it.
  await expect(page.getByRole("heading", { level: 2, name: "Yılda kaç km yapıyorsun?" })).toBeFocused();
  await page.keyboard.press("Tab"); await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: "5.000 km", exact: true })).toBeChecked();
  await page.keyboard.press("Enter");
  for (let step = 3; step <= 7; step++) {
    await expect(page.getByText(`Adım ${step} / 7`)).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
    const go = page.getByRole("button", { name: step === 7 ? "Arabaları göster" : "İleri" });
    for (let i = 0; i < 40 && !(await go.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
  }
  await expect(page).toHaveURL(/\/tr\/oneriler\?.*km=5000/);
});
