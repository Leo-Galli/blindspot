import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import test from "node:test"

const root = "artifacts/visibility-debt"
const forbidden = ["PetID", "RescuerID", "Description", "Name"]

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex")
}

test("visibility debt public artefacts match the notebook manifest", () => {
  const manifest = JSON.parse(readFileSync(`${root}/visibility_debt_manifest.json`, "utf8"))
  const metrics = JSON.parse(readFileSync(`${root}/visibility_debt_metrics.json`, "utf8"))
  const demo = JSON.parse(readFileSync(`${root}/visibility_debt_demo_synthetic.json`, "utf8"))

  assert.equal(manifest.files.length, 2)
  for (const file of manifest.files) {
    const path = `${root}/${file.name}`
    const bytes = readFileSync(path)
    assert.equal(bytes.length, file.bytes)
    assert.equal(sha256(path), file.sha256)
  }

  assert.equal(metrics.seed, 42)
  assert.equal(metrics.n_splits, 5)
  assert.equal(metrics.group_column, "RescuerID")
  assert.equal(typeof metrics.baseline.auc, "number")
  assert.equal(typeof metrics.full.auc, "number")
  assert.equal(typeof metrics.baseline.logloss, "number")
  assert.equal(typeof metrics.full.logloss, "number")
  assert.equal(typeof metrics.baseline.qwk, "number")
  assert.equal(typeof metrics.full.qwk, "number")
  assert.match(metrics.observational_note, /observational estimate/)
  assert.match(metrics.qwk_definition, /AdoptionSpeed/)

  assert.equal(demo.synthetic, true)
  assert.equal(demo.profiles.length, 24)
  assert.match(demo.observational_note, /observational estimate/)
  for (const profile of demo.profiles) {
    assert.equal(profile.synthetic, true)
    assert.equal(typeof profile.visibility_debt, "number")
    for (const key of forbidden) {
      assert.equal(Object.hasOwn(profile, key), false)
    }
  }
})
