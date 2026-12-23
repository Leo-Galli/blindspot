import type { Metadata } from "next"

export const SITE_URL = "https://blindspot.another-horizon.eu"
export const SITE_NAME = "Blindspot"
export const SITE_DESCRIPTION =
  "Listing Rescue Arena and Lost-Pet Visibility Engine. An on-device browser demo with simulated payments and Oxford-IIIT Pet photographs."

export const OG_IMAGE = {
  url: `${SITE_URL}/og-image.jpg`,
  width: 1200,
  height: 630,
  alt: "Blindspot: Listing Rescue Arena and Lost-Pet Visibility Engine, with demonstration photographs from the Oxford-IIIT Pet Dataset (CC BY-SA 4.0).",
}

export function buildPageMetadata({
  title,
  description,
  path,
}: {
  title: string
  description: string
  path: string
}): Metadata {
  const normalizedPath = path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}/`
  const fullTitle = title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`

  return {
    title,
    description,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: `${SITE_URL}${normalizedPath}`,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
  }
}
