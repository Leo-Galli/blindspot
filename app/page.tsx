import Link from "next/link"
import { withBasePath } from "@/lib/base-path"
import { photoById } from "@/lib/demo-catalog"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Blindspot",
  description:
    "Listing Rescue Arena and Lost-Pet Visibility Engine. Improve listing presentations and create lost-pet flyers directly in the browser with simulated payments.",
  path: "/",
})

const SHEET_IDS = [
  "demo-19",
  "demo-05",
  "demo-21",
  "demo-08",
  "demo-12",
  "demo-02",
] as const

export default function Home() {
  const hero = photoById("demo-04")
  const sheet = SHEET_IDS.map((id) => photoById(id)).filter(
    (photo): photo is NonNullable<typeof photo> => Boolean(photo),
  )
  const arenaPhoto = photoById("demo-06")
  const flyerPhoto = photoById("demo-07")

  return (
    <main id="main" className="home-main">
      <section className="opening" aria-labelledby="home-heading">
        <div className="opening-copy">
          <h1 id="home-heading">Animals stay unseen</h1>
          <p className="opening-lead">
            When a photograph is dark and a description is thin, an adoptable
            animal gets scrolled past. Blindspot is a browser demo: work on a
            demonstration listing, or prepare a lost-pet flyer from your own
            photo.
          </p>
          <div className="opening-actions">
            <Link className="button-link" href="/arena">
              Open the Arena
            </Link>
            <Link className="button-secondary" href="/flyer">
              Open the Flyer Optimizer
            </Link>
          </div>
          <p className="opening-note">
            Observational demo only. It does not claim that a photo or a
            description causes a faster adoption.
          </p>
        </div>
        {hero ? (
          <figure className="opening-photo">
            {/* Static export serves these files directly. The default Next.js image loader is unavailable. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(`/photos/${hero.file}`)}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
            />
            <figcaption>
              Demonstration photo from the Oxford-IIIT Pet Dataset (CC BY-SA
              4.0).
            </figcaption>
          </figure>
        ) : null}
      </section>

      <section className="disclosure-band" aria-label="Demo notices">
        <p>
          Vision scoring and bio checks run in this browser. Photos stay on this
          device and never leave your computer. Checkout is simulated and asks
          for no card details. Sponsor names on the outcome screen are fictional
          sponsors. Listings, user activity, and bot sessions are synthetic. No
          PetFinder.my photos or texts are published here.
        </p>
      </section>

      <section className="paths" aria-labelledby="channels-heading">
        <h2 id="channels-heading">Two ways to take part</h2>
        <div className="paths-grid">
          <article className="path-item">
            {arenaPhoto ? (
              <figure className="path-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBasePath(`/photos/${arenaPhoto.file}`)}
                  alt={arenaPhoto.alt}
                  width={arenaPhoto.width}
                  height={arenaPhoto.height}
                />
              </figure>
            ) : null}
            <div className="path-copy">
              <h3>Listing Rescue Arena</h3>
              <p>
                Free and open to anyone who wants to help without donating. Pick
                a demonstration profile ranked by observational Visibility Debt,
                adjust the framing and lighting, and rewrite the bio against the
                record.
              </p>
              <p className="path-action">
                <Link className="button-link" href="/arena">
                  Enter the Arena
                </Link>
              </p>
            </div>
          </article>

          <article className="path-item">
            {flyerPhoto ? (
              <figure className="path-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBasePath(`/photos/${flyerPhoto.file}`)}
                  alt={flyerPhoto.alt}
                  width={flyerPhoto.width}
                  height={flyerPhoto.height}
                />
              </figure>
            ) : null}
            <div className="path-copy">
              <h3>Flyer Optimizer</h3>
              <p>
                Built for someone who has lost a dog or a cat. Load a real photo
                from your device, tune crop and exposure, score the notice text,
                and download print-ready PNG and PDF flyers after a simulated 3
                USD checkout.
              </p>
              <p className="path-action">
                <Link className="button-secondary" href="/flyer">
                  Build a flyer
                </Link>
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="how-band" aria-labelledby="how-heading">
        <h2 id="how-heading">Inside a two-minute rescue</h2>
        <ol className="how-list">
          <li>
            <span className="how-step">Photo Rescue</span>
            <h3>Frame the photograph</h3>
            <p>
              Crop with a rule-of-thirds grid, brightness, and contrast on a
              local canvas. A compact ONNX model scores Pawpularity and 12
              composition flags in real time. No generative alteration of the
              animal.
            </p>
          </li>
          <li>
            <span className="how-step">Bio Rescue</span>
            <h3>Rewrite against the record</h3>
            <p>
              Rewrite the description in plain facts. A deterministic
              fact-checker flags contradictions against vaccination, health,
              age, gender, and fee, and a light abuse filter stops pasted or
              rushed submissions.
            </p>
          </li>
          <li>
            <span className="how-step">Simulated outcome</span>
            <h3>Route a demonstration bounty</h3>
            <p>
              A verified upgrade unlocks a simulated micro-bounty routed to open
              documented needs, plus a before-and-after card rendered directly
              in the browser.
            </p>
          </li>
        </ol>
      </section>

      <section className="gallery-band" aria-labelledby="gallery-heading">
        <div className="gallery-head">
          <h2 id="gallery-heading">Demonstration profiles</h2>
          <Link href="/arena">Browse all 24 listings</Link>
        </div>
        <div className="gallery-grid">
          {sheet.map((photo) => (
            <Link
              key={photo.demo_id}
              href={`/arena/mission/${photo.demo_id}`}
              className="gallery-item"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath(`/photos/${photo.file}`)}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
              />
              <span>
                {photo.species === "cat" ? "Cat" : "Dog"} {photo.demo_id}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
