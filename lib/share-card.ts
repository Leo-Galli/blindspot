export type ShareCardInput = {
  profileTitle: string
  beforeSrc: string
  afterSrc: string
  bountyUsd: number
  sponsorName: string
  destinationSummary: string
}

export const SHARE_CARD_WIDTH = 1200
export const SHARE_CARD_HEIGHT = 720

function formatUsd(usd: number) {
  return `${usd.toFixed(2)} USD`
}

export function shareCardAlt(input: ShareCardInput) {
  return [
    `Before and after card for ${input.profileTitle}.`,
    `Simulated bounty ${formatUsd(input.bountyUsd)}.`,
    `Fictional sponsor ${input.sponsorName}.`,
    "Demonstration photos and simulated payment.",
  ].join(" ")
}

export function shareCardLines(input: ShareCardInput) {
  return [
    "Blindspot before and after",
    input.profileTitle,
    `Simulated bounty ${formatUsd(input.bountyUsd)}`,
    `fictional sponsor: ${input.sponsorName}`,
    input.destinationSummary,
    "Photos and amounts in this demo are demonstration values.",
    "The payment is simulated. No real charge is made.",
    "Adapted photographs stay under CC BY-SA 4.0.",
  ]
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("A card photograph could not be loaded."))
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
  const words = text.split(/\s+/)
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

export async function renderShareCard(input: ShareCardInput) {
  if (typeof document === "undefined") {
    throw new Error("The share card can only be drawn in the browser.")
  }
  await document.fonts.ready
  const [before, after] = await Promise.all([loadImage(input.beforeSrc), loadImage(input.afterSrc)])
  const canvas = document.createElement("canvas")
  canvas.width = SHARE_CARD_WIDTH
  canvas.height = SHARE_CARD_HEIGHT
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Canvas is not available in this browser.")
  }

  context.fillStyle = "#f3f6f4"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = "#1a2421"
  context.font = "700 36px 'Source Serif 4', Georgia, serif"
  context.fillText("Blindspot before and after", 40, 56)
  context.font = "28px 'Source Sans 3', 'Segoe UI', sans-serif"
  context.fillText(input.profileTitle, 40, 96)

  drawCover(context, before, 40, 120, 540, 300)
  drawCover(context, after, 620, 120, 540, 300)
  context.fillStyle = "#1a2421"
  context.font = "700 22px 'Source Sans 3', 'Segoe UI', sans-serif"
  context.fillText("Before", 40, 448)
  context.fillText("After", 620, 448)

  context.font = "20px 'Source Sans 3', 'Segoe UI', sans-serif"
  const lines = shareCardLines(input).slice(2)
  let y = 482
  for (const line of lines) {
    for (const wrapped of wrapText(context, line, 1120)) {
      context.fillText(wrapped, 40, y)
      y += 24
    }
  }
  return canvas
}

export function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("The PNG card could not be created."))
        return
      }
      resolve(blob)
    }, "image/png")
  })
}
