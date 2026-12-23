import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { scoreBio, tokenizeBio } from "../lib/bio-rescue.ts"
import { checkBio, isBlankBio, isShortBio } from "../lib/fact-checker.ts"

const model = JSON.parse(readFileSync("public/models/bio_rescue.json", "utf8"))
const reference = JSON.parse(readFileSync("artifacts/bio-rescue/bio_rescue_reference.json", "utf8"))
const suite = JSON.parse(readFileSync("artifacts/bio-rescue/bio_rescue_fact_checker_suite.json", "utf8"))

test("unicode tokenization keeps accented words used by the training pattern", () => {
  assert.deepEqual(tokenizeBio("Caffe latte 10 months", model.tokenizer.token_pattern), [
    "caffe",
    "latte",
    "10",
    "months",
  ])
  assert.deepEqual(tokenizeBio("Caffè latte 10 months", model.tokenizer.token_pattern), [
    "caffè",
    "latte",
    "10",
    "months",
  ])
  assert.deepEqual(tokenizeBio("naïve coöperate", model.tokenizer.token_pattern), ["naïve", "coöperate"])
  assert.deepEqual(tokenizeBio("hello_world a b cc", model.tokenizer.token_pattern), ["hello_world", "cc"])
})

test("runtime Bio Rescue scores match the notebook reference rows", () => {
  for (const row of reference.predictions) {
    const jsScore = scoreBio(row.text, model)
    assert.equal(Math.abs(jsScore - row.exported_score) <= 1e-8, true)
  }
})

test("runtime fact-checker covers the notebook suite", () => {
  for (const item of suite.cases) {
    const result = checkBio(item.text, item.fields)
    assert.equal(result.ok, item.expect_ok)
    if (!item.expect_ok) {
      assert.equal(
        result.conflicts.some((conflict) => conflict.field === item.field && conflict.sentence === item.expect_sentence),
        true,
      )
    }
  }
})

test("blank and short bios are rejected", () => {
  assert.equal(isBlankBio("   "), true)
  assert.equal(isShortBio("Short bio."), true)
  assert.equal(
    isShortBio("This cat is 93 months old and needs a quiet indoor home with patient adopters."),
    false,
  )
})

test("a vague sentence is not treated as a contradiction", () => {
  const result = checkBio("This animal is looking for a calm home.", {
    Vaccinated: 1,
    Dewormed: 1,
    Sterilized: 1,
    Age: 24,
    Gender: 2,
    Health: 1,
    Fee: 0,
    Quantity: 1,
  })
  assert.equal(result.ok, true)
})
