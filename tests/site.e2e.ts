import { test, expect } from "@playwright/test";
test("family searches and persistent wall highlights", async ({ page }) => {
  for (const path of ["/catalogue", "/visualizer"]) {
    await page.goto(path);
    const search = page.getByPlaceholder("Search shades");
    for (const q of ["green", "Red", "blue"]) {
      await search.fill(q);
      await expect(page.locator(".chip")).toHaveCount(20);
    }
  }
  await page.locator(".chip").first().click();
  await expect(page.locator(".chip[aria-pressed=true]")).toHaveCount(1);
  const mask = page.getByRole("button", { name: "Show mask" });
  const sample = () =>
    page
      .locator("canvas")
      .evaluate((c) =>
        Array.from(c.getContext("2d")!.getImageData(480, 260, 1, 1).data),
      );
  const normal = await sample();
  await mask.click();
  await expect.poll(sample).not.toEqual(normal);
  await page.getByText("Painted", { exact: true }).click();
  await expect.poll(sample).toEqual(normal);
});
test("home and mobile catalogue", async ({ page: p }) => {
  await p.goto("/");
  await expect(p.locator(".scene")).toBeVisible();
  await p.setViewportSize({ width: 375, height: 800 });
  for (let route of [
    "",
    "catalogue",
    "visualizer",
    "products",
    "combinations",
  ]) {
    await p.goto("/" + route);
    await p.locator("main h1").waitFor();
    if (route === "visualizer") await p.locator("canvas").waitFor();
    expect(
      await p.evaluate(() => document.body.scrollWidth),
      route,
    ).toBeLessThanOrEqual(375);
  }
  await p.goto("/catalogue");
  await p.getByPlaceholder("Search shades").fill("clay pot");
  await expect(p.locator(".chip")).toHaveCount(5);
  await p.getByLabel("Family").selectOption("Green");
  await expect(p.locator(".chip")).toHaveCount(0);
});
test("upload, edit, undo, save, reopen and export", async ({ page: p }) => {
  p.on("dialog", (d) => d.accept("Bedroom"));
  await p.goto("/visualizer");
  await p.locator("input[type=file]").setInputFiles("public/room.png");
  await p.locator('canvas[width="1440"]').waitFor();
  await p.getByText("Brush", { exact: true }).click();
  await p.locator("canvas").click();
  await p.getByLabel("Undo").click();
  await p.getByLabel("Redo").click();
  await p.getByText("+ Surface").click();
  await p.locator(".chip").nth(2).click();
  await p.getByText("Save project").click();
  await expect(p.locator("output")).toBeVisible();
  await p.goto("/projects");
  await p.getByText("Edit", { exact: true }).click();
  await expect(p.getByText("Surface 2", { exact: true })).toBeVisible();
  const download = p.waitForEvent("download");
  await p.getByText("Download", { exact: true }).click();
  expect((await download).suggestedFilename()).toBe("design.jpg");
});
test("simulated camera", async ({ page: p, context }) => {
  await context.grantPermissions(["camera"]);
  await p.goto("/visualizer");
  await p.getByText("Capture photo").click();
  await p.waitForFunction(() => document.querySelector("video")?.videoWidth);
  await p.getByText("Capture", { exact: true }).click();
  await p.getByText("Use photo").click();
  await expect(p.locator("video")).toHaveCount(0);
});
test("camera permission denied leaves upload available", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto("/visualizer");
  await page.getByText("Capture photo").click();
  await expect(page.getByText(/Camera unavailable/)).toBeVisible();
  await page.getByText("Close", { exact: true }).click();
  await expect(page.getByText("Upload photo")).toBeVisible();
});
