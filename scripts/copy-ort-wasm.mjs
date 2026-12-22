import { copyFileSync, mkdirSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const sourceDir = path.join(root, "node_modules", "onnxruntime-web", "dist")
const destDir = path.join(root, "public", "ort")
const files = ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]

mkdirSync(destDir, { recursive: true })
for (const name of files) {
  copyFileSync(path.join(sourceDir, name), path.join(destDir, name))
}
