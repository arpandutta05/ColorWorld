import { test, expect } from "@playwright/test";
test("one tap on uploaded wall respects lamp, curtain and sofa", async ({
  page,
}) => {
  await page.goto("/visualizer");
  await page.locator("input[type=file]").setInputFiles("public/room.png");
  const c = page.locator('canvas[width="1440"]');
  await c.waitFor();
  const read = () =>
    c.evaluate((el) => {
      const ctx = el.getContext("2d");
      return [
        [0.22, 0.32],
        [0.26, 0.31],
        [0.12, 0.2],
        [0.5, 0.1],
        [0.4, 0.56],
        [0.7, 0.69],
        [0.6, 0.35],
      ].map(([x, y]) =>
        Array.from(
          ctx.getImageData(x * ctx.canvas.width, y * ctx.canvas.height, 1, 1)
            .data,
        ),
      );
    });
  await page.getByPlaceholder("Search shades").fill("Navy");
  await page.locator(".chip").nth(1).click();
  const original = await read();
  const box = await c.boundingBox();
  await c.click({ position: { x: box.width * 0.22, y: box.height * 0.32 } });
  await expect
    .poll(async () =>
      (await read()).slice(0, 2).every(([r, , b]) => b > r + 20),
    )
    .toBe(true);
  expect((await read()).slice(2)).toEqual(original.slice(2));
});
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
        Array.from(c.getContext("2d").getImageData(480, 260, 1, 1).data),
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
  await expect(p.getByText("Protection ready")).toBeVisible({ timeout: 20000 });
  await p.locator("canvas").click();
  await p.getByLabel("Undo").click();
  await p.getByLabel("Redo").click();
  await p.getByText("+ Surface").click();
  await p.locator(".chip").nth(2).click();
  await p.getByText("Save project").click();
  await expect(p.locator("output")).toBeVisible();
  await p.goto("/projects");
  await p.getByText("Edit", { exact: true }).click();
  await expect(p.getByText("Wall 2", { exact: true })).toBeVisible();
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
  await expect(page.getByRole("alert")).toContainText("blocked");
  await page.getByText("Retry camera").click();
  await page
    .getByRole("dialog")
    .locator("input[type=file]")
    .setInputFiles("public/room.png");
  await expect(page.locator("canvas")).toHaveAttribute("width", "1440");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("navy covers sunlit wall and preserves foreground", async ({ page }) => {
  await page.goto("/visualizer");
  await page.getByPlaceholder("Search shades").fill("Navy");
  await page.locator(".chip").nth(1).click();
  await expect(page.getByRole("button", { name: "Outline" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.getByLabel("Softness")).toBeHidden();
  const pixels = () =>
    page.locator("canvas").evaluate((c) => {
      const ctx = c.getContext("2d");
      return [
        [395, 310],
        [1134, 433],
        [1230, 483],
        [520, 512],
        [150, 240],
        [750, 120],
        [810, 300],
        [1200, 570],
        [1457, 550],
        [700, 700],
      ].map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data));
    });
  await expect
    .poll(async () =>
      (await pixels()).slice(0, 4).every(([r, , b]) => b > r + 20),
    )
    .toBe(true);
  const painted = await pixels();
  await page.getByText("Original", { exact: true }).click();
  await expect.poll(async () => (await pixels())[0][0]).not.toBe(painted[0][0]);
  expect((await pixels()).slice(4)).toEqual(painted.slice(4));
});
test("pick and edit a second wall, then compare without mask overlays", async ({
  page,
}) => {
  await page.goto("/visualizer");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("+ Surface").click();
  await button("Polygon").click();
  const c = page.locator("canvas");
  const box = await c.boundingBox();
  const click = (x, y) =>
    c.click({ position: { x: x * box.width, y: y * box.height } });
  await click(0.1, 0.1);
  await click(0.45, 0.1);
  await click(0.45, 0.45);
  await click(0.1, 0.45);
  await page.locator(".chip").first().click();
  await expect(button("Close polygon")).toBeEnabled();
  await click(0.1, 0.1);
  await expect(button("Close polygon")).toBeDisabled();
  await button("Wall 1").click();
  await button("Pick wall").click();
  await click(0.25, 0.25);
  await expect(page.locator(".selection-bar strong")).toContainText("Wall 2");
  await expect(button("Close polygon")).toBeEnabled();
  await button("Close polygon").click();
  await button("Show mask").click();
  await button("Split").click();
  await expect(button("Show mask")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByLabel("Compare", { exact: true })).toHaveValue("50");
});
test("polygon paint stays independent and protected brush misses the artwork", async ({
  page,
}) => {
  await page.goto("/visualizer");
  const c = page.locator("canvas");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const box = await c.boundingBox();
  const click = (x, y) =>
    c.click({ position: { x: x * box.width, y: y * box.height } });
  const read = () =>
    c.evaluate((el) =>
      [400, 510, 720].map((x) =>
        Array.from(el.getContext("2d").getImageData(x, 300, 1, 1).data),
      ),
    );
  const initial = await read();
  await button("Polygon").click();
  for (const [x, y] of [
    [0.2, 0.15],
    [0.3, 0.15],
    [0.3, 0.4],
    [0.2, 0.4],
  ])
    await click(x, y);
  await button("Close polygon").click();
  await expect.poll(async () => (await read())[0]).not.toEqual(initial[0]);
  const painted = await read();
  expect(painted.slice(1)).toEqual(initial.slice(1));
  await page.locator(".chip").nth(4).click();
  await expect.poll(async () => (await read())[0]).not.toEqual(painted[0]);
  expect((await read()).slice(1)).toEqual(initial.slice(1));
  await button("Brush").click();
  await click(720 / 1536, 300 / 1024);
  expect((await read())[2]).toEqual(initial[2]);
});
test("uploaded photo brush protects sofa and paints wall", async ({ page }) => {
  await page.goto("/visualizer");
  await page.locator("input[type=file]").setInputFiles("public/room.png");
  const c = page.locator('canvas[width="1440"]');
  await c.waitFor();
  await page.getByRole("button", { name: "Brush", exact: true }).click();
  await expect(page.getByText("Protection ready")).toBeVisible({
    timeout: 25000,
  });
  const read = () =>
    c.evaluate((el) =>
      [
        [0.26, 0.31],
        [0.7, 0.69],
      ].map(([x, y]) =>
        Array.from(
          el.getContext("2d").getImageData(x * 1440, y * 960, 1, 1).data,
        ),
      ),
    );
  const before = await read();
  const box = await c.boundingBox();
  for (const [x, y] of [
    [0.26, 0.31],
    [0.7, 0.69],
  ])
    await c.click({ position: { x: x * box.width, y: y * box.height } });
  await expect.poll(async () => (await read())[0]).not.toEqual(before[0]);
  expect((await read())[1]).toEqual(before[1]);
});

test("fourth corner fills both sides of the wall in preview and applied paint", async ({
  page,
}) => {
  await page.goto("/visualizer");
  const c = page.locator("canvas");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const box = await c.boundingBox();
  const tap = (x, y) =>
    c.click({ position: { x: x * box.width, y: y * box.height } });
  const pixels = () =>
    c.evaluate((el) =>
      [0.21, 0.3, 0.36].map((x) =>
        Array.from(
          el.getContext("2d").getImageData(x * el.width, 0.22 * el.height, 1, 1)
            .data,
        ),
      ),
    );
  const original = await pixels();
  await button("Polygon").click();
  await tap(0.18, 0.02);
  await tap(0.32, 0.03);
  await tap(0.19, 0.42);
  const triangle = await pixels();
  await tap(0.31, 0.4);
  const check = async () => {
    const result = await pixels();
    expect(result[0]).not.toEqual(original[0]);
    expect(result[1]).not.toEqual(original[1]);
    expect(result[2]).toEqual(original[2]);
  };
  await check();
  await button("Undo point").click();
  await expect.poll(pixels).toEqual(triangle);
  await tap(0.31, 0.4);
  await button("Close polygon").click();
  await expect(button("Close polygon")).toBeDisabled();
  await check();
});

for (const upload of [false, true])
  test(
    "smart polygon protects " +
      (upload ? "uploaded sofa" : "sample artwork and sofa"),
    async ({ page }) => {
      await page.goto("/visualizer");
      if (upload)
        await page.locator("input[type=file]").setInputFiles("public/room.png");
      const c = page.locator(
        upload ? 'canvas[width="1440"]' : 'canvas[width="1536"]',
      );
      await c.waitFor();
      const button = (name) => page.getByRole("button", { name, exact: true });
      const read = () =>
        c.evaluate((el, uploaded) => {
          const coords = [
            [0.26, 0.31],
            [0.7, 0.69],
          ];
          if (!uploaded) coords.push([0.5, 0.32], [0.5, 0.11]);
          return coords.map(([x, y]) =>
            Array.from(
              el
                .getContext("2d")
                .getImageData(x * el.width, y * el.height, 1, 1).data,
            ),
          );
        }, upload);
      const before = await read();
      await button("Polygon").click();
      await expect(page.getByText("Protection ready")).toBeVisible({
        timeout: 25000,
      });
      const box = await c.boundingBox();
      for (const [x, y] of [
        [0.2, 0.04],
        [0.8, 0.04],
        [0.8, 0.78],
        [0.2, 0.78],
      ])
        await c.click({ position: { x: x * box.width, y: y * box.height } });
      const check = async () => {
        await expect.poll(async () => (await read())[0]).not.toEqual(before[0]);
        expect((await read()).slice(1)).toEqual(before.slice(1));
      };
      await check();
      await page.getByLabel("Protect foreground").uncheck();
      await expect.poll(async () => (await read())[1]).not.toEqual(before[1]);
      await page.getByLabel("Protect foreground").check();
      await button("Close polygon").click();
      await expect(button("Close polygon")).toBeDisabled();
      await check();
      await button("Edit corners").click();
      await button("Close polygon").click();
      await check();
    },
  );
