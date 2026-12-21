import { test, expect } from "@playwright/test";
import { pages, metadata } from "../src/search.js";

test("guide opens the calculator and updates search information", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/user-guide");
  await expect(page.locator(".guide-topics summary")).toHaveCount(8);
  await page.getByText("Estimate paint and primer", { exact: true }).click();
  await expect(page.getByText(/two coats take 7.02 L/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Open Paint Calculator" }).click();
  await expect(page).toHaveTitle(metadata("paint-calculator").title);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    metadata("paint-calculator").url,
  );
});

test("production pages have crawlable titles and canonical links", async ({
  request,
}) => {
  test.skip(process.env.JAVA_PREVIEW !== "1", "Checks the production HTML");
  const map = await (await request.get("/sitemap.xml")).text();
  for (const path of Object.keys(pages)) {
    const { title, url, robots } = metadata(path);
    const html = await (await request.get("/" + path)).text();
    expect(html).toContain(
      "<title>" + title.replaceAll("&", "&amp;") + "</title>",
    );
    expect(html).toContain('rel="canonical" href="' + url + '"');
    expect(html).toContain('name="robots" content="' + robots + '"');
    expect(map.includes("<loc>" + url + "</loc>")).toBe(path !== "projects");
    if (path === "user-guide") expect(html).toContain("7.02 L");
  }
});

for (const [lang, heading, script] of [
  ["bn", "ধাপে ধাপে নির্দেশনা", /\p{Script=Bengali}/u],
  ["hi", "चरण-दर-चरण निर्देश", /\p{Script=Devanagari}/u],
]) {
  test("all guide topics in " + lang, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/user-guide");
    await page.getByLabel("Language").selectOption(lang === "bn" ? "1" : "2");
    const guide = page.locator(".guide-topics");
    await expect(guide.locator("h2")).toHaveText(heading);
    await expect(guide.locator("details")).toHaveCount(8);
    for (const text of await guide.locator("summary,p,a").allTextContents())
      expect(text).toMatch(script);
    for (const item of await guide.locator("details").all()) {
      if (!(await item.evaluate((el) => el.open)))
        await item.locator("summary").click();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
    await guide.locator('a[href="/paint-calculator"]').click();
    await expect(page.getByLabel("Paint coats")).toBeVisible();
  });
}

test("production first paint includes styled homepage before scripts run", async ({
  browser,
  baseURL,
}) => {
  test.skip(process.env.JAVA_PREVIEW !== "1", "Checks the production HTML");
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto("/");
    await expect(page.locator(".hero")).toHaveCSS("display", "grid");
    await expect(page.locator("header .brand")).toBeVisible();
    await expect(page.locator(".scene img").first()).toHaveJSProperty(
      "complete",
      true,
    );
    await expect(page.locator(".scene img").first()).toHaveJSProperty(
      "naturalWidth",
      1536,
    );
    await page.goto("/paint-calculator");
    await expect(page.getByLabel("Paint coats")).toHaveValue("2");
  } finally {
    await page.close();
  }
});

test("paint intro reveals the page and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const intro = page.locator("#paint-intro");
  await expect(intro).toHaveCSS("pointer-events", "none");
  await expect(intro).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator(".scene")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(intro).toHaveCount(0);
});
