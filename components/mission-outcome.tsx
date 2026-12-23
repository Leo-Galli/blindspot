"use client"

import Link from "next/link"
import { useEffect, useState, useSyncExternalStore } from "react"
import {
  ANIMAL_CAP_USD,
  centsToUsd,
  demonstrationBountyUsd,
  formatUsd,
  routeNeeds,
  sponsorForDemo,
  type NeedFields,
} from "@/lib/bounty"
import {
  readBioPass,
  readBountyLedger,
  readPhotoMission,
  unlockMissionBounty,
} from "@/lib/mission-session"
import {
  canvasToPngBlob,
  renderShareCard,
  shareCardAlt,
  type ShareCardInput,
} from "@/lib/share-card"

type MissionOutcomeProps = {
  demoId: string
  profileTitle: string
  photoSrc: string
  fields: NeedFields
}

const CHECKOUT_AMOUNTS = [1, 2, 5] as const

function subscribeMission() {
  return () => {}
}

function missionGate(demoId: string) {
  const photo = readPhotoMission(demoId)
  const bio = readBioPass(demoId)
  if (!photo) {
    return "photo-missing"
  }
  if (!bio) {
    return "bio-missing"
  }
  return "ready"
}

export function MissionOutcome({
  demoId,
  profileTitle,
  photoSrc,
  fields,
}: MissionOutcomeProps) {
  const gate = useSyncExternalStore(
    subscribeMission,
    () => missionGate(demoId),
    () => "pending",
  )
  const needs = routeNeeds(fields)
  const sponsor = sponsorForDemo(demoId)
  const requestedUsd = demonstrationBountyUsd(needs.openNeeds.length)

  const [grantedUsd, setGrantedUsd] = useState<number | null>(null)
  const [unlockedUsd, setUnlockedUsd] = useState(0)
  const [cardUrl, setCardUrl] = useState("")
  const [cardError, setCardError] = useState("")
  const [downloadError, setDownloadError] = useState("")
  const [downloadReady, setDownloadReady] = useState(false)
  const [checkoutAmount, setCheckoutAmount] = useState<(typeof CHECKOUT_AMOUNTS)[number]>(1)
  const [checkoutDone, setCheckoutDone] = useState(false)

  useEffect(() => {
    if (gate !== "ready") {
      return
    }
    const bio = readBioPass(demoId)
    if (!bio) {
      return
    }
    const result = unlockMissionBounty(demoId, bio.passedAt, requestedUsd)
    const ledger = readBountyLedger(demoId)
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) {
        setUnlockedUsd(centsToUsd(ledger.unlockedCents))
        setGrantedUsd(centsToUsd(result.grantedCents))
      }
    })
    return () => {
      cancelled = true
    }
  }, [demoId, gate, requestedUsd])

  useEffect(() => {
    if (gate !== "ready" || grantedUsd == null) {
      return
    }
    const photo = readPhotoMission(demoId)
    const beforeSrc = photo?.beforeJpeg || photoSrc
    const afterSrc = photo?.afterJpeg
    let objectUrl = ""
    let cancelled = false
    Promise.resolve()
      .then(async () => {
        if (!afterSrc) {
          throw new Error("The rescued photo is not stored on this device. Complete Photo Rescue again.")
        }
        const input: ShareCardInput = {
          profileTitle,
          beforeSrc,
          afterSrc,
          bountyUsd: grantedUsd,
          sponsorName: sponsor.name,
          destinationSummary: needs.summary,
        }
        const canvas = await renderShareCard(input)
        return canvasToPngBlob(canvas)
      })
      .then((blob) => {
        if (cancelled) {
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setCardUrl(objectUrl)
        setCardError("")
        setDownloadReady(true)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDownloadReady(false)
          setCardUrl("")
          setCardError(error instanceof Error ? error.message : "The PNG card could not be created.")
        }
      })
    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [demoId, gate, grantedUsd, needs.summary, photoSrc, profileTitle, sponsor.name])

  const handleDownload = () => {
    setDownloadError("")
    if (!cardUrl) {
      setDownloadError("The PNG card is not ready. No file was downloaded.")
      return
    }
    try {
      const link = document.createElement("a")
      link.href = cardUrl
      link.download = `${demoId}-before-after.png`
      link.click()
    } catch {
      setDownloadError("The PNG download failed. No file was presented as complete.")
    }
  }

  if (gate === "pending") {
    return <p role="status">Checking whether the mission is complete.</p>
  }

  if (gate === "photo-missing") {
    return (
      <div className="mission-outcome">
        <p role="status">
          The bounty step opens after Photo Rescue is saved on this device.
        </p>
        <p>
          <Link className="button-link" href={`/arena/mission/${demoId}`}>
            Return to Photo Rescue
          </Link>
        </p>
      </div>
    )
  }

  if (gate === "bio-missing") {
    return (
      <div className="mission-outcome">
        <p role="status">
          The bounty step opens after Bio Rescue and the abuse checks pass.
        </p>
        <p>
          <Link className="button-link" href={`/arena/mission/${demoId}/bio`}>
            Return to Bio Rescue
          </Link>
        </p>
      </div>
    )
  }

  const cardInput: ShareCardInput = {
    profileTitle,
    beforeSrc: photoSrc,
    afterSrc: photoSrc,
    bountyUsd: grantedUsd ?? 0,
    sponsorName: sponsor.name,
    destinationSummary: needs.summary,
  }

  return (
    <div className="mission-outcome">
      <p>
        A verified upgrade can unlock a demonstration micro-bounty between 0.50
        and 2.00 USD, with a cap of {formatUsd(ANIMAL_CAP_USD)} for this animal.
        The amount is simulated. It is not a completed transfer to PetFinder.my
        or to a shelter.
      </p>
      <p>
        The demonstration allocation is 0.50 USD for a verified pass, plus 0.50
        USD for each documented open need, up to 2.00 USD. That rule is a demo
        label, not a measured fundraising result.
      </p>

      <div className="workbench">
      <section className="outcome-panel" aria-labelledby="bounty-heading">
        <h2 id="bounty-heading">Simulated bounty</h2>
        <p>
          Sponsor: {sponsor.name}. Label: <strong>fictional sponsor</strong>.
        </p>
        {grantedUsd == null ? (
          <p role="status">Preparing the simulated bounty.</p>
        ) : grantedUsd > 0 ? (
          <p>
            Simulated bounty unlocked: <strong>{formatUsd(grantedUsd)}</strong>.
            Amount already counted for this animal: {formatUsd(unlockedUsd)} of{" "}
            {formatUsd(ANIMAL_CAP_USD)}.
          </p>
        ) : (
          <p role="status">
            This animal has already reached the {formatUsd(ANIMAL_CAP_USD)} simulated
            cap. No additional bounty is unlocked.
          </p>
        )}
        <p>
          Destination declared for this simulation: PetFinder.my and shelters,
          following the documented needs below.
        </p>
      </section>

      <section className="outcome-panel" aria-labelledby="needs-heading">
        <h2 id="needs-heading">Need routing</h2>
        <p>{needs.summary}</p>
        {needs.openNeeds.length > 0 ? (
          <ul className="plain-list">
            {needs.openNeeds.map((need) => (
              <li key={need.field}>
                {need.field}: {need.destination}
              </li>
            ))}
          </ul>
        ) : null}
        {needs.uncertain.length > 0 ? (
          <ul className="plain-list">
            {needs.uncertain.map((item) => (
              <li key={item.field}>{item.note}</li>
            ))}
          </ul>
        ) : null}
      </section>
      </div>

      <section aria-labelledby="card-heading">
        <h2 id="card-heading">Before and after card</h2>
        <p>
          The PNG is drawn in this browser. Photos stay on this device. The card
          says that photos and amounts are demonstration values and that the
          payment is simulated.
        </p>
        {cardError ? <p role="alert">{cardError}</p> : null}
        {cardUrl ? (
          // The card is generated locally as a blob URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="share-card-preview"
            src={cardUrl}
            alt={shareCardAlt({
              ...cardInput,
              bountyUsd: grantedUsd ?? 0,
            })}
            data-share-card="ready"
          />
        ) : !cardError ? (
          <p role="status">Drawing the before and after card.</p>
        ) : null}
        <p>
          <button className="button-link" type="button" onClick={handleDownload} disabled={!downloadReady}>
            Download PNG card
          </button>
        </p>
        {downloadError ? <p role="alert">{downloadError}</p> : null}
      </section>

      <section className="outcome-panel" aria-labelledby="checkout-heading">
        <h2 id="checkout-heading">Simulated checkout</h2>
        <p>
          This checkout is <strong>simulated</strong>. It does not ask for a
          card number, expiry date, or security code. No real payment is made.
        </p>
        {!checkoutDone ? (
          <form
            className="checkout-form"
            onSubmit={(event) => {
              event.preventDefault()
              setCheckoutDone(true)
            }}
          >
            <fieldset>
              <legend>Simulated donation amount</legend>
              {CHECKOUT_AMOUNTS.map((amount) => (
                <label key={amount} htmlFor={`checkout-${amount}`}>
                  <input
                    id={`checkout-${amount}`}
                    type="radio"
                    name="checkout-amount"
                    value={amount}
                    checked={checkoutAmount === amount}
                    onChange={() => setCheckoutAmount(amount)}
                  />
                  {formatUsd(amount)} simulated
                </label>
              ))}
            </fieldset>
            <button className="button-link" type="submit">
              Confirm simulated checkout
            </button>
          </form>
        ) : (
          <p role="status">
            Simulated checkout confirmed for {formatUsd(checkoutAmount)}. This
            confirmation is simulated. No charge was made and no card data was
            collected.
          </p>
        )}
      </section>
    </div>
  )
}
