import type { FlyerFields } from "@/lib/flyer"
import { canvasToPngBlob } from "@/lib/share-card"

export const FLYER_WIDTH = 1200
export const FLYER_HEIGHT = 1700

export type FlyerCardInput = FlyerFields & {
  photoSrc: string
}

export function flyerCardAlt(input: FlyerCardInput) {
  const species = input.species === "cat" ? "cat" : "dog"
  return [
    `Lost ${species} flyer for ${input.petName.trim() || "an unnamed pet"}.`,
    "The photograph stayed on this device.",
    "The premium checkout for this flyer is simulated.",
  ].join(" ")
}

export function flyerCardLines(input: FlyerCardInput) {
  const species = input.species === "cat" ? "Cat" : "Dog"
  return [
    "LOST",
    input.petName.trim(),
    species,
    `Last seen: ${input.lastSeen.trim()}`,
    `Contact: ${input.contact.trim()}`,
    input.description.trim(),
    "This flyer was made in the browser. The photograph was not uploaded.",
    "The 3.00 USD premium checkout is simulated. No real charge is made.",
  ]
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("The flyer photograph could not be loaded."))
    image.src = src
  })
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const drawWidth = image.naturalWidth * scale
  const drawHeight = image.naturalHeight * scale
  const dx = x + (width - drawWidth) / 2
  const dy = y + (height - drawHeight) / 2
  context.save()
  context.beginPath()
  context.rect(x, y, width, height)
  context.clip()
  context.drawImage(image, dx, dy, drawWidth, drawHeight)
  context.restore()
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (context.measureText(next).width <= maxWidth) {
      current = next
    } else {
      if (current) {
        lines.push(current)
      }
      current = word
    }
  }
  if (current) {
    lines.push(current)
  }
  return lines
}

export async function renderFlyerCard(input: FlyerCardInput) {
  if (typeof document === "undefined") {
    throw new Error("The flyer can only be drawn in the browser.")
  }
  await document.fonts.ready
  const photo = await loadImage(input.photoSrc)
  const canvas = document.createElement("canvas")
  canvas.width = FLYER_WIDTH
  canvas.height = FLYER_HEIGHT
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Canvas is not available in this browser.")
  }

  context.fillStyle = "#f3f6f4"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = "#0d5c50"
  context.fillRect(0, 0, canvas.width, 150)
  context.fillStyle = "#ffffff"
  context.font = "700 72px 'Source Serif 4', Georgia, serif"
  context.fillText("LOST", 48, 100)

  drawCover(context, photo, 48, 180, 1104, 760)

  context.fillStyle = "#1a2421"
  context.font = "700 48px 'Source Serif 4', Georgia, serif"
  context.fillText(input.petName.trim(), 48, 1010)
  context.font = "28px 'Source Sans 3', 'Segoe UI', sans-serif"
  const species = input.species === "cat" ? "Cat" : "Dog"
  context.fillText(species, 48, 1054)

  const body = flyerCardLines(input).slice(3)
  let y = 1110
  for (const line of body) {
    const wrapped = wrapText(context, line, 1104)
    for (const row of wrapped) {
      if (y > 1640) {
        break
      }
      context.fillText(row, 48, y)
      y += 34
    }
    y += 8
  }
  return canvas
}

export function canvasToJpegBytes(canvas: HTMLCanvasElement) {
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The flyer JPEG could not be created."))
          return
        }
        blob
          .arrayBuffer()
          .then((buffer) => resolve(new Uint8Array(buffer)))
          .catch(() => reject(new Error("The flyer JPEG could not be read.")))
      },
      "image/jpeg",
      0.92,
    )
  })
}

export { canvasToPngBlob }
