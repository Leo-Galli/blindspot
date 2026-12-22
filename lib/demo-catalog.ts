import demo from "@/artifacts/visibility-debt/visibility_debt_demo_synthetic.json"
import catalog from "@/public/photos/catalog.json"

export type DemoProfile = (typeof demo.profiles)[number]
export type DemoPhoto = (typeof catalog.photos)[number]

export const OBSERVATIONAL_NOTE = demo.observational_note
export const SYNTHETIC_NOTE = demo.note
export const PHOTO_LICENSE_NOTE = catalog.note

export function rankedProfiles() {
  return [...demo.profiles].sort((left, right) => right.visibility_debt - left.visibility_debt)
}

export function profileById(id: string) {
  return demo.profiles.find((profile) => profile.demo_id === id)
}

export function photoById(id: string) {
  return catalog.photos.find((photo) => photo.demo_id === id)
}

export function speciesLabel(type: number) {
  return type === 2 ? "cat" : "dog"
}

export function profileTitle(profile: DemoProfile) {
  return `Synthetic ${speciesLabel(profile.Type)} ${profile.demo_id}`
}

export function formatDebt(value: number) {
  return value.toFixed(3)
}
