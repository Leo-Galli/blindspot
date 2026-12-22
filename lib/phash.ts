export const PHASH_SIZE = 32
export const PHASH_LOW = 8
export const PHASH_MAX_HAMMING = 2

export type Raster = {
  width: number
  height: number
  data: ArrayLike<number>
}

function grayAt(raster: Raster, x: number, y: number) {
  const index = (y * raster.width + x) * 4
  const red = raster.data[index]
  const green = raster.data[index + 1]
  const blue = raster.data[index + 2]
  return 0.299 * red + 0.587 * green + 0.114 * blue
}

function bilinearGray(raster: Raster, x: number, y: number) {
  const x0 = Math.max(0, Math.min(raster.width - 1, Math.floor(x)))
  const y0 = Math.max(0, Math.min(raster.height - 1, Math.floor(y)))
  const x1 = Math.max(0, Math.min(raster.width - 1, x0 + 1))
  const y1 = Math.max(0, Math.min(raster.height - 1, y0 + 1))
  const dx = x - x0
  const dy = y - y0
  const top = grayAt(raster, x0, y0) * (1 - dx) + grayAt(raster, x1, y0) * dx
  const bottom = grayAt(raster, x0, y1) * (1 - dx) + grayAt(raster, x1, y1) * dx
  return top * (1 - dy) + bottom * dy
}

function resizeGray(raster: Raster, size: number) {
  const pixels = new Float64Array(size * size)
  for (let y = 0; y < size; y += 1) {
    const sourceY = ((y + 0.5) * raster.height) / size - 0.5
    for (let x = 0; x < size; x += 1) {
      const sourceX = ((x + 0.5) * raster.width) / size - 0.5
      pixels[y * size + x] = bilinearGray(raster, sourceX, sourceY)
    }
  }
  return pixels
}

function dct1d(input: Float64Array, output: Float64Array, strideIn: number, strideOut: number, offsetIn: number, offsetOut: number, length: number) {
  const scale0 = Math.sqrt(1 / length)
  const scale = Math.sqrt(2 / length)
  for (let k = 0; k < length; k += 1) {
    let sum = 0
    for (let n = 0; n < length; n += 1) {
      sum += input[offsetIn + n * strideIn] * Math.cos((Math.PI / length) * (n + 0.5) * k)
    }
    output[offsetOut + k * strideOut] = sum * (k === 0 ? scale0 : scale)
  }
}

function dct2d(pixels: Float64Array, size: number) {
  const rows = new Float64Array(size * size)
  const coeff = new Float64Array(size * size)
  for (let y = 0; y < size; y += 1) {
    dct1d(pixels, rows, 1, 1, y * size, y * size, size)
  }
  for (let x = 0; x < size; x += 1) {
    dct1d(rows, coeff, size, size, x, x, size)
  }
  return coeff
}

function median(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) {
    return sorted[middle]
  }
  return (sorted[middle - 1] + sorted[middle]) / 2
}

export function phashBits(raster: Raster) {
  const pixels = resizeGray(raster, PHASH_SIZE)
  const coeff = dct2d(pixels, PHASH_SIZE)
  const low: number[] = []
  for (let y = 0; y < PHASH_LOW; y += 1) {
    for (let x = 0; x < PHASH_LOW; x += 1) {
      low.push(coeff[y * PHASH_SIZE + x])
    }
  }
  const threshold = median(low.slice(1))
  return low.map((value) => (value > threshold ? 1 : 0))
}

export function hammingBits(left: number[], right: number[]) {
  let distance = 0
  for (let i = 0; i < left.length; i += 1) {
    if (left[i] !== right[i]) {
      distance += 1
    }
  }
  return distance
}

export function isUnchangedPhoto(original: Raster, edited: Raster) {
  return hammingBits(phashBits(original), phashBits(edited)) <= PHASH_MAX_HAMMING
}
