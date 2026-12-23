import assert from "node:assert/strict"
import test from "node:test"
import {
  FLYER_PRICE_USD,
  downloadBlockReason,
  flyerFieldErrors,
  flyerTextReady,
  photoFileError,
} from "../lib/flyer.ts"
import { jpegBytesToPdf } from "../lib/flyer-pdf.ts"

const TINY_JPEG = Uint8Array.from(
  Buffer.from(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==",
    "base64",
  ),
)

const readyFields = {
  petName: "Nori",
  species: "cat",
  lastSeen: "Near the canal bridge",
  contact: "Call the posted neighborhood number",
  description: "Small grey cat with a white chest, last seen near the canal bridge at dusk.",
}

test("flyer price is the documented 3 USD simulated amount", () => {
  assert.equal(FLYER_PRICE_USD, 3)
})

test("non-image and oversized files are rejected with a reason", () => {
  assert.match(
    photoFileError({ type: "text/plain", size: 12, name: "notes.txt" }),
    /not an image/,
  )
  assert.match(
    photoFileError({ type: "image/gif", size: 1200, name: "pet.gif" }),
    /not supported/,
  )
  assert.match(
    photoFileError({ type: "image/jpeg", size: 13 * 1024 * 1024, name: "pet.jpg" }),
    /larger than 12 MB/,
  )
  assert.equal(photoFileError({ type: "image/jpeg", size: 24000, name: "pet.jpg" }), "")
})

test("blank flyer fields stay incomplete", () => {
  const errors = flyerFieldErrors({
    petName: "",
    species: "",
    lastSeen: "",
    contact: "",
    description: "   ",
  })
  assert.equal(errors.length > 0, true)
  assert.equal(flyerTextReady(readyFields), true)
})

test("premium download stays closed until the simulated checkout is confirmed", () => {
  const blocked = downloadBlockReason({
    checkoutConfirmed: false,
    hasPhoto: true,
    fields: readyFields,
  })
  assert.match(blocked, /simulated checkout/)
  assert.match(blocked, /simulation for the demo/)
  assert.equal(
    downloadBlockReason({
      checkoutConfirmed: true,
      hasPhoto: true,
      fields: readyFields,
    }),
    "",
  )
})

test("a JPEG flyer page becomes a PDF with a DCT image", () => {
  const pdf = jpegBytesToPdf(TINY_JPEG, 1200, 1700)
  const text = Buffer.from(pdf).toString("latin1")
  assert.equal(text.startsWith("%PDF-1.4"), true)
  assert.equal(text.includes("/Filter /DCTDecode"), true)
  assert.equal(text.includes("/MediaBox [0 0 1200 1700]"), true)
  assert.equal(text.trimEnd().endsWith("%%EOF"), true)
  assert.equal(pdf.length > TINY_JPEG.length, true)
})
