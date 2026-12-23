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

export function generateStaticParams() {
  return rankedProfiles().map((profile) => ({ id: profile.demo_id }))
}

export const dynamicParams = false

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
    <main id="main">
      <p>
        <Link href={`/arena/mission/${profile.demo_id}`}>Back to Photo Rescue</Link>
      </p>
      <h1>Bio Rescue</h1>
      <p className="lede">{profileTitle(profile)}</p>
      <DemoNotices />
      <aside className="notice" aria-labelledby="bio-debt-heading">
        <h2 id="bio-debt-heading">Visibility Debt</h2>
        <p>Visibility Debt {formatDebt(profile.visibility_debt)}.</p>
        <p>{OBSERVATIONAL_NOTE}</p>
      </aside>
      <BioRescue
        demoId={profile.demo_id}
        fields={demoFactFields(profile)}
        profileTitle={profileTitle(profile)}
      />
    </main>
  )
}
