import Link from "next/link"
import { notFound } from "next/navigation"
import { BioRescue } from "@/components/bio-rescue"
import { DemoNotices } from "@/components/demo-notices"
import {
  OBSERVATIONAL_NOTE,
  demoFactFields,
  formatDebt,
  photoById,
  profileById,
  profileTitle,
  rankedProfiles,
} from "@/lib/demo-catalog"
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
      title: "Bio Rescue",
      description: "On-device factual Bio Rescue mission in the Blindspot Arena.",
      path: `/arena/mission/${id}/bio`,
    })
  }
  return buildPageMetadata({
    title: `Bio Rescue: ${profileTitle(profile)}`,
    description: `Rewrite the demonstration description for ${profileTitle(profile)} with deterministic fact-checking and anti-abuse checks in your browser.`,
    path: `/arena/mission/${profile.demo_id}/bio`,
  })
}

export default async function BioRescuePage({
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
        <Link href={`/arena/mission/${profile.demo_id}`}>Back to Photo Rescue</Link>
      </p>
      <ol className="mission-steps" aria-label="Mission steps">
        <li>1. Photo Rescue</li>
        <li aria-current="step">2. Bio Rescue</li>
        <li>3. Outcome</li>
      </ol>
      <div className="page-header">
        <h1>Bio Rescue</h1>
        <p className="lede">{profileTitle(profile)}</p>
      </div>
      <div className="mission-brief">
        <DemoNotices />
        <aside className="observational-band" aria-labelledby="bio-debt-heading">
          <h2 id="bio-debt-heading">Visibility Debt</h2>
          <p>Visibility Debt {formatDebt(profile.visibility_debt)}.</p>
          <p>{OBSERVATIONAL_NOTE}</p>
        </aside>
      </div>
      <BioRescue
        demoId={profile.demo_id}
        fields={demoFactFields(profile)}
        profileTitle={profileTitle(profile)}
      />
    </main>
  )
}
