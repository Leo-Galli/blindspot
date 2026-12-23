"use client"

import Link from "next/link"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import {
  SIGNAL_MESSAGES,
  bioSpamFeatures,
  evaluateAbuse,
  keystrokeStats,
  loadAntiBotModel,
  type AbuseSignal,
  type AntiBotFeatures,
  type AntiBotModel,
} from "@/lib/anti-bot"
import { loadBioRescueModel, scoreBio, type BioRescueModel } from "@/lib/bio-rescue"
import {
  feeLabel,
  genderLabel,
  healthLabel,
  ternaryLabel,
} from "@/lib/demo-catalog"
import { checkBio, isBlankBio, isShortBio, type FactFields } from "@/lib/fact-checker"
import { bioOpenedAt, markBioOpened, readPhotoMission, writeBioPass } from "@/lib/mission-session"

type BioRescueProps = {
  demoId: string
  fields: FactFields
  profileTitle: string
}

type LoadState = "loading" | "ready" | "error"

const BIO_NOTE =
  "The Bio Rescue score is a proxy trained on historical descriptions, length and recorded sentiment. It is not a new human rating and it is not evidence that rewriting a description causes a faster adoption."

function subscribePhotoMission() {
  return () => {}
}

function photoMissionSnapshot(demoId: string) {
  return readPhotoMission(demoId)?.saved ? "saved" : "missing"
}

export function BioRescue({ demoId, fields, profileTitle }: BioRescueProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastKeyAt = useRef<number | null>(null)
  const lastEditAt = useRef<number | null>(null)
  const intervals = useRef<number[]>([])
  const pasteChars = useRef(0)
  const pasteEvents = useRef(0)
  const editEvents = useRef(0)
  const maxIdleS = useRef(0)

  const photoState = useSyncExternalStore(
    subscribePhotoMission,
    () => photoMissionSnapshot(demoId),
    () => "pending",
  )
  const photoReady = photoState === "saved"
  const photoChecked = photoState !== "pending"
  const [loadState, setLoadState] = useState<LoadState>("loading")
  const [loadError, setLoadError] = useState("")
  const [bioModel, setBioModel] = useState<BioRescueModel | null>(null)
  const [antiBot, setAntiBot] = useState<AntiBotModel | null>(null)
  const [text, setText] = useState("")
  const [submitError, setSubmitError] = useState("")
  const [signals, setSignals] = useState<AbuseSignal[]>([])
  const [passed, setPassed] = useState(false)
  const score = bioModel && !isBlankBio(text) ? scoreBio(text, bioModel) : null
  const conflicts = isBlankBio(text) ? [] : checkBio(text, fields).conflicts

  useEffect(() => {
    if (photoReady) {
      markBioOpened(demoId)
    }
  }, [demoId, photoReady])

  useEffect(() => {
    let cancelled = false
    Promise.all([loadBioRescueModel(), loadAntiBotModel()])
      .then(([bio, abuse]) => {
        if (!cancelled) {
          setBioModel(bio)
          setAntiBot(abuse)
          setLoadState("ready")
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadState("error")
          setLoadError(error instanceof Error ? error.message : "The Bio Rescue models could not be loaded.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const noteEdit = () => {
    const now = Date.now()
    if (lastEditAt.current != null) {
      maxIdleS.current = Math.max(maxIdleS.current, (now - lastEditAt.current) / 1000)
    }
    lastEditAt.current = now
    editEvents.current += 1
  }

  const handleRetry = () => {
    setLoadState("loading")
    setLoadError("")
    Promise.all([loadBioRescueModel(), loadAntiBotModel()])
      .then(([bio, abuse]) => {
        setBioModel(bio)
        setAntiBot(abuse)
        setLoadState("ready")
      })
      .catch((error: unknown) => {
        setLoadState("error")
        setLoadError(error instanceof Error ? error.message : "The Bio Rescue models could not be loaded.")
      })
  }

  const handleSubmit = () => {
    setPassed(false)
    setSignals([])
    if (!photoReady) {
      setSubmitError("Complete Photo Rescue before Bio Rescue.")
      return
    }
    if (isBlankBio(text) || isShortBio(text)) {
      setSubmitError("A short, empty, or blank text is not a valid bio. Write a full description.")
      return
    }
    const fact = checkBio(text, fields)
    if (!fact.ok) {
      setSubmitError("The description conflicts with the demonstration record. The mission stays blocked.")
      return
    }
    if (!antiBot) {
      setSubmitError("The abuse filter is not ready.")
      return
    }
    const photo = readPhotoMission(demoId)
    if (!photo) {
      setSubmitError("Complete Photo Rescue before Bio Rescue.")
      return
    }
    const durationS = Math.max((Date.now() - bioOpenedAt(demoId)) / 1000, 0.001)
    const stats = keystrokeStats(intervals.current)
    const spam = bioSpamFeatures(text)
    const features: AntiBotFeatures = {
      duration_s: durationS,
      chars_per_second: text.length / durationS,
      keystroke_mean_ms: stats.keystroke_mean_ms,
      keystroke_std_ms: stats.keystroke_std_ms,
      keystroke_cv: stats.keystroke_cv,
      paste_events: pasteEvents.current,
      paste_char_ratio: Math.min(1, pasteChars.current / Math.max(text.length, 1)),
      phash_hamming: photo.phashHamming,
      duplicate_hamming: photo.duplicateHamming,
      unique_token_ratio: spam.unique_token_ratio,
      repeat_ratio: spam.repeat_ratio,
      fact_conflicts: fact.conflicts.length,
      edit_events: editEvents.current,
      max_idle_s: maxIdleS.current,
    }
    const decision = evaluateAbuse(features, antiBot)
    if (decision.blocked) {
      setSignals(decision.signals)
      setSubmitError("This session did not pass the abuse checks. The mission stays blocked.")
      return
    }
    writeBioPass({
      demoId,
      passed: true,
      passedAt: Date.now(),
      bioScore: bioModel ? scoreBio(text, bioModel) : 0,
    })
    setSubmitError("")
    setPassed(true)
  }

  if (!photoChecked) {
    return <p role="status">Checking whether Photo Rescue is complete.</p>
  }

  if (!photoReady) {
    return (
      <div className="bio-rescue">
        <p role="status">
          Bio Rescue opens after Photo Rescue is saved on this device. Complete the photo step first.
        </p>
        <p>
          <Link className="button-link" href={`/arena/mission/${demoId}`}>
            Return to Photo Rescue
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="bio-rescue">
      <p className="tool-note">
        Rewrite the description in your own words. The score updates on this
        device. The text is not sent to a server. There is no language model.
        {" "}
        {BIO_NOTE} Demonstration fields below are synthetic. They are not a
        PetFinder.my listing. The adoption fee is a demonstration value for this
        profile.
      </p>

      <div className="workbench bio-workbench">
      <section className="bio-panel" aria-labelledby="facts-heading">
        <h2 id="facts-heading">Demonstration record</h2>
        <dl className="fact-list">
          <div>
            <dt>Vaccinated</dt>
            <dd>{ternaryLabel(fields.Vaccinated)}</dd>
          </div>
          <div>
            <dt>Dewormed</dt>
            <dd>{ternaryLabel(fields.Dewormed)}</dd>
          </div>
          <div>
            <dt>Sterilized</dt>
            <dd>{ternaryLabel(fields.Sterilized)}</dd>
          </div>
          <div>
            <dt>Age</dt>
            <dd>{fields.Age} months</dd>
          </div>
          <div>
            <dt>Gender</dt>
            <dd>{genderLabel(fields.Gender)}</dd>
          </div>
          <div>
            <dt>Health</dt>
            <dd>{healthLabel(fields.Health)}</dd>
          </div>
          <div>
            <dt>Fee</dt>
            <dd>{feeLabel(fields.Fee)}</dd>
          </div>
        </dl>
      </section>

      <div className="bio-panel">
      {loadState === "loading" ? (
        <p role="status">Loading the Bio Rescue model. The score will appear when it is ready.</p>
      ) : null}
      {loadState === "error" ? (
        <div>
          <p role="alert">{loadError}</p>
          <button className="button-link" type="button" onClick={handleRetry}>
            Retry model load
          </button>
        </div>
      ) : null}

      <form
        className="bio-form"
        onSubmit={(event) => {
          event.preventDefault()
          handleSubmit()
        }}
      >
        <label htmlFor="bio-text">
          Rewritten description for {profileTitle}
          <textarea
            id="bio-text"
            ref={textareaRef}
            name="bio"
            rows={8}
            value={text}
            onChange={(event) => {
              noteEdit()
              setPassed(false)
              setSubmitError("")
              setSignals([])
              setText(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key.length !== 1 && event.key !== "Backspace" && event.key !== "Enter") {
                return
              }
              const now = Date.now()
              if (lastKeyAt.current != null) {
                intervals.current.push(now - lastKeyAt.current)
              }
              lastKeyAt.current = now
            }}
            onPaste={(event) => {
              const pasted = event.clipboardData.getData("text")
              pasteChars.current += pasted.length
              pasteEvents.current += 1
              noteEdit()
            }}
          />
        </label>
        <button className="button-link" type="submit">
          Check rewritten bio
        </button>
      </form>

      <section aria-labelledby="bio-score-heading" aria-live="polite">
        <h2 id="bio-score-heading">Bio score</h2>
        {loadState === "ready" && isBlankBio(text) ? (
          <p role="status">Write a description to see the Bio Rescue score.</p>
        ) : null}
        {score != null ? (
          <p data-bio-score={score.toFixed(4)}>
            Bio Rescue score: <strong>{score.toFixed(3)}</strong>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="fact-heading" aria-live="polite">
        <h2 id="fact-heading">Fact check</h2>
        {conflicts.length === 0 && !isBlankBio(text) ? (
          <p>No conflict with the demonstration record.</p>
        ) : null}
        {conflicts.length > 0 ? (
          <ul className="plain-list">
            {conflicts.map((conflict, index) => (
              <li key={`${conflict.field}-${index}`}>
                Field {conflict.field}: {conflict.sentence}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {submitError ? <p role="alert">{submitError}</p> : null}
      {signals.length > 0 ? (
        <ul className="plain-list" aria-label="Abuse check reasons">
          {signals.map((signal) => (
            <li key={signal}>{SIGNAL_MESSAGES[signal]}</li>
          ))}
        </ul>
      ) : null}
      {passed ? (
        <div>
          <p role="status">
            Bio Rescue and the abuse checks passed. The verified mission can open
            the simulated bounty step.
          </p>
          <p>
            <Link className="button-link" href={`/arena/mission/${demoId}/outcome`}>
              Continue to the bounty step
            </Link>
          </p>
        </div>
      ) : null}
      </div>
      </div>
    </div>
  )
}
