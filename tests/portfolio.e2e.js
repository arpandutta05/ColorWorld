import { test, expect } from "@playwright/test";
test("catalogue can scroll clear of the floating logo at every width", async ({
  page,
}) => {
  await page.goto("/catalogue");
  const note = page.getByText("Uncoded shades", { exact: false });
  for (const width of [320, 390, 768, 1024, 1500]) {
    await page.setViewportSize({ width, height: 720 });
    await note.evaluate((el) => el.scrollIntoView({ block: "end" }));
    const gap = await note.evaluate(
      (el) =>
        document.querySelector(".floating-ad").getBoundingClientRect().top -
        el.getBoundingClientRect().bottom,
    );
    expect(gap).toBeGreaterThanOrEqual(width <= 800 ? 7 : 9);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
test("AD reveals the portfolio on hover and keyboard focus", async ({
  page,
}) => {
  await page.goto("/");
  await page.setViewportSize({ width: 1500, height: 850 });
  const link = page.locator(".floating-ad");
  const label = link.getByText("Portfolio");
  await expect(link).toHaveAttribute("href", "https://arpandutta.vercel.app");
  await expect(label).toBeHidden();
  await expect(link.getByAltText("AD")).toHaveJSProperty("complete", true);
  await link.hover();
  await expect(label).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(label).toBeHidden();
  await page.locator(".brand").focus();
  await page.keyboard.press("Shift+Tab");
  await expect(label).toBeVisible();
  await page.mouse.wheel(0, 700);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(link).toBeInViewport();
  await expect(page.locator("header .portfolio")).toHaveCount(0);
  expect(await link.boundingBox()).toMatchObject({ x: 10, y: 790 });
  await expect(page.locator("footer img")).toHaveCount(0);
  await expect(page.locator("footer").getByText("Arpan Dutta")).toHaveAttribute(
    "href",
    "https://arpandutta.vercel.app",
  );
  await page.getByRole("button", { name: /More|Menu/ }).click();
  await page.locator("aside").getByText("User Guide").click();
  for (const [i, word] of ["portfolio", "পোর্টফোলিও", "पोर्टफोलियो"].entries()) {
    await page.getByLabel("Language").selectOption(String(i));
    await expect(page.locator(".guide li").last()).toContainText(word);
  }
});
test("AD stays accessible on narrow touch screens", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 320, height: 640 },
  });
  await page.goto("/user-guide");
  await expect(page.locator(".floating-ad")).toBeInViewport();
  await expect(page.getByLabel("Menu", { exact: true })).toBeInViewport({
    ratio: 1,
  });
  await page
    .context()
    .route("https://arpandutta.vercel.app/**", (route) =>
      route.fulfill({ body: "Portfolio" }),
    );
  const popup = page.waitForEvent("popup");
  await page.locator(".floating-ad").tap();
  await expect(await popup).toHaveURL("https://arpandutta.vercel.app/");
  await page.context().close();
});
