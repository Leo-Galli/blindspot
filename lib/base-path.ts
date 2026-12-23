export const BASE_PATH = "/blindspot"

export function withBasePath(path: string) {
  const normalized = path.startsWith("/") ? path : `/${path}`
  return `${BASE_PATH}${normalized}`
}
