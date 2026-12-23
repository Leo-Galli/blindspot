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

const coherentBio =
  "This cat is 93 months old and looking for a quiet indoor home. She is not vaccinated, not dewormed, and not sterilized. She has a minor injury and still needs gentle care. Adoption is free."

async function applyTheme(page: Page, theme: (typeof themes)[number]) {
  await page.addInitScript((value) => {
    localStorage.setItem("blindspot-theme", value)
  }, theme)
}

async function seedSavedPhoto(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "blindspot-photo-demo-06",
      JSON.stringify({
        demoId: "demo-06",
        saved: true,
        phashHamming: 14,
        duplicateHamming: 64,
        savedHash: Array.from({ length: 64 }, (_, index) => index % 2),
        savedAt: Date.now(),
      }),
    )
  })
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
    test(`bio rescue ${viewport.name} ${theme}`, async ({ page }) => {
      const errors = collectConsoleErrors(page)
      await applyTheme(page, theme)
      await seedSavedPhoto(page)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const response = await page.goto(withBasePath("/arena/mission/demo-06/bio/"), { waitUntil: "networkidle" })
      expect(response?.ok()).toBeTruthy()
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bio Rescue")
      await expect(page.getByLabel("Rewritten description for Synthetic cat demo-06")).toBeVisible()
      await expect(page.getByText("observational estimate", { exact: false })).toBeVisible()
      await page.getByLabel("Rewritten description for Synthetic cat demo-06").fill(coherentBio)
      await expect(page.locator("[data-bio-score]")).toBeVisible()
      await expectNoAxeViolations(page)
      expect(errors, errors.join("\n")).toEqual([])
      await page.screenshot({
        path: path.join(screenshotDir, `bio-demo-06-${viewport.name}-${theme}.png`),
        fullPage: true,
      })
    })
  }
}

test("an invented fact is blocked with the sentence and the field", async ({ page }) => {
  await seedSavedPhoto(page)
  await page.goto(withBasePath("/arena/mission/demo-06/bio/"))
  const box = page.getByLabel("Rewritten description for Synthetic cat demo-06")
  await box.fill("This cat is fully vaccinated and ready for a quiet indoor home with patient adopters.")
  await expect(
    page.locator("li").filter({
      hasText: "Field Vaccinated: This cat is fully vaccinated and ready for a quiet indoor home with patient adopters.",
    }),
  ).toBeVisible()
  await page.getByRole("button", { name: "Check rewritten bio" }).click()
  await expect(page.getByText("The description conflicts with the demonstration record.")).toBeVisible()
  await expect(page.getByText("abuse checks passed")).toHaveCount(0)
})

test("a too-fast session does not unlock the mission", async ({ page }) => {
  await seedSavedPhoto(page)
  await page.goto(withBasePath("/arena/mission/demo-06/bio/"))
  await page.getByLabel("Rewritten description for Synthetic cat demo-06").fill(coherentBio)
  await page.getByRole("button", { name: "Check rewritten bio" }).click()
  await expect(page.getByText("timing of edits and typing", { exact: false })).toBeVisible()
  await expect(page.getByText("abuse checks passed")).toHaveCount(0)
})

test("a pasted bio does not unlock the mission", async ({ page, context }) => {
  test.setTimeout(60000)
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await seedSavedPhoto(page)
  await page.goto(withBasePath("/arena/mission/demo-06/bio/"))
  const box = page.getByLabel("Rewritten description for Synthetic cat demo-06")
  await box.click()
  await page.evaluate(async (value) => {
    await navigator.clipboard.writeText(value)
  }, coherentBio)
  await page.keyboard.press("ControlOrMeta+V")
  await expect(box).toHaveValue(coherentBio)
  await page.waitForTimeout(26000)
  await page.getByRole("button", { name: "Check rewritten bio" }).click()
  await expect(page.getByText("looks pasted rather than rewritten", { exact: false })).toBeVisible()
  await expect(page.getByText("abuse checks passed")).toHaveCount(0)
})

test("Photo Rescue save opens the Bio Rescue route", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/arena/mission/demo-06/"))
  await expect(page.locator("[data-photo-scores='ready']")).toBeVisible({ timeout: 90000 })
  await page.locator("#crop-width").fill("70")
  await page.getByRole("button", { name: "Save rescued photo" }).click()
  await page.getByRole("link", { name: "Continue to Bio Rescue" }).click()
  await expect(page).toHaveURL(/\/arena\/mission\/demo-06\/bio\/?$/)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bio Rescue")
  await expect(page.getByLabel("Rewritten description for Synthetic cat demo-06")).toBeVisible()
})

test("Bio Rescue stays closed until Photo Rescue is saved", async ({ page }) => {
  await page.goto(withBasePath("/arena/mission/demo-06/bio/"))
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bio Rescue")
  await expect(page.getByText("Complete the photo step first", { exact: false })).toBeVisible()
  await expect(page.getByLabel("Rewritten description for Synthetic cat demo-06")).toHaveCount(0)
})
