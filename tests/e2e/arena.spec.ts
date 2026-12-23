import { mkdirSync } from "node:fs"
import path from "node:path"
import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { withBasePath } from "../../lib/base-path"

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const
const themes = ["light", "dark"] as const
const screenshotDir = path.join("test-results", "screenshots")
const flagNames = [
  "Subject Focus",
  "Eyes",
  "Face",
  "Near",
  "Action",
  "Accessory",
  "Group",
  "Collage",
  "Human",
  "Occlusion",
  "Info",
  "Blur",
] as const

async function applyTheme(page: Page, theme: (typeof themes)[number]) {
  await page.addInitScript((value) => {
    localStorage.setItem("blindspot-theme", value)
  }, theme)
}

function collectConsoleErrors(page: Page) {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text())
    }
  })
  page.on("pageerror", (error) => {
    errors.push(error.message)
  })
  return errors
}

async function expectNoAxeViolations(page: Page) {
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .options({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
      rules: {
        "target-size": { enabled: true },
      },
    })
    .analyze()
  expect(axe.violations, JSON.stringify(axe.violations, null, 2)).toEqual([])
}

test.beforeAll(() => {
  mkdirSync(screenshotDir, { recursive: true })
})

for (const viewport of viewports) {
  for (const theme of themes) {
    test(`arena list ${viewport.name} ${theme}`, async ({ page }) => {
      const errors = collectConsoleErrors(page)
      await applyTheme(page, theme)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const response = await page.goto(withBasePath("/arena/"), { waitUntil: "networkidle" })
      expect(response?.ok()).toBeTruthy()
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Listing Rescue Arena")
      await expect(page.getByText("observational estimate", { exact: false })).toBeVisible()
      await expect(page.getByText("does not show that changing a photo", { exact: false })).toBeVisible()
      const cardTexts = await page.locator(".arena-card").allInnerTexts()
      const debts = cardTexts.map((text) => {
        const match = text.match(/Visibility Debt (-?[0-9]+\.[0-9]+)/)
        return match ? Number(match[1]) : Number.NaN
      })
      expect(debts.length, cardTexts.join("\n")).toBe(24)
      expect(debts.every((value) => Number.isFinite(value)), cardTexts.join("\n")).toBeTruthy()
      for (let index = 1; index < debts.length; index += 1) {
        expect(debts[index - 1]).toBeGreaterThanOrEqual(debts[index])
      }
      await expect(page.getByRole("link", { name: "Open Photo Rescue" }).first()).toBeVisible()
      await expectNoAxeViolations(page)
      expect(errors, errors.join("\n")).toEqual([])
      await page.screenshot({
        path: path.join(screenshotDir, `arena-${viewport.name}-${theme}.png`),
        fullPage: true,
      })
    })

    test(`photo mission ${viewport.name} ${theme}`, async ({ page }) => {
      test.setTimeout(120000)
      const errors = collectConsoleErrors(page)
      await applyTheme(page, theme)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const response = await page.goto(withBasePath("/arena/mission/demo-06/"), { waitUntil: "domcontentloaded" })
      expect(response?.ok()).toBeTruthy()
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Photo Rescue")
      await expect(page.getByText("observational estimate", { exact: false })).toBeVisible()
      await expect(page.locator("[data-photo-scores='ready']")).toBeVisible({ timeout: 90000 })
      await expect(page.getByText("Pawpularity:", { exact: false })).toBeVisible()
      for (const name of flagNames) {
        await expect(page.getByText(`${name}:`, { exact: false })).toBeVisible()
      }
      await expectNoAxeViolations(page)
      expect(errors, errors.join("\n")).toEqual([])
      await page.screenshot({
        path: path.join(screenshotDir, `mission-demo-06-${viewport.name}-${theme}.png`),
        fullPage: true,
      })
    })
  }
}

test("browser ONNX smoke returns Pawpularity and 12 flags", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/arena/mission/demo-06/"))
  const scores = page.locator("[data-photo-scores='ready']")
  await expect(scores).toBeVisible({ timeout: 90000 })
  const paw = await page.locator("[data-pawpularity]").getAttribute("data-pawpularity")
  expect(Number(paw)).toBeGreaterThan(0)
  await expect(scores.locator("li")).toHaveCount(12)
})

test("saving an unmodified photo is blocked", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/arena/mission/demo-06/"))
  await expect(page.locator("[data-photo-scores='ready']")).toBeVisible({ timeout: 90000 })
  await page.getByRole("button", { name: "Save rescued photo" }).click()
  await expect(page.getByText("This photo is unchanged.", { exact: false })).toBeVisible()
  await expect(page.getByText("Photo Rescue saved on this device")).toHaveCount(0)
})

test("a cropped photo can be saved on the device", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/arena/mission/demo-06/"))
  await expect(page.locator("[data-photo-scores='ready']")).toBeVisible({ timeout: 90000 })
  await page.locator("#crop-width").fill("70")
  await page.getByRole("button", { name: "Save rescued photo" }).click()
  await expect(page.getByRole("status")).toContainText("Photo Rescue saved on this device")
  await expect(page.getByRole("link", { name: "Continue to Bio Rescue" })).toBeVisible()
})
