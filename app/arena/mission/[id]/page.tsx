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

export function generateStaticParams() {
  return rankedProfiles().map((profile) => ({ id: profile.demo_id }))
}

export const dynamicParams = false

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
    <main id="main">
      <p>
        <Link href="/arena">Back to the Arena</Link>
      </p>
      <h1>Photo Rescue</h1>
      <p className="lede">{profileTitle(profile)}</p>
      <DemoNotices />
      <aside className="notice" aria-labelledby="mission-debt-heading">
        <h2 id="mission-debt-heading">Visibility Debt</h2>
        <p>Visibility Debt {formatDebt(profile.visibility_debt)}.</p>
        <p>{OBSERVATIONAL_NOTE}</p>
      </aside>
      <p>{PHOTO_LICENSE_NOTE}</p>
      <p>
        Photograph license: CC BY-SA 4.0. See the <Link href="/credits">credits</Link> page.
      </p>
      <PhotoRescue
        demoId={profile.demo_id}
        photoSrc={withBasePath(`/photos/${photo.file}`)}
        photoAlt={photo.alt}
        profileTitle={profileTitle(profile)}
      />
    </main>
  )
}
