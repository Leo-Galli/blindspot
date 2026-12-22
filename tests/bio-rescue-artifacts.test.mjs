import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import test from "node:test"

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

function tokenize(text, pattern) {
  const unicode = pattern.startsWith("(?u)")
  const source = unicode ? pattern.slice(4) : pattern
  const matcher = new RegExp(source, unicode ? "gu" : "g")
  return String(text).toLowerCase().match(matcher) ?? []
}

function scoreBio(text, payload) {
  const raw = text == null ? "" : String(text)
  const tokens = tokenize(raw, payload.tokenizer.token_pattern)
  const index = new Map(payload.vocabulary.map((term, i) => [term, i]))
  const counts = new Map()
  for (const token of tokens) {
    if (index.has(token)) {
      counts.set(token, (counts.get(token) ?? 0) + 1)
    }
  }
  const weights = []
  for (const [term, count] of counts) {
    const featureIndex = index.get(term)
    weights.push([featureIndex, count * payload.idf[featureIndex]])
  }
  const norm = Math.sqrt(weights.reduce((sum, [, value]) => sum + value * value, 0))
  let score = payload.intercept
  if (norm > 0) {
    for (const [featureIndex, value] of weights) {
      score += (value / norm) * payload.coef[featureIndex]
    }
  }
  const words = raw.split(/\s+/).filter(Boolean)
  const charRatio = Math.min(raw.length / payload.length_features.char_cap, 1)
  const wordRatio = Math.min(words.length / payload.length_features.word_cap, 1)
  score += payload.extra_coef[0] * charRatio
  score += payload.extra_coef[1] * wordRatio
  return score
}

function splitSentences(text) {
  const stripped = text == null ? "" : String(text).trim()
  if (!stripped) {
    return []
  }
  return stripped.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean)
}

function hasPattern(text, patterns) {
  return patterns.some((pattern) => pattern.test(text))
}

const ternaryRules = {
  Vaccinated: {
    positive: [/\bvaccinated\b/, /\bvaccination\b/, /\bvaccinations\b/, /\bvaccines?\b/],
    negative: [/\bunvaccinated\b/, /\bnot vaccinated\b/, /\bnot yet vaccinated\b/, /\bnever vaccinated\b/, /\bno vaccinations?\b/],
  },
  Dewormed: {
    positive: [/\bdewormed\b/, /\bdeworming\b/, /\bdeworm\b/],
    negative: [/\bnot dewormed\b/, /\bnot yet dewormed\b/, /\bnever dewormed\b/, /\bno deworming\b/],
  },
  Sterilized: {
    positive: [/\bsterilized\b/, /\bsterilised\b/, /\bneutered\b/, /\bspayed\b/, /\bspay\b/, /\bneuter\b/],
    negative: [/\bnot sterilized\b/, /\bnot sterilised\b/, /\bnot neutered\b/, /\bnot spayed\b/, /\bintact\b/, /\bunneutered\b/, /\bunspayed\b/],
  },
}

function ternaryClaim(sentence, rules) {
  const text = sentence.toLowerCase()
  const negative = hasPattern(text, rules.negative)
  const positive = !negative && hasPattern(text, rules.positive)
  if (negative) {
    return "no"
  }
  if (positive) {
    return "yes"
  }
  return null
}

function ageClaims(sentence) {
  const text = sentence.toLowerCase()
  const claims = []
  for (const match of text.matchAll(/\b(\d+)\s*(?:-| )?months?(?:\s*old)?\b/g)) {
    claims.push(Number(match[1]))
  }
  for (const match of text.matchAll(/\b(\d+)\s*(?:-| )?years?(?:\s*old)?\b/g)) {
    claims.push(Number(match[1]) * 12)
  }
  for (const match of text.matchAll(/\b(\d+)\s*(?:-| )?weeks?(?:\s*old)?\b/g)) {
    const weeks = Number(match[1])
    claims.push(Math.max(1, Math.round(weeks * 7 / 30.437)))
  }
  return claims
}

function genderClaim(sentence, quantity) {
  const text = sentence.toLowerCase()
  let male = hasPattern(text, [/\bmale\b/, /\bboy\b/])
  let female = hasPattern(text, [/\bfemale\b/, /\bgirl\b/])
  if (Number(quantity) === 1) {
    male = male || hasPattern(text, [/\bhe\b/, /\bhim\b/, /\bhis\b/])
    female = female || hasPattern(text, [/\bshe\b/, /\bher\b/, /\bhers\b/])
  }
  if (male && !female) {
    return "male"
  }
  if (female && !male) {
    return "female"
  }
  if (male && female) {
    return "mixed"
  }
  return null
}

function healthClaim(sentence) {
  const text = sentence.toLowerCase()
  if (hasPattern(text, [/\bserious(?:ly)? injur/, /\bcritical condition\b/, /\bsevere injury\b/])) {
    return "serious"
  }
  if (hasPattern(text, [/\bnot healthy\b/, /\bunhealthy\b/, /\binjured\b/, /\binjury\b/, /\bwounded\b/])) {
    return "injured"
  }
  if (hasPattern(text, [/\bhealthy\b/, /\bin good health\b/])) {
    return "healthy"
  }
  return null
}

function feeClaim(sentence) {
  const text = sentence.toLowerCase()
  if (hasPattern(text, [/\bfree adoption\b/, /\badoption is free\b/, /\bno (?:adoption )?fee\b/, /\bfee(?: is| of)? free\b/, /\bwithout (?:an? )?(?:adoption )?fee\b/])) {
    return 0
  }
  const patterns = [/\b(?:rm|myr)\s*(\d+(?:\.\d+)?)\b/, /\b(\d+(?:\.\d+)?)\s*(?:rm|myr|ringgit)\b/, /\b(?:adoption )?fee(?: is| of|:)?\s*(?:rm|myr)?\s*(\d+(?:\.\d+)?)\b/]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return Number(match[1])
    }
  }
  return null
}

function checkBio(text, fields) {
  const conflicts = []
  const quantity = Number(fields.Quantity ?? 1)
  for (const sentence of splitSentences(text)) {
    for (const [field, rules] of Object.entries(ternaryRules)) {
      const claim = ternaryClaim(sentence, rules)
      if (claim == null) {
        continue
      }
      const value = Number(fields[field])
      if (value === 1 && claim === "no") {
        conflicts.push({ field, sentence, kind: "contradiction" })
      } else if (value === 2 && claim === "yes") {
        conflicts.push({ field, sentence, kind: "invented" })
      } else if (value === 3) {
        conflicts.push({ field, sentence, kind: "invented" })
      }
    }
    for (const claimedAge of ageClaims(sentence)) {
      if (claimedAge !== Number(fields.Age)) {
        conflicts.push({ field: "Age", sentence, kind: "contradiction" })
      }
    }
    const claimedGender = genderClaim(sentence, quantity)
    if (claimedGender != null) {
      const gender = Number(fields.Gender)
      const expected = { 1: "male", 2: "female", 3: "mixed" }[gender]
      if (claimedGender !== expected) {
        conflicts.push({ field: "Gender", sentence, kind: gender === 3 ? "invented" : "contradiction" })
      }
    }
    const claimedHealth = healthClaim(sentence)
    if (claimedHealth != null) {
      const health = Number(fields.Health)
      if (health === 0) {
        conflicts.push({ field: "Health", sentence, kind: "invented" })
      } else if (health === 1 && claimedHealth !== "healthy") {
        conflicts.push({ field: "Health", sentence, kind: "contradiction" })
      } else if (health === 2 && claimedHealth !== "injured") {
        conflicts.push({ field: "Health", sentence, kind: "contradiction" })
      } else if (health === 3 && claimedHealth !== "serious") {
        conflicts.push({ field: "Health", sentence, kind: "contradiction" })
      }
    }
    const claimedFee = feeClaim(sentence)
    if (claimedFee != null) {
      const fee = Number(fields.Fee)
      if (Math.abs(claimedFee - fee) > 0.01) {
        conflicts.push({ field: "Fee", sentence, kind: fee === 0 ? "invented" : "contradiction" })
      }
    }
  }
  return { ok: conflicts.length === 0, conflicts }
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
