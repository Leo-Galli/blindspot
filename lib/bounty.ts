export const BOUNTY_MIN_USD = 0.5
export const BOUNTY_MAX_USD = 2
export const ANIMAL_CAP_USD = 2

export const FICTIONAL_SPONSORS = [
  { id: "harbor-bowl", name: "Harbor Bowl Circle" },
  { id: "quiet-yard", name: "Quiet Yard Fund" },
  { id: "north-path", name: "North Path Care Club" },
  { id: "lantern-step", name: "Lantern Step Desk" },
] as const

export type NeedFields = {
  Vaccinated: number
  Dewormed: number
  Sterilized: number
  Health: number
}

export type OpenNeed = {
  field: "Vaccinated" | "Dewormed" | "Sterilized" | "Health"
  destination: string
}

export type UncertainField = {
  field: "Vaccinated" | "Dewormed" | "Sterilized" | "Health"
  note: string
}

export type NeedRoute = {
  openNeeds: OpenNeed[]
  uncertain: UncertainField[]
  summary: string
}

export type BountyLedger = {
  unlockedCents: number
  lastPassAt: number
  lastGrantedCents: number
}

const NEED_DESTINATIONS = {
  Vaccinated: "vaccination support",
  Dewormed: "deworming support",
  Sterilized: "sterilization support",
  Health: "veterinary care for the recorded injury",
} as const

export function usdToCents(usd: number) {
  return Math.round(usd * 100)
}

export function centsToUsd(cents: number) {
  return cents / 100
}

export function formatUsd(usd: number) {
  return `${usd.toFixed(2)} USD`
}

export function routeNeeds(fields: NeedFields): NeedRoute {
  const openNeeds: OpenNeed[] = []
  const uncertain: UncertainField[] = []

  const ternary = [
    ["Vaccinated", fields.Vaccinated],
    ["Dewormed", fields.Dewormed],
    ["Sterilized", fields.Sterilized],
  ] as const

  for (const [field, value] of ternary) {
    if (value === 2) {
      openNeeds.push({ field, destination: NEED_DESTINATIONS[field] })
    } else if (value === 3) {
      uncertain.push({
        field,
        note: `The demonstration record is not sure about ${field}. No treatment is invented from that uncertainty.`,
      })
    }
  }

  if (fields.Health === 2 || fields.Health === 3) {
    openNeeds.push({ field: "Health", destination: NEED_DESTINATIONS.Health })
  } else if (fields.Health !== 1) {
    uncertain.push({
      field: "Health",
      note: "The demonstration record does not specify health. No treatment is invented from that gap.",
    })
  }

  const summary =
    openNeeds.length === 0
      ? "This demonstration record has no documented open need. No treatment is invented."
      : `Simulated funds are routed to documented needs: ${openNeeds
          .map((need) => `${need.field} (${need.destination})`)
          .join("; ")}.`

  return { openNeeds, uncertain, summary }
}

export function demonstrationBountyUsd(openNeedCount: number) {
  const extra = Math.min(Math.max(openNeedCount, 0), 3)
  const amount = BOUNTY_MIN_USD + extra * 0.5
  return Math.min(BOUNTY_MAX_USD, Math.max(BOUNTY_MIN_USD, amount))
}

export function sponsorForDemo(demoId: string) {
  let hash = 0
  for (const char of demoId) {
    hash = (hash + char.charCodeAt(0)) % FICTIONAL_SPONSORS.length
  }
  return FICTIONAL_SPONSORS[hash]
}

export function grantBountyCents(requestedUsd: number, alreadyUnlockedCents: number) {
  const requested = usdToCents(Math.min(BOUNTY_MAX_USD, Math.max(BOUNTY_MIN_USD, requestedUsd)))
  const remaining = Math.max(0, usdToCents(ANIMAL_CAP_USD) - alreadyUnlockedCents)
  return Math.min(requested, remaining)
}

export function applyBountyPass(
  ledger: BountyLedger,
  passAt: number,
  requestedUsd: number,
): { ledger: BountyLedger; grantedCents: number; alreadyApplied: boolean } {
  if (ledger.lastPassAt === passAt) {
    return { ledger, grantedCents: ledger.lastGrantedCents, alreadyApplied: true }
  }
  const grantedCents = grantBountyCents(requestedUsd, ledger.unlockedCents)
  return {
    ledger: {
      unlockedCents: ledger.unlockedCents + grantedCents,
      lastPassAt: passAt,
      lastGrantedCents: grantedCents,
    },
    grantedCents,
    alreadyApplied: false,
  }
}

export const EMPTY_LEDGER: BountyLedger = {
  unlockedCents: 0,
  lastPassAt: 0,
  lastGrantedCents: 0,
}
