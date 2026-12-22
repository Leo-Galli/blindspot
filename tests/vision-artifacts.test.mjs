import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import test from "node:test"

const root = "artifacts/vision"
const models = "public/models"

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex")
}

function resolveManifestPath(name) {
  if (name === "pawpularity.onnx" || name === "pawpularity.json") {
    return `${models}/${name}`
  }
  return `${root}/${name}`
}

test("vision public artefacts match the notebook manifest", () => {
  const manifest = JSON.parse(readFileSync(`${root}/pawpularity_manifest.json`, "utf8"))
  const metrics = JSON.parse(readFileSync(`${root}/pawpularity_metrics.json`, "utf8"))
  const reference = JSON.parse(readFileSync(`${root}/pawpularity_reference.json`, "utf8"))

  assert.equal(manifest.files.length, 8)
  for (const file of manifest.files) {
    const path = resolveManifestPath(file.name)
    const bytes = readFileSync(path)
    assert.equal(bytes.length, file.bytes)
    assert.equal(sha256(path), file.sha256)
  }

  assert.equal(metrics.seed, 42)
  assert.equal(metrics.backbone, "mobilenetv3_small_100")
  assert.equal(typeof metrics.validation.rmse, "number")
  assert.equal(typeof metrics.validation.mae, "number")
  assert.equal(metrics.onnx_bytes, 3403658)
  assert.equal(metrics.onnx_mib >= 3 && metrics.onnx_mib <= 5, true)
  assert.equal(metrics.precision, "float16")
  assert.match(metrics.observational_note, /not a causal/)

  assert.equal(reference.synthetic, true)
  assert.equal(reference.predictions.length, 4)
  for (const item of reference.predictions) {
    assert.match(item.input, /^synthetic_\d\d\.png$/)
    assert.equal(typeof item.pawpularity, "number")
    assert.equal(Object.keys(item.flags).length, 12)
  }
})