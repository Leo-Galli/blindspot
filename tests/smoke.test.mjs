import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

test("static export and license files are in place", () => {
  const nextConfig = readFileSync("next.config.ts", "utf8")
  const license = readFileSync("LICENSE", "utf8")
  const docsLicense = readFileSync("LICENSE-DOCUMENTATION", "utf8")
  const home = readFileSync("app/page.tsx", "utf8")

  assert.match(nextConfig, /output:\s*"export"/)
  assert.match(license, /MIT License/)
  assert.match(docsLicense, /CC BY 4.0/)
  assert.match(home, /Blindspot/)
})
