import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import test from "node:test"
import { scoreBio } from "../lib/bio-rescue.ts"
import { checkBio } from "../lib/fact-checker.ts"

const root = "artifacts/bio-rescue"
const models = "public/models"
const coveredFields = ["Vaccinated", "Dewormed", "Sterilized", "Age", "Gender", "Health", "Fee"]
const coveredKinds = ["coherent", "invented", "contradiction"]

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex")
}

function resolveManifestPath(name) {
  if (name === "bio_rescue.json") {
    return `${models}/${name}`
  }
  return `${root}/${name}`
}

test("bio rescue public artefacts match the notebook manifest", () => {
  const manifest = JSON.parse(readFileSync(`${root}/bio_rescue_manifest.json`, "utf8"))
  const metrics = JSON.parse(readFileSync(`${root}/bio_rescue_metrics.json`, "utf8"))
  const model = JSON.parse(readFileSync(`${models}/bio_rescue.json`, "utf8"))
  const reference = JSON.parse(readFileSync(`${root}/bio_rescue_reference.json`, "utf8"))
  const suite = JSON.parse(readFileSync(`${root}/bio_rescue_fact_checker_suite.json`, "utf8"))

  assert.equal(manifest.files.length, 4)
  for (const file of manifest.files) {
    const path = resolveManifestPath(file.name)
    const bytes = readFileSync(path)
    assert.equal(bytes.length, file.bytes)
    assert.equal(sha256(path), file.sha256)
  }

  assert.equal(metrics.seed, 42)
  assert.equal(metrics.json_bytes, 72207)
  assert.equal(metrics.json_bytes < 150000, true)
  assert.equal(readFileSync(`${models}/bio_rescue.json`).length, metrics.json_bytes)
  assert.equal(metrics.ridge.rmse, 0.052321566358617594)
  assert.equal(metrics.ridge.mae, 0.03792724983450067)
  assert.equal(metrics.baseline.rmse, 0.22061936929003187)
  assert.equal(metrics.ridge_beats_baseline_rmse, true)
  assert.match(metrics.note, /not a new human rating/)
  assert.match(metrics.note, /not evidence that rewriting a description causes a faster adoption/)

  assert.equal(model.model, "tfidf-ridge")
  assert.equal(model.vocabulary.length, 1500)
  assert.equal(model.idf.length, 1500)
  assert.equal(model.coef.length, 1500)
  assert.equal(model.extra_coef.length, 2)
  assert.equal(model.tokenizer.token_pattern, "(?u)\\b\\w\\w+\\b")
  assert.equal(Object.hasOwn(model, "Description"), false)

  assert.equal(reference.synthetic, true)
  assert.equal(reference.predictions.length, 4)
  for (const row of reference.predictions) {
    const jsScore = scoreBio(row.text, model)
    assert.equal(Math.abs(jsScore - row.exported_score) <= 1e-8, true)
    assert.equal(Math.abs(row.sklearn_score - row.exported_score) <= 1e-8, true)
  }

  assert.equal(suite.synthetic, true)
  assert.deepEqual(suite.fields, coveredFields)
  const present = new Set(suite.cases.map((item) => `${item.field}:${item.kind}`))
  for (const field of coveredFields) {
    for (const kind of coveredKinds) {
      assert.equal(present.has(`${field}:${kind}`), true)
    }
  }
  for (const item of suite.cases) {
    const result = checkBio(item.text, item.fields)
    assert.equal(result.ok, item.expect_ok)
    assert.equal(result.ok, item.result_ok)
    if (!item.expect_ok) {
      assert.equal(
        result.conflicts.some((conflict) => conflict.field === item.field && conflict.sentence === item.expect_sentence),
        true,
      )
    }
  }
})
