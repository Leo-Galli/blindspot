export type PhotoMissionState = {
  demoId: string
  saved: boolean
  phashHamming: number
  duplicateHamming: number
  savedHash: number[]
  savedAt: number
}

const PHOTO_PREFIX = "blindspot-photo-"
const BIO_PREFIX = "blindspot-bio-open-"
const HASH_KEY = "blindspot-saved-phashes"

function photoKey(demoId: string) {
  return `${PHOTO_PREFIX}${demoId}`
}

function bioKey(demoId: string) {
  return `${BIO_PREFIX}${demoId}`
}

export function readPhotoMission(demoId: string): PhotoMissionState | null {
  if (typeof sessionStorage === "undefined") {
    return null
  }
  const raw = sessionStorage.getItem(photoKey(demoId))
  if (!raw) {
    return null
  }
  try {
    const parsed = JSON.parse(raw) as PhotoMissionState
    if (parsed.demoId !== demoId || parsed.saved !== true) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function writePhotoMission(state: PhotoMissionState) {
  sessionStorage.setItem(photoKey(state.demoId), JSON.stringify(state))
}

export function readSavedHashes(): number[][] {
  if (typeof localStorage === "undefined") {
    return []
  }
  const raw = localStorage.getItem(HASH_KEY)
  if (!raw) {
    return []
  }
  try {
    const parsed = JSON.parse(raw) as number[][]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function rememberSavedHash(bits: number[]) {
  const current = readSavedHashes()
  current.push(bits)
  localStorage.setItem(HASH_KEY, JSON.stringify(current.slice(-40)))
}

export function markBioOpened(demoId: string) {
  const existing = sessionStorage.getItem(bioKey(demoId))
  if (!existing) {
    sessionStorage.setItem(bioKey(demoId), String(Date.now()))
  }
}

export function bioOpenedAt(demoId: string) {
  const raw = sessionStorage.getItem(bioKey(demoId))
  const value = raw ? Number(raw) : Date.now()
  return Number.isFinite(value) ? value : Date.now()
}

export function photoMissionStorageKey(demoId: string) {
  return photoKey(demoId)
}
