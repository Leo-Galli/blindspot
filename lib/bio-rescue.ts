export type BioRescueModel = {
  model: string
  tokenizer: {
    token_pattern: string
  }
  length_features: {
    char_cap: number
    word_cap: number
  }
  vocabulary: string[]
  idf: number[]
  coef: number[]
  extra_coef: number[]
  intercept: number
  note: string
}

const UNICODE_TOKEN = /[\p{L}\p{N}_][\p{L}\p{N}_]+/gu

export function tokenizeBio(text: string, pattern: string) {
  const raw = text == null ? "" : String(text)
  const lowered = raw.toLowerCase()
  if (pattern.startsWith("(?u)")) {
    return lowered.match(UNICODE_TOKEN) ?? []
  }
  const matcher = new RegExp(pattern, "g")
  return lowered.match(matcher) ?? []
}

export function codePointLength(text: string) {
  return Array.from(text).length
}

export function whitespaceWordCount(text: string) {
  return text.split(/\s+/).filter(Boolean).length
}

export function scoreBio(text: string, payload: BioRescueModel) {
  const raw = text == null ? "" : String(text)
  const tokens = tokenizeBio(raw, payload.tokenizer.token_pattern)
  const index = new Map(payload.vocabulary.map((term, i) => [term, i]))
  const counts = new Map<string, number>()
  for (const token of tokens) {
    if (index.has(token)) {
      counts.set(token, (counts.get(token) ?? 0) + 1)
    }
  }
  const weights: Array<[number, number]> = []
  for (const [term, count] of counts) {
    const featureIndex = index.get(term)
    if (featureIndex == null) {
      continue
    }
    weights.push([featureIndex, count * payload.idf[featureIndex]])
  }
  const norm = Math.sqrt(weights.reduce((sum, [, value]) => sum + value * value, 0))
  let score = payload.intercept
  if (norm > 0) {
    for (const [featureIndex, value] of weights) {
      score += (value / norm) * payload.coef[featureIndex]
    }
  }
  const charRatio = Math.min(codePointLength(raw) / payload.length_features.char_cap, 1)
  const wordRatio = Math.min(whitespaceWordCount(raw) / payload.length_features.word_cap, 1)
  score += payload.extra_coef[0] * charRatio
  score += payload.extra_coef[1] * wordRatio
  return score
}

const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "")

export const BIO_MODEL_URL = `${BASE_PATH}/models/bio_rescue.json`

let bioModelPromise: Promise<BioRescueModel> | null = null

export function loadBioRescueModel() {
  if (!bioModelPromise) {
    bioModelPromise = fetch(BIO_MODEL_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error("The Bio Rescue model could not be loaded.")
        }
        return response.json() as Promise<BioRescueModel>
      })
      .catch((error: unknown) => {
        bioModelPromise = null
        throw error
      })
  }
  return bioModelPromise
}
