import Link from "next/link"
import { notFound } from "next/navigation"
import { DemoNotices } from "@/components/demo-notices"
import { MissionOutcome } from "@/components/mission-outcome"
import {
  OBSERVATIONAL_NOTE,
  demoFactFields,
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

export default async function OutcomePage({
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
        <Link href={`/arena/mission/${profile.demo_id}/bio`}>Back to Bio Rescue</Link>
      </p>
      <h1>Mission outcome</h1>
      <p className="lede">{profileTitle(profile)}</p>
      <DemoNotices />
      <aside className="notice" aria-labelledby="outcome-debt-heading">
        <h2 id="outcome-debt-heading">Visibility Debt</h2>
        <p>Visibility Debt {formatDebt(profile.visibility_debt)}.</p>
        <p>{OBSERVATIONAL_NOTE}</p>
      </aside>
      <MissionOutcome
        demoId={profile.demo_id}
        profileTitle={profileTitle(profile)}
        photoSrc={withBasePath(`/photos/${photo.file}`)}
        fields={demoFactFields(profile)}
      />
    </main>
  )
}
