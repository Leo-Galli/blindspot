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
const samplePhoto = path.join("public", "photos", "demo-06.jpg")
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

const flyerDescription =
  "Small grey cat with a white chest, last seen near the canal bridge at dusk, wearing a plain collar."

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

async function waitForFlyerReady(page: Page) {
  await expect(
    page.getByText("Loading the photo model. Scores will appear when it is ready."),
  ).toBeHidden({ timeout: 90000 })
}

async function fillFlyer(page: Page) {
  await waitForFlyerReady(page)
  await page.getByLabel("Photograph of the lost dog or cat").setInputFiles(samplePhoto)
  await expect(page.getByText("Selected photograph:", { exact: false })).toBeVisible()
  await expect(page.locator("[data-photo-scores='ready']")).toBeVisible({ timeout: 90000 })
  await page.locator("#flyer-crop-width").fill("78")
  await page.getByLabel("Pet name").fill("Nori")
  await page.getByLabel("Cat", { exact: true }).check()
  await page.getByLabel("Last seen").fill("Near the canal bridge")
  await page.getByLabel("Contact line").fill("Ask at the posted neighborhood desk")
  await page.getByLabel("Lost-pet description").fill(flyerDescription)
  await expect(page.locator("[data-flyer-preview='ready']")).toBeVisible()
  await expect(page.locator("[data-text-score]")).toBeVisible()
}

test.beforeAll(() => {
  mkdirSync(screenshotDir, { recursive: true })
})

for (const viewport of viewports) {
  for (const theme of themes) {
    test(`flyer empty ${viewport.name} ${theme}`, async ({ page }) => {
      const errors = collectConsoleErrors(page)
      await applyTheme(page, theme)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const response = await page.goto(withBasePath("/flyer/"), { waitUntil: "domcontentloaded" })
      expect(response?.ok()).toBeTruthy()
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Flyer Optimizer")
      await expect(page.getByText("stay on this device", { exact: false }).first()).toBeVisible()
      await expect(page.getByText("simulated", { exact: false }).first()).toBeVisible()
      await expect(page.getByText("No photograph is selected yet", { exact: false })).toBeVisible()
      await expectNoAxeViolations(page)
      expect(errors, errors.join("\n")).toEqual([])
      await page.screenshot({
        path: path.join(screenshotDir, `flyer-empty-${viewport.name}-${theme}.png`),
        fullPage: true,
      })
    })

    test(`flyer ready ${viewport.name} ${theme}`, async ({ page }) => {
      test.setTimeout(120000)
      const errors = collectConsoleErrors(page)
      await applyTheme(page, theme)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const response = await page.goto(withBasePath("/flyer/"), { waitUntil: "domcontentloaded" })
      expect(response?.ok()).toBeTruthy()
      await fillFlyer(page)
      await expect(page.getByText("Pawpularity:", { exact: false })).toBeVisible()
      for (const name of flagNames) {
        await expect(page.getByText(`${name}:`, { exact: false })).toBeVisible()
      }
      await expect(page.getByText("100 percent", { exact: false }).first()).toBeVisible()
      await expect(page.getByLabel(/card number|expiry|security code/i)).toHaveCount(0)
      await expectNoAxeViolations(page)
      expect(errors, errors.join("\n")).toEqual([])
      await page.screenshot({
        path: path.join(screenshotDir, `flyer-ready-${viewport.name}-${theme}.png`),
        fullPage: true,
      })
    })
  }
}

test("browser ONNX smoke returns Pawpularity and 12 flags on the flyer", async ({ page }) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/flyer/"))
  await waitForFlyerReady(page)
  await page.getByLabel("Photograph of the lost dog or cat").setInputFiles(samplePhoto)
  const scores = page.locator("[data-photo-scores='ready']")
  await expect(scores).toBeVisible({ timeout: 90000 })
  const paw = await page.locator("[data-pawpularity]").getAttribute("data-pawpularity")
  expect(Number(paw)).toBeGreaterThan(0)
  await expect(scores.locator("li")).toHaveCount(12)
})

test("a non-image file is rejected with a reason", async ({ page }) => {
  await page.goto(withBasePath("/flyer/"))
  await page.getByLabel("Photograph of the lost dog or cat").setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a photograph"),
  })
  await expect(page.locator("p[role='alert']")).toContainText("not an image")
  await expect(page.locator("[data-photo-scores='ready']")).toHaveCount(0)
})

test("download stays closed until the simulated checkout, then PNG and PDF download", async ({
  page,
}) => {
  test.setTimeout(120000)
  await page.goto(withBasePath("/flyer/"))
  await fillFlyer(page)
  await page.getByRole("button", { name: "Download PNG flyer" }).click()
  await expect(page.locator("p[role='alert']")).toContainText("simulated checkout")
  await expect(page.locator("p[role='alert']")).toContainText("simulation for the demo")
  await page.getByRole("button", { name: "Confirm simulated checkout of 3.00 USD" }).click()
  await expect(page.getByText("This confirmation is simulated", { exact: false })).toBeVisible()
  await expect(page.getByText("simulated", { exact: false }).first()).toBeVisible()

  const pngPromise = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download PNG flyer" }).click()
  const png = await pngPromise
  expect(png.suggestedFilename()).toBe("lost-pet-flyer.png")
  const pngPath = await png.path()
  expect(pngPath).toBeTruthy()
  const pngBytes = readFileSync(pngPath as string)
  expect(pngBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBeTruthy()

  const pdfPromise = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download PDF flyer" }).click()
  const pdf = await pdfPromise
  expect(pdf.suggestedFilename()).toBe("lost-pet-flyer.pdf")
  const pdfPath = await pdf.path()
  expect(pdfPath).toBeTruthy()
  const pdfBytes = readFileSync(pdfPath as string)
  expect(pdfBytes.subarray(0, 5).toString("latin1")).toBe("%PDF-")
  expect(pdfBytes.toString("latin1")).toContain("/DCTDecode")
})
