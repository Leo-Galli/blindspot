import Link from "next/link"
import { notFound } from "next/navigation"
import { DemoNotices } from "@/components/demo-notices"
import { PhotoRescue } from "@/components/photo-rescue"
import {
  OBSERVATIONAL_NOTE,
  PHOTO_LICENSE_NOTE,
  formatDebt,
  photoById,
  profileById,
  profileTitle,
  rankedProfiles,
} from "@/lib/demo-catalog"
import { withBasePath } from "@/lib/base-path"
import { buildPageMetadata } from "@/lib/site"

export function generateStaticParams() {
  return rankedProfiles().map((profile) => ({ id: profile.demo_id }))
}

export const dynamicParams = false

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const profile = profileById(id)
  if (!profile) {
    return buildPageMetadata({
      title: "Photo Rescue",
      description: "On-device Photo Rescue mission in the Blindspot Arena.",
      path: `/arena/mission/${id}`,
    })
  }
  return buildPageMetadata({
    title: `Photo Rescue: ${profileTitle(profile)}`,
    description: `Crop and adjust the demonstration photograph for ${profileTitle(profile)} with on-device ONNX scoring and perceptual hash protection.`,
    path: `/arena/mission/${profile.demo_id}`,
  })
}

export default async function MissionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const profile = profileById(id)
  const photo = photoById(id)
  if (!profile || !photo) {
    notFound()
  }

  return (
    <main id="main" className="wide-main">
      <p className="back-link">
        <Link href="/arena">Back to the Arena</Link>
      </p>
      <ol className="mission-steps" aria-label="Mission steps">
        <li aria-current="step">1. Photo Rescue</li>
        <li>2. Bio Rescue</li>
        <li>3. Outcome</li>
      </ol>
      <div className="page-header">
        <h1>Photo Rescue</h1>
        <p className="lede">{profileTitle(profile)}</p>
      </div>
      <div className="mission-brief">
        <DemoNotices />
        <aside className="observational-band" aria-labelledby="mission-debt-heading">
          <h2 id="mission-debt-heading">Visibility Debt</h2>
          <p>Visibility Debt {formatDebt(profile.visibility_debt)}.</p>
          <p>{OBSERVATIONAL_NOTE}</p>
        </aside>
        <p className="license-line">
          {PHOTO_LICENSE_NOTE} Photograph license: CC BY-SA 4.0. See the{" "}
          <Link href="/credits">credits</Link> page.
        </p>
      </div>
      <PhotoRescue
        demoId={profile.demo_id}
        photoSrc={withBasePath(`/photos/${photo.file}`)}
        photoAlt={photo.alt}
        profileTitle={profileTitle(profile)}
      />
    </main>
  )
}
