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

const DEMO_FEES: Record<string, number> = {
  "demo-01": 0,
  "demo-02": 50,
  "demo-03": 0,
  "demo-04": 80,
  "demo-05": 0,
  "demo-06": 0,
  "demo-07": 60,
  "demo-08": 0,
  "demo-09": 40,
  "demo-10": 0,
  "demo-11": 70,
  "demo-12": 0,
  "demo-13": 90,
  "demo-14": 0,
  "demo-15": 55,
  "demo-16": 0,
  "demo-17": 65,
  "demo-18": 0,
  "demo-19": 45,
  "demo-20": 0,
  "demo-21": 75,
  "demo-22": 0,
  "demo-23": 85,
  "demo-24": 0,
}

export function demoFee(demoId: string) {
  return DEMO_FEES[demoId] ?? 0
}

export function demoFactFields(profile: DemoProfile) {
  return {
    Vaccinated: profile.Vaccinated,
    Dewormed: profile.Dewormed,
    Sterilized: profile.Sterilized,
    Age: profile.Age,
    Gender: profile.Gender,
    Health: profile.Health,
    Fee: demoFee(profile.demo_id),
    Quantity: profile.Quantity,
  }
}

export function ternaryLabel(value: number) {
  if (value === 1) {
    return "yes"
  }
  if (value === 2) {
    return "no"
  }
  return "not sure"
}

export function genderLabel(value: number) {
  if (value === 1) {
    return "male"
  }
  if (value === 2) {
    return "female"
  }
  return "mixed group"
}

export function healthLabel(value: number) {
  if (value === 1) {
    return "healthy"
  }
  if (value === 2) {
    return "minor injury"
  }
  if (value === 3) {
    return "serious injury"
  }
  return "not specified"
}

export function feeLabel(value: number) {
  return value === 0 ? "free adoption" : `${value} RM`
}
