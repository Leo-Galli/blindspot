import assert from "node:assert/strict"
import test from "node:test"
import {
  ANIMAL_CAP_USD,
  BOUNTY_MAX_USD,
  BOUNTY_MIN_USD,
  EMPTY_LEDGER,
  FICTIONAL_SPONSORS,
  applyBountyPass,
  demonstrationBountyUsd,
  grantBountyCents,
  routeNeeds,
  sponsorForDemo,
} from "../lib/bounty.ts"
import { shareCardLines } from "../lib/share-card.ts"

test("need routing follows documented fields and invents no treatment", () => {
  const open = routeNeeds({ Vaccinated: 2, Dewormed: 2, Sterilized: 2, Health: 2 })
  assert.deepEqual(
    open.openNeeds.map((need) => need.field),
    ["Vaccinated", "Dewormed", "Sterilized", "Health"],
  )
  assert.match(open.summary, /documented needs/)

  const none = routeNeeds({ Vaccinated: 1, Dewormed: 1, Sterilized: 1, Health: 1 })
  assert.equal(none.openNeeds.length, 0)
  assert.match(none.summary, /no documented open need/)
  assert.match(none.summary, /No treatment is invented/)

  const unsure = routeNeeds({ Vaccinated: 3, Dewormed: 1, Sterilized: 3, Health: 1 })
  assert.equal(unsure.openNeeds.length, 0)
  assert.equal(unsure.uncertain.length, 2)
  assert.match(unsure.uncertain[0].note, /No treatment is invented/)
})

test("demonstration bounty stays inside 0.50 to 2.00 USD and the animal cap", () => {
  assert.equal(demonstrationBountyUsd(0), BOUNTY_MIN_USD)
  assert.equal(demonstrationBountyUsd(1), 1)
  assert.equal(demonstrationBountyUsd(2), 1.5)
  assert.equal(demonstrationBountyUsd(3), BOUNTY_MAX_USD)
  assert.equal(demonstrationBountyUsd(4), BOUNTY_MAX_USD)
  assert.equal(grantBountyCents(2, 0), 200)
  assert.equal(grantBountyCents(2, 150), 50)
  assert.equal(grantBountyCents(2, 200), 0)
  assert.equal(ANIMAL_CAP_USD, 2)
})

test("a repeated pass does not unlock the bounty twice", () => {
  const first = applyBountyPass(EMPTY_LEDGER, 1000, 2)
  assert.equal(first.grantedCents, 200)
  assert.equal(first.ledger.unlockedCents, 200)
  const again = applyBountyPass(first.ledger, 1000, 2)
  assert.equal(again.alreadyApplied, true)
  assert.equal(again.grantedCents, 200)
  assert.equal(again.ledger.unlockedCents, 200)
  const later = applyBountyPass(first.ledger, 2000, 2)
  assert.equal(later.grantedCents, 0)
  assert.equal(later.ledger.unlockedCents, 200)
})

test("sponsors are fictional and the share card states simulated payment", () => {
  const names = FICTIONAL_SPONSORS.map((sponsor) => sponsor.name)
  assert.equal(new Set(names).size, names.length)
  for (const name of names) {
    assert.doesNotMatch(name, /petfinder|purina|pedigree|whiskas|royal canin/i)
  }
  const sponsor = sponsorForDemo("demo-06")
  assert.equal(names.includes(sponsor.name), true)
  const lines = shareCardLines({
    profileTitle: "Synthetic cat demo-06",
    beforeSrc: "/photos/demo-06.jpg",
    afterSrc: "/photos/demo-06.jpg",
    bountyUsd: 2,
    sponsorName: sponsor.name,
    destinationSummary: "Simulated funds are routed to documented needs.",
  })
  assert.equal(lines.some((line) => /simulated/i.test(line)), true)
  assert.equal(lines.some((line) => /fictional sponsor/i.test(line)), true)
  assert.equal(lines.some((line) => /CC BY-SA 4.0/.test(line)), true)
})
