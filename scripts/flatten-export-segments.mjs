import { copyFileSync, existsSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out")

function walk(directory, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      walk(fullPath, files)
      continue
    }
    if (entry.isFile()) {
      files.push(fullPath)
    }
  }
  return files
}

if (!existsSync(root) || !statSync(root).isDirectory()) {
  throw new Error("Static export folder out/ is missing. Run next build first.")
}

let copied = 0
for (const file of walk(root)) {
  const parts = path.relative(root, file).split(path.sep)
  const start = parts.findIndex(
    (part) => part.startsWith("__next.") && !part.endsWith(".txt"),
  )
  if (start === -1) {
    continue
  }

  const destination = path.join(root, ...parts.slice(0, start), parts.slice(start).join("."))
  if (existsSync(destination)) {
    continue
  }
  copyFileSync(file, destination)
  copied += 1
}

process.stdout.write(`Flattened ${copied} static export segment file(s).\n`)
