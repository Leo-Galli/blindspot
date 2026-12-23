import { mkdirSync, readFileSync } from "node:fs"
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

async function seedCompletedMission(page: Page, demoId = "demo-06") {
  await page.addInitScript((id) => {
    const photoKey = `blindspot-photo-${id}`
    const bioKey = `blindspot-bio-pass-${id}`
    if (!sessionStorage.getItem(photoKey)) {
      sessionStorage.setItem(
        photoKey,
        JSON.stringify({
          demoId: id,
          saved: true,
          phashHamming: 14,
          duplicateHamming: 64,
          savedHash: Array.from({ length: 64 }, (_, index) => index % 2),
          savedAt: Date.now(),
        }),
      )
    }
    if (!sessionStorage.getItem(bioKey)) {
      sessionStorage.setItem(
        bioKey,
        JSON.stringify({
          demoId: id,
          passed: true,
          passedAt: 1_700_000_000_000,
          bioScore: 0.6,
        }),
      )
    }
  }, demoId)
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

async function attachAfterPhoto(page: Page, demoId = "demo-06") {
  await page.evaluate(
    async ({ id, src }) => {
      const response = await fetch(src)
      const blob = await response.blob()
      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement("canvas")
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const context = canvas.getContext("2d")
      if (!context) {
        throw new Error("Canvas is not available.")
      }
      context.drawImage(bitmap, 0, 0)
      const jpeg = canvas.toDataURL("image/jpeg", 0.82)
      const key = `blindspot-photo-${id}`
      const current = JSON.parse(sessionStorage.getItem(key) || "{}")
      current.beforeJpeg = jpeg
      current.afterJpeg = jpeg
      sessionStorage.setItem(key, JSON.stringify(current))
    },
    { id: demoId, src: withBasePath(`/photos/${demoId}.jpg`) },
  )
}

test.beforeAll(() => {
  mkdirSync(screenshotDir, { recursive: true })
})

for (const viewport of viewports) {
  for (const theme of themes) {
    test(`outcome ${viewport.name} ${theme}`, async ({ page }) => {
      const errors = collectConsoleErrors(page)
      await applyTheme(page, theme)
      await seedCompletedMission(page)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const response = await page.goto(withBasePath("/arena/mission/demo-06/outcome/"), { waitUntil: "networkidle" })
      expect(response?.ok()).toBeTruthy()
      await attachAfterPhoto(page)
      await page.reload({ waitUntil: "networkidle" })
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mission outcome")
      await expect(page.getByText("fictional sponsor", { exact: true })).toBeVisible()
      await expect(page.getByText("simulated", { exact: false }).first()).toBeVisible()
      await expect(page.locator("[data-share-card='ready']")).toBeVisible()
      await expect(page.getByLabel(/card number|expiry|security code/i)).toHaveCount(0)
      await expectNoAxeViolations(page)
      expect(errors, errors.join("\n")).toEqual([])
      await page.screenshot({
        path: path.join(screenshotDir, `outcome-demo-06-${viewport.name}-${theme}.png`),
        fullPage: true,
      })
    })
  }
}

test("the outcome route stays closed until the mission is valid", async ({ page }) => {
  await page.goto(withBasePath("/arena/mission/demo-06/outcome/"))
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mission outcome")
  await expect(page.getByText("opens after Photo Rescue", { exact: false })).toBeVisible()
  await expect(page.getByRole("button", { name: "Download PNG card" })).toHaveCount(0)
})

test("the PNG card is generated in the browser and the checkout stays simulated", async ({ page }) => {
  await seedCompletedMission(page)
  await page.goto(withBasePath("/arena/mission/demo-06/outcome/"))
  await attachAfterPhoto(page)
  await page.reload()
  await expect(page.locator("[data-share-card='ready']")).toBeVisible()
  await expect(page.getByText("Vaccinated: vaccination support")).toBeVisible()
  await expect(page.getByText("Dewormed: deworming support")).toBeVisible()
  await expect(page.getByText("Sterilized: sterilization support")).toBeVisible()
  await expect(page.getByText("Health: veterinary care for the recorded injury")).toBeVisible()
  const downloadPromise = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download PNG card" }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe("demo-06-before-after.png")
  const downloadPath = await download.path()
  expect(downloadPath).toBeTruthy()
  const bytes = readFileSync(downloadPath as string)
  expect(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBeTruthy()
  await expect(page.getByRole("heading", { name: "Simulated checkout" })).toBeVisible()
  await expect(page.locator("input[autocomplete='cc-number']")).toHaveCount(0)
  await page.getByRole("button", { name: "Confirm simulated checkout" }).click()
  await expect(page.getByText("This confirmation is simulated", { exact: false })).toBeVisible()
  await expect(page.getByText("simulated", { exact: false }).first()).toBeVisible()
})

test("a valid Photo Rescue and Bio Rescue open the outcome route", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/arena/mission/demo-06/"))
  await expect(page.locator("[data-photo-scores='ready']")).toBeVisible({ timeout: 90000 })
  await page.locator("#crop-width").fill("70")
  await page.getByRole("button", { name: "Save rescued photo" }).click()
  await page.getByRole("link", { name: "Continue to Bio Rescue" }).click()
  const box = page.getByLabel("Rewritten description for Synthetic cat demo-06")
  await box.click()
  await box.pressSequentially(coherentBio, { delay: 40 })
  await page.waitForTimeout(26000)
  await page.getByRole("button", { name: "Check rewritten bio" }).click()
  await page.getByRole("link", { name: "Continue to the bounty step" }).click()
  await expect(page).toHaveURL(/\/arena\/mission\/demo-06\/outcome\/?$/)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mission outcome")
  await expect(page.locator("[data-share-card='ready']")).toBeVisible()
  await expect(page.getByText("fictional sponsor", { exact: true })).toBeVisible()
})

test("a profile with no documented open need invents no treatment", async ({ page }) => {
  await seedCompletedMission(page, "demo-21")
  await page.goto(withBasePath("/arena/mission/demo-21/outcome/"))
  await attachAfterPhoto(page, "demo-21")
  await page.reload()
  await expect(page.getByText("no documented open need", { exact: false })).toBeVisible()
  await expect(page.getByText("This demonstration record has no documented open need. No treatment is invented.")).toBeVisible()
})
