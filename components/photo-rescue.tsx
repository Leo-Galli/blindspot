"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import {
  DEFAULT_CROP,
  adjustmentsAreDefault,
  normalizeCrop,
  rasterFromCanvas,
  renderEditedPhoto,
  type CropBox,
  type PhotoAdjustments,
} from "@/lib/photo-edit"
import { readSavedHashes, rememberSavedHash, writePhotoMission } from "@/lib/mission-session"
import { hammingBits, isUnchangedPhoto, phashBits } from "@/lib/phash"
import { FLAG_NAMES, loadVisionSession, scorePhoto, type VisionScores } from "@/lib/vision-model"

type PhotoRescueProps = {
  demoId: string
  photoSrc: string
  photoAlt: string
  profileTitle: string
}

type ModelState = "loading" | "ready" | "error"

const FLAG_LABELS = FLAG_NAMES

function drawPreview(canvas: HTMLCanvasElement, edited: HTMLCanvasElement) {
  const context = canvas.getContext("2d")
  if (!context) {
    return
  }
  const width = canvas.width
  const height = canvas.height
  context.clearRect(0, 0, width, height)
  context.drawImage(edited, 0, 0, width, height)
  context.strokeStyle = "rgba(255,255,255,0.9)"
  context.lineWidth = 2
  for (let i = 1; i < 3; i += 1) {
    const x = (width * i) / 3
    const y = (height * i) / 3
    context.beginPath()
    context.moveTo(x, 0)
    context.lineTo(x, height)
    context.stroke()
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(width, y)
    context.stroke()
  }
}

export function PhotoRescue({ demoId, photoSrc, photoAlt, profileTitle }: PhotoRescueProps) {
  const previewRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const originalRasterRef = useRef<ImageData | null>(null)
  const scoreTimer = useRef<number | null>(null)
  const scoreTicket = useRef(0)

  const [modelState, setModelState] = useState<ModelState>("loading")
  const [modelError, setModelError] = useState("")
  const [photoError, setPhotoError] = useState("")
  const [photoReady, setPhotoReady] = useState(false)
  const [crop, setCrop] = useState<CropBox>(DEFAULT_CROP)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(1)
  const [scores, setScores] = useState<VisionScores | null>(null)
  const [scoreError, setScoreError] = useState("")
  const [saveMessage, setSaveMessage] = useState("")
  const [saved, setSaved] = useState(false)

  const adjustments: PhotoAdjustments = { crop, brightness, contrast }
  const cropLeft = crop.left
  const cropTop = crop.top
  const cropWidth = crop.width
  const cropHeight = crop.height

  useEffect(() => {
    let cancelled = false
    loadVisionSession()
      .then(() => {
        if (!cancelled) {
          setModelState("ready")
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setModelState("error")
          setModelError(error instanceof Error ? error.message : "The photo model could not be loaded.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const image = new Image()
    image.onload = () => {
      imageRef.current = image
      const canvas = document.createElement("canvas")
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext("2d", { willReadFrequently: true })
      if (!context) {
        setPhotoError("Canvas is not available in this browser.")
        return
      }
      context.drawImage(image, 0, 0)
      originalRasterRef.current = context.getImageData(0, 0, canvas.width, canvas.height)
      setPhotoReady(true)
    }
    image.onerror = () => {
      setPhotoError("This photograph could not be loaded.")
    }
    image.src = photoSrc
  }, [photoSrc])

  useEffect(() => {
    if (!photoReady || !imageRef.current || !previewRef.current) {
      return
    }
    const edited = renderEditedPhoto(
      imageRef.current,
      imageRef.current.naturalWidth,
      imageRef.current.naturalHeight,
      {
        crop: { left: cropLeft, top: cropTop, width: cropWidth, height: cropHeight },
        brightness,
        contrast,
      },
    )
    const preview = previewRef.current
    const maxWidth = preview.clientWidth || 640
    const scale = Math.min(1, maxWidth / edited.width)
    preview.width = Math.max(1, Math.round(edited.width * scale))
    preview.height = Math.max(1, Math.round(edited.height * scale))
    drawPreview(preview, edited)

    if (modelState !== "ready") {
      return
    }
    if (scoreTimer.current) {
      window.clearTimeout(scoreTimer.current)
    }
    const ticket = scoreTicket.current + 1
    scoreTicket.current = ticket
    scoreTimer.current = window.setTimeout(() => {
      scorePhoto(edited)
        .then((result) => {
          if (scoreTicket.current === ticket) {
            setScores(result)
            setScoreError("")
          }
        })
        .catch((error: unknown) => {
          if (scoreTicket.current === ticket) {
            setScores(null)
            setScoreError(error instanceof Error ? error.message : "The photo score could not be computed.")
          }
        })
    }, 120)
  }, [modelState, photoReady, brightness, contrast, cropLeft, cropTop, cropWidth, cropHeight])

  const handleCropChange = (key: keyof CropBox, value: number) => {
    setSaved(false)
    setSaveMessage("")
    setCrop((current) => normalizeCrop({ ...current, [key]: value }))
  }

  const handleReset = () => {
    setCrop(DEFAULT_CROP)
    setBrightness(0)
    setContrast(1)
    setSaved(false)
    setSaveMessage("")
  }

  const handleRetryModel = () => {
    setModelState("loading")
    setModelError("")
    loadVisionSession()
      .then(() => setModelState("ready"))
      .catch((error: unknown) => {
        setModelState("error")
        setModelError(error instanceof Error ? error.message : "The photo model could not be loaded.")
      })
  }

  const handleSave = () => {
    if (!imageRef.current || !originalRasterRef.current) {
      setSaveMessage("The photograph is not ready.")
      return
    }
    const edited = renderEditedPhoto(
      imageRef.current,
      imageRef.current.naturalWidth,
      imageRef.current.naturalHeight,
      adjustments,
    )
    const editedRaster = rasterFromCanvas(edited)
    if (adjustmentsAreDefault(adjustments) || isUnchangedPhoto(originalRasterRef.current, editedRaster)) {
      setSaved(false)
      setSaveMessage("This photo is unchanged. Crop it or adjust brightness or contrast before saving.")
      return
    }
    const originalHash = phashBits(originalRasterRef.current)
    const savedHash = phashBits(editedRaster)
    const previous = readSavedHashes()
    const duplicateHamming =
      previous.length === 0 ? 64 : Math.min(...previous.map((bits) => hammingBits(savedHash, bits)))
    const originalCanvas = document.createElement("canvas")
    originalCanvas.width = imageRef.current.naturalWidth
    originalCanvas.height = imageRef.current.naturalHeight
    const originalContext = originalCanvas.getContext("2d")
    if (!originalContext) {
      setSaved(false)
      setSaveMessage("Canvas is not available in this browser.")
      return
    }
    originalContext.drawImage(imageRef.current, 0, 0)
    writePhotoMission({
      demoId,
      saved: true,
      phashHamming: hammingBits(originalHash, savedHash),
      duplicateHamming,
      savedHash,
      savedAt: Date.now(),
      beforeJpeg: originalCanvas.toDataURL("image/jpeg", 0.82),
      afterJpeg: edited.toDataURL("image/jpeg", 0.82),
    })
    rememberSavedHash(savedHash)
    setSaved(true)
    setSaveMessage("Photo Rescue saved on this device. The photograph was not uploaded.")
  }

  return (
    <div className="photo-rescue">
      <p className="tool-note">
        Photo Rescue uses a real photograph. The tools only crop, and change
        brightness and contrast. They do not generate a new animal or replace
        the subject. The photograph stays on this device. It is not sent to a
        server.
      </p>

      {photoError ? <p role="alert">{photoError}</p> : null}

      <div className="workbench">
        <div className="workbench-stage">
          <div className="photo-stage">
            <canvas
              ref={previewRef}
              className="photo-canvas"
              role="img"
              aria-label={`Crop preview for ${profileTitle}. ${photoAlt} A 3 by 3 grid marks the rule of thirds.`}
            />
          </div>
          <p className="photo-help">
            The grid is a guide for the rule of thirds. You can confirm the crop
            after you see this preview.
          </p>
          <section className="score-panel" aria-labelledby="score-heading" aria-live="polite">
            <h2 id="score-heading">Photo scores</h2>
            {modelState === "loading" ? (
              <p role="status">Loading the photo model. Scores will appear when it is ready.</p>
            ) : null}
            {modelState === "error" ? (
              <div>
                <p role="alert">{modelError}</p>
                <button className="button-link" type="button" onClick={handleRetryModel}>
                  Retry model load
                </button>
              </div>
            ) : null}
            {scoreError ? <p role="alert">{scoreError}</p> : null}
            {modelState === "ready" && !scores && !scoreError ? (
              <p role="status">Scoring the current crop.</p>
            ) : null}
            {scores ? (
              <div data-photo-scores="ready">
                <p className="score-readout">
                  Pawpularity:{" "}
                  <strong data-pawpularity={scores.pawpularity.toFixed(2)}>
                    {scores.pawpularity.toFixed(2)}
                  </strong>
                </p>
                <p>
                  Browser inference time for this score: {scores.latencyMs.toFixed(1)} ms.
                  This is a local measurement, not a published model metric.
                </p>
                <ul className="flag-list">
                  {FLAG_LABELS.map((name) => (
                    <li key={name}>
                      {name}: {(scores.flags[name] * 100).toFixed(1)}%
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </div>

        <form
          className="photo-controls control-panel"
          onSubmit={(event) => {
            event.preventDefault()
            handleSave()
          }}
        >
          <fieldset>
            <legend>Crop</legend>
            <label htmlFor="crop-left">
              Crop left
              <span>{crop.left}%</span>
              <input
                id="crop-left"
                type="range"
                min={0}
                max={60}
                step={1}
                value={crop.left}
                onChange={(event) => handleCropChange("left", Number(event.target.value))}
              />
            </label>
            <label htmlFor="crop-top">
              Crop top
              <span>{crop.top}%</span>
              <input
                id="crop-top"
                type="range"
                min={0}
                max={60}
                step={1}
                value={crop.top}
                onChange={(event) => handleCropChange("top", Number(event.target.value))}
              />
            </label>
            <label htmlFor="crop-width">
              Crop width
              <span>{crop.width}%</span>
              <input
                id="crop-width"
                type="range"
                min={40}
                max={100}
                step={1}
                value={crop.width}
                onChange={(event) => handleCropChange("width", Number(event.target.value))}
              />
            </label>
            <label htmlFor="crop-height">
              Crop height
              <span>{crop.height}%</span>
              <input
                id="crop-height"
                type="range"
                min={40}
                max={100}
                step={1}
                value={crop.height}
                onChange={(event) => handleCropChange("height", Number(event.target.value))}
              />
            </label>
          </fieldset>

          <fieldset>
            <legend>Tone</legend>
            <label htmlFor="brightness">
              Brightness
              <span>{brightness}</span>
              <input
                id="brightness"
                type="range"
                min={-40}
                max={40}
                step={1}
                value={brightness}
                onChange={(event) => {
                  setSaved(false)
                  setSaveMessage("")
                  setBrightness(Number(event.target.value))
                }}
              />
            </label>
            <label htmlFor="contrast">
              Contrast
              <span>{contrast.toFixed(2)}</span>
              <input
                id="contrast"
                type="range"
                min={0.6}
                max={1.6}
                step={0.05}
                value={contrast}
                onChange={(event) => {
                  setSaved(false)
                  setSaveMessage("")
                  setContrast(Number(event.target.value))
                }}
              />
            </label>
          </fieldset>

          <div className="photo-actions">
            <button className="button-secondary" type="button" onClick={handleReset}>
              Reset photo
            </button>
            <button className="button-link" type="submit">
              Save rescued photo
            </button>
          </div>

          {saveMessage ? (
            <p role={saved ? "status" : "alert"}>{saveMessage}</p>
          ) : null}
          {saved ? (
            <p>
              <Link className="button-link" href={`/arena/mission/${demoId}/bio`}>
                Continue to Bio Rescue
              </Link>
            </p>
          ) : null}
        </form>
      </div>
    </div>
  )
}
