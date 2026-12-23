import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

test("static export and license files are in place", () => {
  const nextConfig = readFileSync("next.config.ts", "utf8")
  const license = readFileSync("LICENSE", "utf8")
  const docsLicense = readFileSync("LICENSE-DOCUMENTATION", "utf8")
  const home = readFileSync("app/page.tsx", "utf8")

  assert.match(nextConfig, /output:\s*"export"/)
  assert.match(nextConfig, /basePath:\s*BASE_PATH/)
  assert.match(readFileSync("lib/base-path.ts", "utf8"), /NEXT_PUBLIC_BASE_PATH/)
  assert.match(readFileSync("lib/vision-model.ts", "utf8"), /withBasePath\("\/models\/pawpularity\.onnx"\)/)
  assert.match(readFileSync("lib/vision-model.ts", "utf8"), /withBasePath\("\/ort\/"\)/)
  assert.match(readFileSync("lib/bio-rescue.ts", "utf8"), /\/models\/bio_rescue\.json/)
  assert.match(readFileSync("lib/anti-bot.ts", "utf8"), /\/models\/anti_bot\.json/)
  const vercelConfig = JSON.parse(readFileSync("vercel.json", "utf8"))
  assert.equal(vercelConfig.$schema, "https://openapi.vercel.sh/vercel.json")
  assert.equal(vercelConfig.outputDirectory, "out")
  assert.equal(vercelConfig.trailingSlash, true)
  assert.equal("alias" in vercelConfig, false)
  assert.match(readFileSync("app/sitemap.ts", "utf8"), /force-static/)
  assert.match(readFileSync("app/robots.ts", "utf8"), /force-static/)
  assert.match(readFileSync("lib/site.ts", "utf8"), /https:\/\/blindspot\.another-horizon\.eu/)
  assert.match(license, /MIT License/)
  assert.match(docsLicense, /CC BY 4.0/)
  assert.match(home, /Blindspot/)
})

test("static shell routes and self-hosted fonts are present", () => {
  const routes = [
    "app/page.tsx",
    "app/arena/page.tsx",
    "app/arena/mission/[id]/page.tsx",
    "app/arena/mission/[id]/bio/page.tsx",
    "app/arena/mission/[id]/outcome/page.tsx",
    "app/flyer/page.tsx",
    "app/credits/page.tsx",
    "app/privacy/page.tsx",
  ]
  for (const route of routes) {
    assert.equal(readFileSync(route, "utf8").length > 0, true)
  }
  assert.match(readFileSync("app/credits/page.tsx", "utf8"), /CC BY-SA 4.0/)
  assert.match(readFileSync("app/layout.tsx", "utf8"), /next\/font\/local/)
  assert.match(readFileSync("package.json", "utf8"), /flatten-export-segments/)
  assert.match(readFileSync("next.config.ts", "utf8"), /trailingSlash:\s*true/)
  assert.match(readFileSync("app/arena/page.tsx", "utf8"), /observational/i)
  const catalog = JSON.parse(readFileSync("public/photos/catalog.json", "utf8"))
  assert.equal(catalog.license, "CC BY-SA 4.0")
  assert.equal(catalog.photos.length, 24)
  assert.equal(
    catalog.photos.some((photo) => photo.source_file === "Abyssinian_101.jpg"),
    false,
  )
})
