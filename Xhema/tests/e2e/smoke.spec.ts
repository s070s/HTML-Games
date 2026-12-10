// Smoke tests of the first playable build: menus, a real tap, winning, saving, pause and Endless.
// Game time is driven through the window.__xhema test hooks so the tests do not wait in real time.

import { expect, test, type Page } from "@playwright/test";

const SEED = 7;

async function hooksReady(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__xhema !== undefined);
}

/** Plays with hint taps (one every half game second) until the screen changes or steps run out. */
async function playWithHints(page: Page, screen: string, maxSteps = 2000): Promise<void> {
  await page.evaluate(
    ([playing, steps]) => {
      const hooks = window.__xhema!;
      for (let step = 0; step < steps && hooks.state().screen === playing; step++) {
        const hint = hooks.hint();
        if (hint) hooks.rotate(hint.row, hint.column);
        hooks.runTicks(30);
      }
    },
    [screen, maxSteps] as const,
  );
}

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await hooksReady(page);
  await page.evaluate(() => window.__xhema!.clearSave());
  await page.reload();
  await hooksReady(page);
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

test("title, level list and a real tap that makes a combination", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("heading", { name: "Chapter 1" })).toBeVisible();
  await expect(page.locator(".level-button")).toHaveCount(20);
  await expect(page.locator(".level-button:disabled")).toHaveCount(19);
  await page.locator(".level-button").first().click();
  await expect(page.getByText("Tap a tile to turn it")).toBeVisible();

  // Level 1 starts with "02 0a 04": one clockwise turn makes the third tile face left and closes
  // the pipe.
  const centre = await page.evaluate(() => window.__xhema!.partCentre(0, 2));
  expect(centre).not.toBeNull();
  await page.mouse.click(centre!.x, centre!.y);
  await expect
    .poll(() =>
      page.evaluate(() => window.__xhema!.events().filter((type) => type === "combo").length),
    )
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__xhema!.events())).toContain("rotate");
});

test("winning a level shows stars, saves progress and unlocks the next level", async ({ page }) => {
  await page.evaluate((seed) => window.__xhema!.startLevel(0, seed), SEED);
  await playWithHints(page, "level");
  await expect(page.getByRole("heading", { name: "Level clear!" })).toBeVisible();
  await expect(page.locator(".star.earned")).not.toHaveCount(0);

  await page.reload();
  await hooksReady(page);
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".level-button:disabled")).toHaveCount(18);

  await page.locator(".level-button").nth(1).click();
  await expect(page.getByText("Some tiles need two or three taps")).toBeVisible();
});

test("running out of time fails the level and Retry starts it again", async ({ page }) => {
  // Level 2: the level checker found no idle win there, so waiting out the clock fails it.
  await page.evaluate((seed) => window.__xhema!.startLevel(1, seed), SEED);
  await page.evaluate(() => window.__xhema!.runTicks(60 * 120));
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect.poll(() => page.evaluate(() => window.__xhema!.state().screen)).toBe("level");
});

test("pause stops the game and resume continues it", async ({ page }) => {
  await page.evaluate((seed) => window.__xhema!.startLevel(2, seed), SEED);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
  const tick = await page.evaluate(() => window.__xhema!.state().tick);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__xhema!.state().tick)).toBe(tick);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect.poll(() => page.evaluate(() => window.__xhema!.state().tick)).toBeGreaterThan(tick);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Quit" }).click();
  await expect(page.getByRole("heading", { name: "Chapter 1" })).toBeVisible();
});

test("an Endless run scores, ends and keeps the best score", async ({ page }) => {
  await page.getByRole("button", { name: "Endless" }).click();
  await expect(page.getByText("Shields")).toBeVisible();
  // The layer shrinks over the run, so it fills past every shield within about 15 game minutes.
  await playWithHints(page, "endless", 4000);
  await expect(page.getByRole("heading", { name: "Run over" })).toBeVisible();
  await page.getByRole("button", { name: "Title" }).click();
  await expect(page.getByText(/Endless best: \d+/)).toBeVisible();
  await page.reload();
  await hooksReady(page);
  await expect(page.getByText(/Endless best: \d+/)).toBeVisible();
});
