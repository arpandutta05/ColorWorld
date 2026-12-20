import { test, expect } from "@playwright/test";

test("AD reveals the portfolio on hover and keyboard focus", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: /Arpan Dutta portfolio/ });
  const label = link.getByText("Portfolio");
  await expect(link).toHaveAttribute("href", "https://arpandutta.me");
  await expect(label).toBeHidden();
  await link.getByText("AD", { exact: true }).hover();
  await expect(label).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(label).toBeHidden();
  await page.locator("footer").getByText("GitHub").focus();
  await page.keyboard.press("Shift+Tab");
  await expect(label).toBeVisible();
});
