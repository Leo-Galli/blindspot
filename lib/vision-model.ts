import sidecar from "@/public/models/pawpularity.json"
import { withBasePath } from "@/lib/base-path"

export const MODEL_SHA256 = "d9dd3e86edfbb1c64ced127e707d4b5b0c02808b31b29489229afec3a4799771"
export const MODEL_URL = withBasePath("/models/pawpularity.onnx")
export const FLAG_NAMES = sidecar.outputs.flags

export type VisionScores = {
  pawpularity: number
  flags: Record<string, number>
  latencyMs: number
}

const DB_NAME = "blindspot-models"
const STORE_NAME = "files"
const CACHE_KEY = "pawpularity.onnx"

type CachedModel = {
  key: string
  sha256: string
  bytes: ArrayBuffer
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB could not be opened."))
  })
}

function readCache(db: IDBDatabase) {
  return new Promise<CachedModel | undefined>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(CACHE_KEY)
    request.onsuccess = () => resolve(request.result as CachedModel | undefined)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB read failed."))
  })
}

function writeCache(db: IDBDatabase, value: CachedModel) {
  return new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).put(value)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error ?? new Error("IndexedDB write failed."))
  })
}

async function sha256Hex(buffer: ArrayBuffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function loadModelBytes() {
  const db = await openDatabase()
  const cached = await readCache(db)
  if (cached?.sha256 === MODEL_SHA256 && cached.bytes.byteLength > 0) {
    return cached.bytes
  }

  const response = await fetch(MODEL_URL)
  if (!response.ok) {
    throw new Error("The photo model could not be downloaded.")
  }
  const bytes = await response.arrayBuffer()
  const sha256 = await sha256Hex(bytes)
  if (sha256 !== MODEL_SHA256) {
    throw new Error("The photo model hash does not match the published artefact.")
  }
  await writeCache(db, { key: CACHE_KEY, sha256, bytes })
  return bytes
}

function preprocessCanvas(canvas: HTMLCanvasElement) {
  const size = sidecar.image_size
  const resized = document.createElement("canvas")
  resized.width = size
  resized.height = size
  const context = resized.getContext("2d", { willReadFrequently: true })
  if (!context) {
    throw new Error("Canvas is not available in this browser.")
  }
  context.drawImage(canvas, 0, 0, size, size)
  const image = context.getImageData(0, 0, size, size)
  const tensor = new Float32Array(1 * 3 * size * size)
  const plane = size * size
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const pixel = (y * size + x) * 4
      const offset = y * size + x
      for (let channel = 0; channel < 3; channel += 1) {
        const scaled = image.data[pixel + channel] / 255
        tensor[channel * plane + offset] = (scaled - sidecar.mean[channel]) / sidecar.std[channel]
      }
    }
  }
  return tensor
}

let sessionPromise: Promise<import("onnxruntime-web/wasm").InferenceSession> | null = null

export async function loadVisionSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await import("onnxruntime-web/wasm")
      ort.env.wasm.wasmPaths = withBasePath("/ort/")
      ort.env.wasm.numThreads = 1
      const bytes = await loadModelBytes()
      return ort.InferenceSession.create(bytes, {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      })
    })().catch((error) => {
      sessionPromise = null
      throw error
    })
  }
  return sessionPromise
}

export async function scorePhoto(canvas: HTMLCanvasElement): Promise<VisionScores> {
  const ort = await import("onnxruntime-web/wasm")
  const session = await loadVisionSession()
  const input = preprocessCanvas(canvas)
  const tensor = new ort.Tensor("float32", input, [1, 3, sidecar.image_size, sidecar.image_size])
  const started = performance.now()
  const outputs = await session.run({ [sidecar.input_name]: tensor })
  const latencyMs = performance.now() - started
  const paw = outputs.pawpularity
  const flags = outputs.flags
  if (!paw || !flags) {
    throw new Error("The photo model returned an unexpected output.")
  }
  const pawpularity = Number(paw.data[0])
  const flagValues = Array.from(flags.data as ArrayLike<number>)
  if (flagValues.length !== FLAG_NAMES.length) {
    throw new Error("The photo model did not return the 12 composition flags.")
  }
  const named: Record<string, number> = {}
  FLAG_NAMES.forEach((name, index) => {
    named[name] = flagValues[index]
  })
  return { pawpularity, flags: named, latencyMs }
}
