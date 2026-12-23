import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { bioSpamFeatures, evaluateAbuse, scoreAbuse } from "../lib/anti-bot.ts"

const model = JSON.parse(readFileSync("public/models/anti_bot.json", "utf8"))
const reference = JSON.parse(readFileSync("artifacts/anti-bot/anti_bot_reference.json", "utf8"))

function humanLike(overrides = {}) {
  return {
    duration_s: 96,
    chars_per_second: 2.1,
    keystroke_mean_ms: 150,
    keystroke_std_ms: 52,
    keystroke_cv: 0.35,
    paste_events: 0,
    paste_char_ratio: 0,
    phash_hamming: 14,
    duplicate_hamming: 64,
    unique_token_ratio: 0.72,
    repeat_ratio: 0.08,
    fact_conflicts: 0,
    edit_events: 18,
    max_idle_s: 4.2,
    ...overrides,
  }
}

test("runtime anti-bot scores match the notebook reference rows", () => {
  for (const row of reference.predictions) {
    const jsScore = scoreAbuse(row.features, model)
    assert.equal(Math.abs(jsScore - row.probability) <= 1e-12, true)
  }
})

test("a human-like rewrite is not blocked", () => {
  const decision = evaluateAbuse(humanLike(), model)
  assert.equal(decision.blocked, false)
})

test("a too-fast session is blocked by the timing signal", () => {
  const decision = evaluateAbuse(humanLike({ duration_s: 8, chars_per_second: 22 }), model)
  assert.equal(decision.blocked, true)
  assert.equal(decision.signals.includes("timing"), true)
})

test("a pasted bio is blocked by the paste signal", () => {
  const decision = evaluateAbuse(humanLike({ paste_events: 1, paste_char_ratio: 0.92 }), model)
  assert.equal(decision.blocked, true)
  assert.equal(decision.signals.includes("paste"), true)
})

test("spam wording is blocked by the repeat signal", () => {
  const spam = bioSpamFeatures("adopt adopt adopt adopt adopt adopt adopt adopt")
  assert.equal(spam.repeat_ratio >= model.hard_gates.repeat_ratio_at_least, true)
  const decision = evaluateAbuse(humanLike({ unique_token_ratio: spam.unique_token_ratio, repeat_ratio: spam.repeat_ratio }), model)
  assert.equal(decision.blocked, true)
  assert.equal(decision.signals.includes("spam"), true)
})
