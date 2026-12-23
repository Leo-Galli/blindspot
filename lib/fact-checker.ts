export type FactFields = {
  Vaccinated: number
  Dewormed: number
  Sterilized: number
  Age: number
  Gender: number
  Health: number
  Fee: number
  Quantity?: number
}

export type FactConflict = {
  field: string
  sentence: string
  kind: "invented" | "contradiction"
}

export type FactCheckResult = {
  ok: boolean
  conflicts: FactConflict[]
}

const TERNARY_RULES = {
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
} as const

export function splitSentences(text: string) {
  const stripped = text == null ? "" : String(text).trim()
  if (!stripped) {
    return []
  }
  return stripped.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean)
}

function hasPattern(text: string, patterns: readonly RegExp[]) {
  return patterns.some((pattern) => pattern.test(text))
}

function ternaryClaim(sentence: string, rules: { positive: readonly RegExp[]; negative: readonly RegExp[] }) {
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

function ageClaims(sentence: string) {
  const text = sentence.toLowerCase()
  const claims: number[] = []
  for (const match of text.matchAll(/\b(\d+)\s*(?:-| )?months?(?:\s*old)?\b/g)) {
    claims.push(Number(match[1]))
  }
  for (const match of text.matchAll(/\b(\d+)\s*(?:-| )?years?(?:\s*old)?\b/g)) {
    claims.push(Number(match[1]) * 12)
  }
  for (const match of text.matchAll(/\b(\d+)\s*(?:-| )?weeks?(?:\s*old)?\b/g)) {
    const weeks = Number(match[1])
    claims.push(Math.max(1, Math.round((weeks * 7) / 30.437)))
  }
  return claims
}

function genderClaim(sentence: string, quantity: number) {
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

function healthClaim(sentence: string) {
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

function feeClaim(sentence: string) {
  const text = sentence.toLowerCase()
  if (
    hasPattern(text, [
      /\bfree adoption\b/,
      /\badoption is free\b/,
      /\bno (?:adoption )?fee\b/,
      /\bfee(?: is| of)? free\b/,
      /\bwithout (?:an? )?(?:adoption )?fee\b/,
    ])
  ) {
    return 0
  }
  const patterns = [
    /\b(?:rm|myr)\s*(\d+(?:\.\d+)?)\b/,
    /\b(\d+(?:\.\d+)?)\s*(?:rm|myr|ringgit)\b/,
    /\b(?:adoption )?fee(?: is| of|:)?\s*(?:rm|myr)?\s*(\d+(?:\.\d+)?)\b/,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return Number(match[1])
    }
  }
  return null
}

export function checkBio(text: string, fields: FactFields): FactCheckResult {
  const conflicts: FactConflict[] = []
  const quantity = Number(fields.Quantity ?? 1)
  for (const sentence of splitSentences(text)) {
    for (const [field, rules] of Object.entries(TERNARY_RULES)) {
      const claim = ternaryClaim(sentence, rules)
      if (claim == null) {
        continue
      }
      const value = Number(fields[field as keyof typeof TERNARY_RULES])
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
      const expected = ({ 1: "male", 2: "female", 3: "mixed" } as const)[gender as 1 | 2 | 3]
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

export function isBlankBio(text: string) {
  return text.trim().length === 0
}

export function isShortBio(text: string) {
  const trimmed = text.trim()
  if (!trimmed) {
    return true
  }
  const words = trimmed.split(/\s+/).filter(Boolean)
  return trimmed.length < 40 || words.length < 8
}
