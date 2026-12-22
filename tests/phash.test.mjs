import assert from "node:assert/strict"
import test from "node:test"
import {
  PHASH_LOW,
  PHASH_MAX_HAMMING,
  PHASH_SIZE,
  hammingBits,
  isUnchangedPhoto,
  phashBits,
} from "../lib/phash.ts"

function makeRaster(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue] = paint(x, y)
      const index = (y * width + x) * 4
      data[index] = red
      data[index + 1] = green
      data[index + 2] = blue
      data[index + 3] = 255
    }
  }
  return { width, height, data }
}

test("browser pHash constants match the notebook gate", () => {
  assert.equal(PHASH_SIZE, 32)
  assert.equal(PHASH_LOW, 8)
  assert.equal(PHASH_MAX_HAMMING, 2)
})

test("identical rasters are treated as unchanged", () => {
  const raster = makeRaster(64, 48, (x, y) => [x * 3, y * 4, (x + y) * 2])
  const copy = {
    width: raster.width,
    height: raster.height,
    data: Uint8ClampedArray.from(raster.data),
  }
  assert.equal(hammingBits(phashBits(raster), phashBits(copy)), 0)
  assert.equal(isUnchangedPhoto(raster, copy), true)
})

test("a cropped raster is not treated as unchanged", () => {
  const raster = makeRaster(80, 80, (x, y) => [(x * 17) % 256, (y * 13) % 256, (x * y) % 256])
  const cropped = makeRaster(48, 48, (x, y) => {
    const index = ((y + 16) * 80 + (x + 16)) * 4
    return [raster.data[index], raster.data[index + 1], raster.data[index + 2]]
  })
  const distance = hammingBits(phashBits(raster), phashBits(cropped))
  assert.equal(distance > PHASH_MAX_HAMMING, true)
  assert.equal(isUnchangedPhoto(raster, cropped), false)
})
