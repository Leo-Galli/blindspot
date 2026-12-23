import Link from "next/link"
import { DemoNotices } from "@/components/demo-notices"
import { withBasePath } from "@/lib/base-path"
import {
  OBSERVATIONAL_NOTE,
  SYNTHETIC_NOTE,
  formatDebt,
  photoById,
  profileTitle,
  rankedProfiles,
} from "@/lib/demo-catalog"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Listing Rescue Arena",
  description:
    "Browse synthetic demonstration profiles ranked by observational Visibility Debt and run Photo Rescue and Bio Rescue in your browser.",
  path: "/arena",
})

export default function ArenaPage() {
  const profiles = rankedProfiles()

  return (
    <main id="main">
      <div className="page-header">
        <p className="eyebrow">Channel A · Free browser missions</p>
        <h1>Listing Rescue Arena</h1>
        <p className="lede">
          Channel A is free and runs in the browser. Demonstration profiles are
          synthetic. They are not PetFinder.my listings and they do not use
          competition photos or original descriptions.
        </p>
      </div>
      <DemoNotices />
      <aside className="notice notice-accent" aria-labelledby="debt-heading">
        <h2 id="debt-heading">Visibility Debt</h2>
        <p className="formula">
          VisibilityDebt = P(LongStay | real presentation) - P(LongStay |
          reference presentation), with the same intrinsic traits. LongStay
          means AdoptionSpeed = 4 in the historical table.
        </p>
        <p>{OBSERVATIONAL_NOTE}</p>
      </aside>
      <section aria-labelledby="list-heading">
        <div className="section-heading">
          <h2 id="list-heading">Demonstration list</h2>
          <p>{SYNTHETIC_NOTE}</p>
        </div>
        {profiles.length === 0 ? (
          <p role="status">No animals are listed. The demonstration artefact is empty.</p>
        ) : (
          <ol className="arena-list">
            {profiles.map((profile) => {
              const photo = photoById(profile.demo_id)
              return (
                <li key={profile.demo_id} className="arena-card">
                  {photo ? (
                    // Static export serves these files directly. The default Next.js image loader is unavailable.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={withBasePath(`/photos/${photo.file}`)}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                    />
                  ) : null}
                  <div className="arena-card-body">
                    <div className="arena-card-head">
                      <h3>{profileTitle(profile)}</h3>
                      <span className="metric-pill">
                        Debt {formatDebt(profile.visibility_debt)}
                      </span>
                    </div>
                    <p className="arena-meta">
                      Visibility Debt {formatDebt(profile.visibility_debt)}. Age{" "}
                      {profile.Age} months.
                    </p>
                    <p className="arena-action">
                      <Link className="button-link" href={`/arena/mission/${profile.demo_id}`}>
                        Open Photo Rescue
                      </Link>
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </main>
  )
}
