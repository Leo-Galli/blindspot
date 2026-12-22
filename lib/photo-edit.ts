export type CropBox = {
  left: number
  top: number
  width: number
  height: number
}

export type PhotoAdjustments = {
  crop: CropBox
  brightness: number
  contrast: number
}

export const DEFAULT_CROP: CropBox = { left: 0, top: 0, width: 100, height: 100 }

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function normalizeCrop(crop: CropBox): CropBox {
  const width = clamp(crop.width, 40, 100)
  const height = clamp(crop.height, 40, 100)
  const left = clamp(crop.left, 0, 100 - width)
  const top = clamp(crop.top, 0, 100 - height)
  return { left, top, width, height }
}

export function applyTone(value: number, brightness: number, contrast: number) {
  const contrasted = (value - 128) * contrast + 128
  return clamp(Math.round(contrasted + brightness), 0, 255)
}

export function renderEditedPhoto(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  adjustments: PhotoAdjustments,
) {
  const crop = normalizeCrop(adjustments.crop)
  const sx = (crop.left / 100) * sourceWidth
  const sy = (crop.top / 100) * sourceHeight
  const sw = Math.max(1, (crop.width / 100) * sourceWidth)
  const sh = Math.max(1, (crop.height / 100) * sourceHeight)
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(sw))
  canvas.height = Math.max(1, Math.round(sh))
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) {
    throw new Error("Canvas is not available in this browser.")
  }
  context.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  const pixels = image.data
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = applyTone(pixels[i], adjustments.brightness, adjustments.contrast)
    pixels[i + 1] = applyTone(pixels[i + 1], adjustments.brightness, adjustments.contrast)
    pixels[i + 2] = applyTone(pixels[i + 2], adjustments.brightness, adjustments.contrast)
  }
  context.putImageData(image, 0, 0)
  return canvas
}

export function rasterFromCanvas(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) {
    throw new Error("Canvas is not available in this browser.")
  }
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

export function adjustmentsAreDefault(adjustments: PhotoAdjustments) {
  const crop = normalizeCrop(adjustments.crop)
  return (
    crop.left === 0 &&
    crop.top === 0 &&
    crop.width === 100 &&
    crop.height === 100 &&
    adjustments.brightness === 0 &&
    adjustments.contrast === 1
  )
}
