import { mkdirSync } from "node:fs"
import path from "node:path"
import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { withBasePath } from "../../lib/base-path"

const routes = ["/", "/arena/", "/flyer/", "/credits/", "/privacy/"] as const
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const
const themes = ["light", "dark"] as const

const screenshotDir = path.join("test-results", "screenshots")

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

test.beforeAll(() => {
  mkdirSync(screenshotDir, { recursive: true })
})

for (const route of routes) {
  for (const viewport of viewports) {
    for (const theme of themes) {
      test(`${route} ${viewport.name} ${theme}`, async ({ page }) => {
        const errors = collectConsoleErrors(page)
        await applyTheme(page, theme)
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })
        const response = await page.goto(withBasePath(route), { waitUntil: "networkidle" })
        expect(response?.ok()).toBeTruthy()
        await expect(page.locator("html")).toHaveAttribute("lang", "en")
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
        await expect(page.getByText("simulated", { exact: false }).first()).toBeVisible()
        await expect(
          page.getByText("stay on this device", { exact: false }).first(),
        ).toBeVisible()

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
        expect(errors, errors.join("\n")).toEqual([])

        await page.evaluate(async () => {
          const step = Math.max(window.innerHeight, 1)
          for (let y = 0; y < document.body.scrollHeight; y += step) {
            window.scrollTo(0, y)
            await new Promise((resolve) => window.setTimeout(resolve, 80))
          }
          window.scrollTo(0, 0)
        })
        await page.waitForTimeout(800)

        const slug = route === "/" ? "home" : route.replaceAll("/", "")
        await page.screenshot({
          path: path.join(
            screenshotDir,
            `${slug}-${viewport.name}-${theme}.png`,
          ),
          fullPage: true,
        })
      })
    }
  }
}

test("theme choice persists across reload", async ({ page }) => {
  await page.goto(withBasePath("/"))
  const toggle = page.locator("#theme-toggle")
  await expect(toggle).toBeVisible()
  const start = await page.locator("html").getAttribute("data-theme")
  await toggle.click()
  const next = start === "dark" ? "light" : "dark"
  await expect(page.locator("html")).toHaveAttribute("data-theme", next)
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("data-theme", next)
})

test("credits page cites the verified Oxford-IIIT license", async ({ page }) => {
  await page.goto(withBasePath("/credits/"))
  await expect(page.getByRole("link", { name: "CC BY-SA 4.0" })).toBeVisible()
  await expect(page.getByText("Oxford-IIIT Pet Dataset")).toBeVisible()
  await expect(
    page.getByText("copyright remains with the original owners"),
  ).toBeVisible()
  await expect(page.getByText("PetFinder.my photos")).toBeVisible()
})

test("shell pages do not mention competition photo files", async ({ page }) => {
  for (const route of routes) {
    await page.goto(withBasePath(route))
    await expect(page.locator("body")).not.toContainText("PetID")
    await expect(page.locator("body")).not.toContainText("train_images")
  }
})
