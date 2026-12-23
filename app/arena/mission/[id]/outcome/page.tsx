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
      title: "Mission outcome",
      description: "Simulated micro-bounty and share card outcome in the Blindspot Arena.",
      path: `/arena/mission/${id}/outcome`,
    })
  }
  return buildPageMetadata({
    title: `Outcome: ${profileTitle(profile)}`,
    description: `Simulated micro-bounty routing, before-and-after card download, and simulated checkout for ${profileTitle(profile)}.`,
    path: `/arena/mission/${profile.demo_id}/outcome`,
  })
}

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
    <main id="main" className="wide-main">
      <p className="back-link">
        <Link href={`/arena/mission/${profile.demo_id}/bio`}>Back to Bio Rescue</Link>
      </p>
      <ol className="mission-steps" aria-label="Mission steps">
        <li>1. Photo Rescue</li>
        <li>2. Bio Rescue</li>
        <li aria-current="step">3. Outcome</li>
      </ol>
      <div className="page-header">
        <h1>Mission outcome</h1>
        <p className="lede">{profileTitle(profile)}</p>
      </div>
      <div className="mission-brief">
        <DemoNotices />
        <aside className="observational-band" aria-labelledby="outcome-debt-heading">
          <h2 id="outcome-debt-heading">Visibility Debt</h2>
          <p>Visibility Debt {formatDebt(profile.visibility_debt)}.</p>
          <p>{OBSERVATIONAL_NOTE}</p>
        </aside>
      </div>
      <MissionOutcome
        demoId={profile.demo_id}
        profileTitle={profileTitle(profile)}
        photoSrc={withBasePath(`/photos/${photo.file}`)}
        fields={demoFactFields(profile)}
      />
    </main>
  )
}
