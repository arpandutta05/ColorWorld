import { test, expect } from "@playwright/test";
test("calculator uses per-coat coverage and guards incomplete estimates", async ({
  page,
}) => {
  await page.goto("/paint-calculator");
  const result = page.getByText("Paintable area");
  for (const [coverage, litres] of [
    ["1", "702.00"],
    ["10", "70.20"],
    ["100", "7.02"],
  ]) {
    await page.getByLabel("1 litre of paint covers").fill(coverage);
    await expect(result).toContainText(`Paint ${litres} L`);
  }
  await page.getByLabel("1 litre of paint covers").fill("25");
  await page.getByLabel("1 litre of primer covers").fill("30");
  const button = page.getByRole("button", { name: "Download Estimate" });
  await expect(result).toHaveText(
    "Paintable area 351.0 ft² · Paint 28.08 L · Primer 11.70 L",
  );
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const a = await result.boundingBox();
    const b = await button.boundingBox();
    const row = await page.locator(".estimate-actions").boundingBox();
    expect(b.x + b.width).toBeCloseTo(row.x + row.width, 0);
    if (width > 640) expect(b.x - a.x - a.width).toBeGreaterThanOrEqual(48);
    else expect(b.y - a.y - a.height).toBeGreaterThanOrEqual(24);
  }
  await page.getByLabel("Include ceiling").check();
  await expect(result).toContainText(
    "471.0 ft² · Paint 37.68 L · Primer 15.70 L",
  );
  await page.getByLabel("Paint coats").clear();
  await expect(button).toBeDisabled();
  await expect(page.getByText(/at least one paint coat/)).toBeVisible();
  await page.getByRole("button", { name: "Reset calculator" }).click();
  await expect(page.getByLabel("Include ceiling")).not.toBeChecked();
  await expect(page.getByLabel("Paint coats")).toHaveValue("2");
  await expect(page.getByLabel("1 litre of paint covers")).toHaveValue("");
});

test("calculator in navigation and products in More", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto("/");
  const nav = page.locator("nav");
  await expect(nav.getByText("Paint Products")).toHaveCount(0);
  await nav.getByText("Paint Calculator").click();
  await expect(page.getByLabel("Paint coats")).toBeVisible();
  await nav.getByText("More").click();
  await page.locator("aside").getByText("Paint Products").click();
  await expect(page.getByText("Ceiling paints")).toBeVisible();
  await expect(page.getByLabel("Paint coats")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.locator(".hamb").click();
  await page.locator("aside").getByText("Paint Calculator").click();
  await expect(page.getByLabel("Paint coats")).toBeVisible();
});
