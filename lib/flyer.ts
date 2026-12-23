export const FLYER_PRICE_USD = 3
export const FLYER_MAX_BYTES = 12 * 1024 * 1024
export const FLYER_MIN_DESCRIPTION = 40

export type FlyerSpecies = "dog" | "cat"

export type FlyerFields = {
  petName: string
  species: FlyerSpecies | ""
  lastSeen: string
  contact: string
  description: string
}

export const EMPTY_FLYER_FIELDS: FlyerFields = {
  petName: "",
  species: "",
  lastSeen: "",
  contact: "",
  description: "",
}

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

export function formatFlyerUsd(usd: number) {
  return `${usd.toFixed(2)} USD`
}

export function photoFileError(file: { type: string; size: number; name: string }) {
  if (file.size <= 0) {
    return "The selected file is empty. Choose a photograph of the lost dog or cat."
  }
  if (file.size > FLYER_MAX_BYTES) {
    return "The selected file is larger than 12 MB. Choose a smaller photograph."
  }
  if (file.type && !file.type.startsWith("image/")) {
    return "The selected file is not an image. Choose a JPEG, PNG, or WebP photograph."
  }
  if (file.type && !ACCEPTED_TYPES.has(file.type)) {
    return "This image type is not supported. Choose a JPEG, PNG, or WebP photograph."
  }
  if (!file.name.trim()) {
    return "The selected file has no name. Choose a photograph of the lost dog or cat."
  }
  return ""
}

export function flyerFieldErrors(fields: FlyerFields) {
  const errors: string[] = []
  if (!fields.petName.trim()) {
    errors.push("Enter the pet name.")
  }
  if (fields.species !== "dog" && fields.species !== "cat") {
    errors.push("Choose dog or cat.")
  }
  if (!fields.lastSeen.trim()) {
    errors.push("Enter where the pet was last seen.")
  }
  if (!fields.contact.trim()) {
    errors.push("Enter a contact line for the flyer.")
  }
  const description = fields.description.trim()
  if (!description) {
    errors.push("Write a description of the lost pet.")
  } else if (description.length < FLYER_MIN_DESCRIPTION) {
    errors.push("Write a longer description so the flyer has enough detail.")
  }
  return errors
}

export function flyerTextReady(fields: FlyerFields) {
  return flyerFieldErrors(fields).length === 0
}

export function downloadBlockReason(input: {
  checkoutConfirmed: boolean
  hasPhoto: boolean
  fields: FlyerFields
}) {
  if (!input.hasPhoto) {
    return "Choose a photograph before downloading a flyer."
  }
  const fieldErrors = flyerFieldErrors(input.fields)
  if (fieldErrors.length > 0) {
    return fieldErrors[0]
  }
  if (!input.checkoutConfirmed) {
    return "Premium download stays closed until the simulated checkout is confirmed. This is a simulation for the demo. The 3.00 USD amount is simulated, 100 percent of it is declared for PetFinder.my, and no charge is made."
  }
  return ""
}
