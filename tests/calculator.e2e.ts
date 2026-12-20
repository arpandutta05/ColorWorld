import { test, expect } from "@playwright/test";

test("calculator uses per-coat coverage and guards incomplete estimates", async ({
  page,
}) => {
  await page.goto("/products");
  const result = page.getByText("Paintable area");
  for (const [coverage, litres] of [["1", "702.00"], ["10", "70.20"], ["100", "7.02"]]) {
    await page.getByLabel("1 litre of paint covers").fill(coverage);
    await expect(result).toContainText(`Paint ${litres} L`);
  }
  await page.getByLabel("1 litre of paint covers").fill("25");
  await page.getByLabel("1 litre of primer covers").fill("30");
  const button = page.getByRole("button", { name: "Download estimate" });
  await expect(result).toHaveText(
    "Paintable area 351.0 ft² · Paint 28.08 L · Primer 11.70 L",
  );
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const a = (await result.boundingBox())!;
    const b = (await button.boundingBox())!;
    const row = (await page.locator(".estimate-actions").boundingBox())!;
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
});
