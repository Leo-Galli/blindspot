"use client"

import { useEffect, useRef, useState } from "react"
import {
  DEFAULT_CROP,
  normalizeCrop,
  renderEditedPhoto,
  type CropBox,
} from "@/lib/photo-edit"
import { loadBioRescueModel, scoreBio, type BioRescueModel } from "@/lib/bio-rescue"
import {
  EMPTY_FLYER_FIELDS,
  FLYER_PRICE_USD,
  downloadBlockReason,
  flyerFieldErrors,
  formatFlyerUsd,
  photoFileError,
  type FlyerFields,
} from "@/lib/flyer"
import {
  canvasToJpegBytes,
  canvasToPngBlob,
  flyerCardAlt,
  renderFlyerCard,
} from "@/lib/flyer-card"
import { jpegBytesToPdf, pdfBlob } from "@/lib/flyer-pdf"
import { FLAG_NAMES, loadVisionSession, scorePhoto, type VisionScores } from "@/lib/vision-model"

type ModelState = "loading" | "ready" | "error"

const TEXT_NOTE =
  "The text score is the Bio Rescue proxy trained on historical descriptions, length and recorded sentiment. It is not a new human rating of a lost-pet notice, and it is not evidence that a clearer flyer causes a pet to be found."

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

function triggerDownload(url: string, filename: string) {
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
}

export function FlyerOptimizer() {
  const previewRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const photoUrlRef = useRef("")
  const editedUrlRef = useRef("")
  const scoreTimer = useRef<number | null>(null)
  const scoreTicket = useRef(0)

  const [modelState, setModelState] = useState<ModelState>("loading")
  const [modelError, setModelError] = useState("")
  const [textModel, setTextModel] = useState<BioRescueModel | null>(null)
  const [textModelError, setTextModelError] = useState("")
  const [photoError, setPhotoError] = useState("")
  const [photoReady, setPhotoReady] = useState(false)
  const [photoName, setPhotoName] = useState("")
  const [crop, setCrop] = useState<CropBox>(DEFAULT_CROP)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(1)
  const [scores, setScores] = useState<VisionScores | null>(null)
  const [scoreError, setScoreError] = useState("")
  const [fields, setFields] = useState<FlyerFields>(EMPTY_FLYER_FIELDS)
  const [editedSrc, setEditedSrc] = useState("")
  const [flyerUrl, setFlyerUrl] = useState("")
  const [flyerError, setFlyerError] = useState("")
  const [checkoutConfirmed, setCheckoutConfirmed] = useState(false)
  const [downloadError, setDownloadError] = useState("")
  const [fieldAttempt, setFieldAttempt] = useState(false)

  const cropLeft = crop.left
  const cropTop = crop.top
  const cropWidth = crop.width
  const cropHeight = crop.height
  const textScore =
    textModel && fields.description.trim() ? scoreBio(fields.description, textModel) : null
  const fieldErrors = fieldAttempt ? flyerFieldErrors(fields) : []
  const blockReason = downloadBlockReason({
    checkoutConfirmed,
    hasPhoto: photoReady,
    fields,
  })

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
    loadBioRescueModel()
      .then((model) => {
        if (!cancelled) {
          setTextModel(model)
          setTextModelError("")
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setTextModelError(
            error instanceof Error ? error.message : "The text model could not be loaded.",
          )
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      if (photoUrlRef.current) {
        URL.revokeObjectURL(photoUrlRef.current)
      }
      if (editedUrlRef.current) {
        URL.revokeObjectURL(editedUrlRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!photoReady || !imageRef.current) {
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
    if (preview) {
      const maxWidth = preview.clientWidth || 640
      const scale = Math.min(1, maxWidth / edited.width)
      preview.width = Math.max(1, Math.round(edited.width * scale))
      preview.height = Math.max(1, Math.round(edited.height * scale))
      drawPreview(preview, edited)
    }

    edited.toBlob((blob) => {
      if (!blob) {
        return
      }
      if (editedUrlRef.current) {
        URL.revokeObjectURL(editedUrlRef.current)
      }
      const nextUrl = URL.createObjectURL(blob)
      editedUrlRef.current = nextUrl
      setEditedSrc(nextUrl)
    }, "image/jpeg", 0.9)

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

  useEffect(() => {
    if (!photoReady || !editedSrc || flyerFieldErrors(fields).length > 0) {
      return
    }
    let objectUrl = ""
    let cancelled = false
    renderFlyerCard({ ...fields, photoSrc: editedSrc })
      .then((canvas) => canvasToPngBlob(canvas))
      .then((blob) => {
        if (cancelled) {
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setFlyerUrl(objectUrl)
        setFlyerError("")
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setFlyerUrl("")
          setFlyerError(error instanceof Error ? error.message : "The flyer preview could not be drawn.")
        }
      })
    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [editedSrc, fields, photoReady])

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

  const handleRetryTextModel = () => {
    setTextModelError("")
    loadBioRescueModel()
      .then((model) => {
        setTextModel(model)
        setTextModelError("")
      })
      .catch((error: unknown) => {
        setTextModelError(error instanceof Error ? error.message : "The text model could not be loaded.")
      })
  }

  const resetPhotoState = () => {
    imageRef.current = null
    setPhotoReady(false)
    setPhotoName("")
    setCrop(DEFAULT_CROP)
    setBrightness(0)
    setContrast(1)
    setScores(null)
    setScoreError("")
    setEditedSrc("")
    setFlyerUrl("")
    setFlyerError("")
    setCheckoutConfirmed(false)
    setDownloadError("")
  }

  const handlePhotoChange = (fileList: FileList | null) => {
    setPhotoError("")
    setDownloadError("")
    const file = fileList?.[0]
    if (!file) {
      resetPhotoState()
      return
    }
    const fileError = photoFileError(file)
    if (fileError) {
      resetPhotoState()
      setPhotoError(fileError)
      return
    }
    if (photoUrlRef.current) {
      URL.revokeObjectURL(photoUrlRef.current)
    }
    const objectUrl = URL.createObjectURL(file)
    photoUrlRef.current = objectUrl
    const image = new Image()
    image.onload = () => {
      imageRef.current = image
      setPhotoReady(true)
      setPhotoName(file.name)
      setCrop(DEFAULT_CROP)
      setBrightness(0)
      setContrast(1)
      setCheckoutConfirmed(false)
    }
    image.onerror = () => {
      resetPhotoState()
      setPhotoError("This photograph could not be read. Choose a JPEG, PNG, or WebP image.")
    }
    image.src = objectUrl
  }

  useEffect(() => {
    const files = fileInputRef.current?.files
    if (files && files.length > 0) {
      handlePhotoChange(files)
    }
    // Recover a file chosen before hydration. Later changes use onChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCropChange = (key: keyof CropBox, value: number) => {
    setCrop((current) => normalizeCrop({ ...current, [key]: value }))
  }

  const handleField = <K extends keyof FlyerFields>(key: K, value: FlyerFields[K]) => {
    setDownloadError("")
    setFields((current) => ({ ...current, [key]: value }))
  }

  const handleDownload = async (kind: "png" | "pdf") => {
    setDownloadError("")
    setFieldAttempt(true)
    const reason = downloadBlockReason({
      checkoutConfirmed,
      hasPhoto: photoReady,
      fields,
    })
    if (reason) {
      setDownloadError(reason)
      return
    }
    if (!editedSrc) {
      setDownloadError("The edited photograph is not ready. No file was downloaded.")
      return
    }
    try {
      const canvas = await renderFlyerCard({ ...fields, photoSrc: editedSrc })
      if (kind === "png") {
        const blob = await canvasToPngBlob(canvas)
        const url = URL.createObjectURL(blob)
        triggerDownload(url, "lost-pet-flyer.png")
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        return
      }
      const jpeg = await canvasToJpegBytes(canvas)
      const pdf = pdfBlob(jpegBytesToPdf(jpeg, canvas.width, canvas.height))
      const url = URL.createObjectURL(pdf)
      triggerDownload(url, "lost-pet-flyer.pdf")
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error: unknown) {
      setDownloadError(
        error instanceof Error
          ? `${error.message} No file was presented as complete.`
          : "The flyer download failed. No file was presented as complete.",
      )
    }
  }

  return (
    <div className="flyer-optimizer">
      <p className="tool-note">
        Channel B is a demonstration premium tool for a lost dog or cat. The
        price is {formatFlyerUsd(FLYER_PRICE_USD)}, charged only as a simulated
        checkout. The simulation declares that 100 percent of that amount is
        intended for PetFinder.my. No real charge is made. A photo chosen for
        this tool stays on this device. It is not uploaded. Choose the
        photograph only after reading that note. The tools only crop, and change
        brightness and contrast. They do not generate a new animal or replace
        the subject.
      </p>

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

      <form
        className="flyer-form"
        onSubmit={(event) => {
          event.preventDefault()
        }}
      >
        <label htmlFor="flyer-photo">
          Photograph of the lost dog or cat
            <input
            id="flyer-photo"
            ref={fileInputRef}
            name="flyer-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => handlePhotoChange(event.target.files)}
          />
        </label>
      </form>

      {photoError ? <p role="alert">{photoError}</p> : null}
      {!photoReady && !photoError ? (
        <p className="flyer-empty" role="status">
          No photograph is selected yet. The flyer stays empty until you choose one.
        </p>
      ) : null}

      {photoReady ? (
        <div className="workbench">
          <div className="workbench-stage">
            <p>Selected photograph: {photoName}. It stays on this device.</p>
            <div className="photo-stage">
              <canvas
                ref={previewRef}
                className="photo-canvas"
                role="img"
                aria-label="Crop preview of the lost-pet photograph. A 3 by 3 grid marks the rule of thirds."
              />
            </div>
            <p className="photo-help">
              The grid is a guide for the rule of thirds. You can confirm the crop
              after you see this preview.
            </p>
            <section className="score-panel" aria-labelledby="flyer-score-heading" aria-live="polite">
              <h2 id="flyer-score-heading">Photo scores</h2>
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
                    {FLAG_NAMES.map((name) => (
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
            }}
          >
            <fieldset>
              <legend>Crop</legend>
              <label htmlFor="flyer-crop-left">
                Crop left
                <span>{crop.left}%</span>
                <input
                  id="flyer-crop-left"
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={crop.left}
                  onChange={(event) => handleCropChange("left", Number(event.target.value))}
                />
              </label>
              <label htmlFor="flyer-crop-top">
                Crop top
                <span>{crop.top}%</span>
                <input
                  id="flyer-crop-top"
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={crop.top}
                  onChange={(event) => handleCropChange("top", Number(event.target.value))}
                />
              </label>
              <label htmlFor="flyer-crop-width">
                Crop width
                <span>{crop.width}%</span>
                <input
                  id="flyer-crop-width"
                  type="range"
                  min={40}
                  max={100}
                  step={1}
                  value={crop.width}
                  onChange={(event) => handleCropChange("width", Number(event.target.value))}
                />
              </label>
              <label htmlFor="flyer-crop-height">
                Crop height
                <span>{crop.height}%</span>
                <input
                  id="flyer-crop-height"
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
              <label htmlFor="flyer-brightness">
                Brightness
                <span>{brightness}</span>
                <input
                  id="flyer-brightness"
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={brightness}
                  onChange={(event) => setBrightness(Number(event.target.value))}
                />
              </label>
              <label htmlFor="flyer-contrast">
                Contrast
                <span>{contrast.toFixed(2)}</span>
                <input
                  id="flyer-contrast"
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={contrast}
                  onChange={(event) => setContrast(Number(event.target.value))}
                />
              </label>
            </fieldset>
          </form>
        </div>
      ) : null}

      <form
        className="flyer-form"
        onSubmit={(event) => {
          event.preventDefault()
          setFieldAttempt(true)
        }}
      >
        <label htmlFor="flyer-name">
          Pet name
          <input
            id="flyer-name"
            name="flyer-name"
            type="text"
            autoComplete="off"
            value={fields.petName}
            onChange={(event) => handleField("petName", event.target.value)}
          />
        </label>
        <fieldset>
          <legend>Species</legend>
          {(["dog", "cat"] as const).map((species) => (
            <label key={species} htmlFor={`flyer-species-${species}`}>
              <input
                id={`flyer-species-${species}`}
                type="radio"
                name="flyer-species"
                value={species}
                checked={fields.species === species}
                onChange={() => handleField("species", species)}
              />
              {species === "dog" ? "Dog" : "Cat"}
            </label>
          ))}
        </fieldset>
        <label htmlFor="flyer-last-seen">
          Last seen
          <input
            id="flyer-last-seen"
            name="flyer-last-seen"
            type="text"
            autoComplete="off"
            value={fields.lastSeen}
            onChange={(event) => handleField("lastSeen", event.target.value)}
          />
        </label>
        <label htmlFor="flyer-contact">
          Contact line
          <input
            id="flyer-contact"
            name="flyer-contact"
            type="text"
            autoComplete="off"
            value={fields.contact}
            onChange={(event) => handleField("contact", event.target.value)}
          />
        </label>
        <label htmlFor="flyer-description">
          Lost-pet description
          <textarea
            id="flyer-description"
            name="flyer-description"
            rows={6}
            value={fields.description}
            onChange={(event) => handleField("description", event.target.value)}
          />
        </label>
      </form>

      {fieldErrors.length > 0 ? (
        <ul className="plain-list" aria-label="Flyer field errors">
          {fieldErrors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      <section aria-labelledby="flyer-text-heading" aria-live="polite">
        <h2 id="flyer-text-heading">Text clarity score</h2>
        <p>{TEXT_NOTE}</p>
        {textModelError ? (
          <div>
            <p role="alert">{textModelError}</p>
            <button className="button-link" type="button" onClick={handleRetryTextModel}>
              Retry text model load
            </button>
          </div>
        ) : null}
        {!textModel && !textModelError ? (
          <p role="status">Loading the text model. The score will appear when it is ready.</p>
        ) : null}
        {textModel && !fields.description.trim() ? (
          <p role="status">Write a description to see the text score.</p>
        ) : null}
        {textScore != null ? (
          <p data-text-score={textScore.toFixed(4)}>
            Text score: <strong>{textScore.toFixed(3)}</strong>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="flyer-preview-heading">
        <h2 id="flyer-preview-heading">Flyer preview</h2>
        {flyerError ? <p role="alert">{flyerError}</p> : null}
        {flyerUrl ? (
          // The preview is generated locally as a blob URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="flyer-preview"
            src={flyerUrl}
            alt={flyerCardAlt({ ...fields, photoSrc: editedSrc })}
            data-flyer-preview="ready"
          />
        ) : (
          <p role="status">
            The flyer preview appears after a photograph and the required text
            are ready. No file is offered before that.
          </p>
        )}
      </section>

      <section aria-labelledby="flyer-checkout-heading">
        <h2 id="flyer-checkout-heading">Simulated checkout</h2>
        <p>
          This checkout is <strong>simulated</strong>. The amount is{" "}
          {formatFlyerUsd(FLYER_PRICE_USD)}. The simulation declares that 100
          percent of that amount is intended for PetFinder.my. It does not ask
          for a card number, expiry date, or security code. No real payment is
          made.
        </p>
        {!checkoutConfirmed ? (
          <form
            className="checkout-form"
            onSubmit={(event) => {
              event.preventDefault()
              setCheckoutConfirmed(true)
              setDownloadError("")
            }}
          >
            <button className="button-link" type="submit">
              Confirm simulated checkout of {formatFlyerUsd(FLYER_PRICE_USD)}
            </button>
          </form>
        ) : (
          <p role="status">
            Simulated checkout confirmed for {formatFlyerUsd(FLYER_PRICE_USD)}.
            This confirmation is simulated. The declared destination is 100
            percent PetFinder.my. No charge was made and no card data was
            collected.
          </p>
        )}
      </section>

      <section aria-labelledby="flyer-download-heading">
        <h2 id="flyer-download-heading">Download</h2>
        {!checkoutConfirmed ? (
          <p>
            Premium download stays closed until the simulated checkout is
            confirmed. This is a simulation for the demo.
          </p>
        ) : null}
        {blockReason && checkoutConfirmed ? <p>{blockReason}</p> : null}
        <div className="photo-actions">
          <button className="button-link" type="button" onClick={() => handleDownload("png")}>
            Download PNG flyer
          </button>
          <button className="button-link" type="button" onClick={() => handleDownload("pdf")}>
            Download PDF flyer
          </button>
        </div>
        {downloadError ? <p role="alert">{downloadError}</p> : null}
      </section>
    </div>
  )
}
