import { createReadStream, existsSync, statSync } from "node:fs"
import { createServer } from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out")
const port = Number(process.env.PORT || 4173)
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "")

const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".onnx": "application/octet-stream",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
}

function stripBasePath(urlPath) {
  const decoded = decodeURIComponent((urlPath || "/").split("?")[0])
  if (!basePath) {
    return { pathname: decoded || "/" }
  }
  if (decoded === basePath) {
    return { redirect: `${basePath}/` }
  }
  if (decoded.startsWith(`${basePath}/`)) {
    return { pathname: decoded.slice(basePath.length) || "/" }
  }
  if (decoded === "/") {
    return { redirect: `${basePath}/` }
  }
  return { pathname: decoded, missingBase: true }
}

function safeJoin(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0])
  const relative = decoded.replace(/^\/+/, "")
  const resolved = path.resolve(root, relative)
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return null
  }
  return resolved
}

function existingFile(candidate) {
  return existsSync(candidate) && statSync(candidate).isFile() ? candidate : null
}

function resolveFile(urlPath) {
  const stripped = stripBasePath(urlPath)
  if (stripped.redirect) {
    return { redirect: stripped.redirect }
  }

  const pathname = stripped.pathname
  if (stripped.missingBase) {
    return { file: path.join(root, "404.html"), status: 404 }
  }

  const base = safeJoin(pathname)
  if (!base) {
    return { file: path.join(root, "404.html"), status: 404 }
  }

  if (pathname !== "/" && !pathname.endsWith("/") && !path.extname(pathname)) {
    const directoryIndex = existingFile(path.join(base, "index.html"))
    if (directoryIndex) {
      return { redirect: `${basePath}${pathname}/` }
    }
  }

  const candidates = [
    existingFile(base),
    existingFile(`${base}.html`),
    existingFile(path.join(base, "index.html")),
  ]
  const file = candidates.find(Boolean)
  if (file) {
    return { file, status: 200 }
  }

  return { file: path.join(root, "404.html"), status: 404 }
}

const server = createServer((request, response) => {
  const resolved = resolveFile(request.url || "/")
  if (resolved.redirect) {
    response.writeHead(308, { Location: resolved.redirect })
    response.end()
    return
  }

  const type = types[path.extname(resolved.file)] || "application/octet-stream"
  response.writeHead(resolved.status, { "Content-Type": type })
  createReadStream(resolved.file).pipe(response)
})

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`Serving ${root} at http://127.0.0.1:${port}${basePath}/\n`)
})
