export type AntiBotFeatures = {
  duration_s: number
  chars_per_second: number
  keystroke_mean_ms: number
  keystroke_std_ms: number
  keystroke_cv: number
  paste_events: number
  paste_char_ratio: number
  phash_hamming: number
  duplicate_hamming: number
  unique_token_ratio: number
  repeat_ratio: number
  fact_conflicts: number
  edit_events: number
  max_idle_s: number
}

export type AntiBotModel = {
  model: string
  features: Array<keyof AntiBotFeatures>
  mean: number[]
  scale: number[]
  coef: number[]
  intercept: number
  threshold: number
  hard_gates: {
    timing_duration_s_below: number
    timing_chars_per_second_above: number
    phash_hamming_at_most: number
    duplicate_hamming_at_most: number
    paste_char_ratio_at_least: number
    repeat_ratio_at_least: number
    fact_conflicts_at_least: number
  }
  note: string
}

export type AbuseSignal = "timing" | "photo" | "paste" | "spam" | "contradiction" | "classifier"

export type AbuseDecision = {
  blocked: boolean
  signals: AbuseSignal[]
  probability: number
}

const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "")

export const ANTI_BOT_MODEL_URL = `${BASE_PATH}/models/anti_bot.json`

export const SIGNAL_MESSAGES: Record<AbuseSignal, string> = {
  timing: "The timing of edits and typing is not consistent with a human rewrite.",
  photo: "The photograph is unchanged, or it is too similar to a photo already saved on this device.",
  paste: "The description looks pasted rather than rewritten.",
  spam: "The description repeats the same wording too heavily.",
  contradiction: "The description conflicts with the demonstration record.",
  classifier: "The session pattern looks automated.",
}

const TOKEN_PATTERN = /[\p{L}\p{N}_][\p{L}\p{N}_]+/gu

let antiBotPromise: Promise<AntiBotModel> | null = null

export function loadAntiBotModel() {
  if (!antiBotPromise) {
    antiBotPromise = fetch(ANTI_BOT_MODEL_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error("The abuse filter could not be loaded.")
        }
        return response.json() as Promise<AntiBotModel>
      })
      .catch((error: unknown) => {
        antiBotPromise = null
        throw error
      })
  }
  return antiBotPromise
}

export function scoreAbuse(features: AntiBotFeatures, payload: AntiBotModel) {
  let logit = payload.intercept
  for (let i = 0; i < payload.features.length; i += 1) {
    const name = payload.features[i]
    const scale = payload.scale[i] === 0 ? 1 : payload.scale[i]
    const z = (features[name] - payload.mean[i]) / scale
    logit += payload.coef[i] * z
  }
  return 1 / (1 + Math.exp(-logit))
}

export function bioSpamFeatures(text: string) {
  const tokens = text.toLowerCase().match(TOKEN_PATTERN) ?? []
  const counts = new Map<string, number>()
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1)
  }
  const total = tokens.length
  const unique = counts.size
  let maxCount = 0
  for (const count of counts.values()) {
    if (count > maxCount) {
      maxCount = count
    }
  }
  return {
    unique_token_ratio: total === 0 ? 0 : unique / total,
    repeat_ratio: total === 0 ? 0 : maxCount / total,
  }
}

export function keystrokeStats(intervalsMs: number[]) {
  if (intervalsMs.length === 0) {
    return { keystroke_mean_ms: 0, keystroke_std_ms: 0, keystroke_cv: 0 }
  }
  const mean = intervalsMs.reduce((sum, value) => sum + value, 0) / intervalsMs.length
  const variance =
    intervalsMs.reduce((sum, value) => sum + (value - mean) ** 2, 0) / intervalsMs.length
  const std = Math.sqrt(variance)
  return {
    keystroke_mean_ms: mean,
    keystroke_std_ms: std,
    keystroke_cv: mean === 0 ? 0 : std / mean,
  }
}

export function evaluateAbuse(features: AntiBotFeatures, payload: AntiBotModel): AbuseDecision {
  const gates = payload.hard_gates
  const signals: AbuseSignal[] = []
  if (
    features.duration_s < gates.timing_duration_s_below ||
    features.chars_per_second > gates.timing_chars_per_second_above
  ) {
    signals.push("timing")
  }
  if (
    features.phash_hamming <= gates.phash_hamming_at_most ||
    features.duplicate_hamming <= gates.duplicate_hamming_at_most
  ) {
    signals.push("photo")
  }
  if (features.paste_char_ratio >= gates.paste_char_ratio_at_least) {
    signals.push("paste")
  }
  if (features.repeat_ratio >= gates.repeat_ratio_at_least) {
    signals.push("spam")
  }
  if (features.fact_conflicts >= gates.fact_conflicts_at_least) {
    signals.push("contradiction")
  }
  const probability = scoreAbuse(features, payload)
  if (probability >= payload.threshold) {
    signals.push("classifier")
  }
  return {
    blocked: signals.length > 0,
    signals,
    probability,
  }
}
