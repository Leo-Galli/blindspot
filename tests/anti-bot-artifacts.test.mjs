import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import test from "node:test"

const antiRoot = "artifacts/anti-bot"
const econRoot = "artifacts/economics"
const models = "public/models"

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex")
}

function resolveAntiPath(name) {
  if (name === "anti_bot.json") {
    return `${models}/${name}`
  }
  return `${antiRoot}/${name}`
}

function scoreAbuse(features, payload) {
  let logit = payload.intercept
  for (let i = 0; i < payload.features.length; i += 1) {
    const name = payload.features[i]
    const scale = payload.scale[i] === 0 ? 1 : payload.scale[i]
    const z = (features[name] - payload.mean[i]) / scale
    logit += payload.coef[i] * z
  }
  return 1 / (1 + Math.exp(-logit))
}

test("anti-bot and economics artefacts match the notebook manifests", () => {
  const manifest = JSON.parse(readFileSync(`${antiRoot}/anti_bot_manifest.json`, "utf8"))
  const metrics = JSON.parse(readFileSync(`${antiRoot}/anti_bot_metrics.json`, "utf8"))
  const model = JSON.parse(readFileSync(`${models}/anti_bot.json`, "utf8"))
  const reference = JSON.parse(readFileSync(`${antiRoot}/anti_bot_reference.json`, "utf8"))
  const econManifest = JSON.parse(readFileSync(`${econRoot}/unit_economics_manifest.json`, "utf8"))
  const economics = JSON.parse(readFileSync(`${econRoot}/unit_economics.json`, "utf8"))

  assert.equal(manifest.files.length, 3)
  for (const file of manifest.files) {
    const path = resolveAntiPath(file.name)
    const bytes = readFileSync(path)
    assert.equal(bytes.length, file.bytes)
    assert.equal(sha256(path), file.sha256)
  }

  assert.equal(econManifest.files.length, 1)
  const econFile = econManifest.files[0]
  const econBytes = readFileSync(`${econRoot}/${econFile.name}`)
  assert.equal(econBytes.length, econFile.bytes)
  assert.equal(sha256(`${econRoot}/${econFile.name}`), econFile.sha256)

  assert.equal(metrics.seed, 42)
  assert.equal(metrics.sessions, 1200)
  assert.equal(metrics.human_sessions, 600)
  assert.equal(metrics.abuse_sessions, 600)
  assert.equal(metrics.classifier.precision, 0.988313856427379)
  assert.equal(metrics.classifier.recall, 0.9866666666666667)
  assert.equal(metrics.classifier.pr_auc, 0.9990119094408905)
  assert.equal(metrics.combined_filter.precision, 0.9884297520661157)
  assert.equal(metrics.combined_filter.recall, 0.9966666666666667)
  assert.equal(metrics.combined_filter.pr_auc, 0.9998502036509853)
  assert.equal(metrics.json_bytes, 2385)
  assert.match(metrics.note, /synthetic/)
  assert.match(metrics.note, /not measurements of real PetFinder.my traffic/)

  assert.equal(model.model, "standard-scaler-logistic")
  assert.equal(model.features.length, 14)
  assert.equal(model.coef.length, 14)
  assert.equal(model.mean.length, 14)
  assert.equal(model.scale.length, 14)
  assert.equal(model.threshold, 0.5)
  assert.equal(model.hard_gates.phash_hamming_at_most, 2)
  assert.equal(Object.hasOwn(model, "PetID"), false)
  assert.equal(Object.hasOwn(model, "Description"), false)

  assert.equal(reference.synthetic, true)
  assert.equal(reference.predictions.length, 4)
  for (const row of reference.predictions) {
    const jsScore = scoreAbuse(row.features, model)
    assert.equal(Math.abs(jsScore - row.probability) <= 1e-12, true)
  }

  assert.equal(economics.users, 1000)
  assert.equal(economics.scenarios.length, 3)
  assert.deepEqual(
    economics.scenarios.map((row) => row.scenario),
    ["prudent", "medium", "optimistic"],
  )
  assert.equal(economics.hosting.covered_by_free_plan, true)
  assert.equal(economics.hosting.hosting_usd, 0)
  assert.equal(economics.hosting.inference_server_usd, 0)
  for (const row of economics.scenarios) {
    assert.equal(row.operating_cost_usd, 0)
    assert.equal(row.hypotheses.funds_are_simulated, true)
    assert.equal(row.hypotheses.mean_bounty_usd >= 0.5 && row.hypotheses.mean_bounty_usd <= 2, true)
    assert.equal(row.margin_usd, row.simulated_expected_funds_usd - row.operating_cost_usd)
  }
  assert.equal(economics.scenarios[0].simulated_expected_funds_usd, 100)
  assert.equal(economics.scenarios[1].simulated_expected_funds_usd, 480)
  assert.equal(economics.scenarios[2].simulated_expected_funds_usd, 1290)
  assert.match(economics.note, /simulated/)
})
