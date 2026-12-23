import Link from "next/link"
import { withBasePath } from "@/lib/base-path"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Blindspot",
  description:
    "Listing Rescue Arena and Lost-Pet Visibility Engine. Improve listing presentations and create lost-pet flyers directly in the browser with simulated payments.",
  path: "/",
})

const GALLERY_PHOTOS = [
  {
    id: "demo-02",
    file: "demo-02.jpg",
    alt: "Demonstration photograph of a small brown dog outdoors from the Oxford-IIIT Pet Dataset.",
    label: "Dog demo-02",
  },
  {
    id: "demo-12",
    file: "demo-12.jpg",
    alt: "Demonstration photograph of an orange cat resting indoors from the Oxford-IIIT Pet Dataset.",
    label: "Cat demo-12",
  },
  {
    id: "demo-11",
    file: "demo-11.jpg",
    alt: "Demonstration photograph of a brown and white dog near water from the Oxford-IIIT Pet Dataset.",
    label: "Dog demo-11",
  },
  {
    id: "demo-18",
    file: "demo-18.jpg",
    alt: "Demonstration photograph of a short-haired cat looking at the camera from the Oxford-IIIT Pet Dataset.",
    label: "Cat demo-18",
  },
] as const

export default function Home() {
  return (
    <main id="main" className="home-main">
      <section className="opening" aria-labelledby="home-heading">
        <div className="opening-copy">
          <h1 id="home-heading">Blindspot</h1>
          <p className="opening-lead">
            Adoptable animals get scrolled past when dark photos and thin
            descriptions hide them. Work on a listing in the browser, or prepare
            a lost-pet flyer from your own photo.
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
        <figure className="opening-photo">
          {/* Static export serves these files directly. The default Next.js image loader is unavailable. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath("/photos/demo-03.jpg")}
            alt="Demonstration photograph of an Abyssinian cat from the Oxford-IIIT Pet Dataset."
            width={600}
            height={400}
          />
          <figcaption>
            Demonstration photo from the Oxford-IIIT Pet Dataset (CC BY-SA 4.0).
          </figcaption>
        </figure>
      </section>

      <section className="disclosure-band" aria-label="Demo notices">
        <div className="disclosure-grid">
          <div>
            <h2>On-device model</h2>
            <p>
              Vision scoring and bio checks run in this browser. Photos stay on
              this device and never leave your computer.
            </p>
          </div>
          <div>
            <h2>Simulated payments</h2>
            <p>
              Checkout is simulated and asks for no card details. Sponsor names
              shown in the outcome screen are fictional sponsors.
            </p>
          </div>
          <div>
            <h2>Synthetic records</h2>
            <p>
              Listings, user activity, and bot sessions in this demo are
              synthetic. No PetFinder.my photos or texts are published here.
            </p>
          </div>
        </div>
      </section>

      <section className="paths" aria-labelledby="channels-heading">
        <h2 id="channels-heading">Two ways to take part</h2>
        <div className="paths-grid">
          <article className="path-item">
            <figure className="path-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath("/photos/demo-06.jpg")}
                alt="Demonstration photograph of a cat from the Oxford-IIIT Pet Dataset."
                width={500}
                height={465}
              />
            </figure>
            <h3>Listing Rescue Arena</h3>
            <p>
              Free and open to anyone who wants to help without donating. Pick a
              demonstration profile ranked by observational Visibility Debt,
              adjust the framing and lighting, and rewrite the bio against the
              record.
            </p>
            <p className="path-action">
              <Link className="button-link" href="/arena">
                Enter the Arena
              </Link>
            </p>
          </article>

          <article className="path-item">
            <figure className="path-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath("/photos/demo-07.jpg")}
                alt="Demonstration photograph of a dog sitting on grass from the Oxford-IIIT Pet Dataset."
                width={500}
                height={334}
              />
            </figure>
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
          </article>
        </div>
      </section>

      <section className="how-band" aria-labelledby="how-heading">
        <h2 id="how-heading">Inside a two-minute rescue</h2>
        <ol className="how-list">
          <li>
            <h3>Photo Rescue</h3>
            <p>
              Crop with a rule-of-thirds grid, brightness, and contrast on a
              local canvas. A compact ONNX model scores Pawpularity and 12
              composition flags in real time. No generative alteration of the
              animal.
            </p>
          </li>
          <li>
            <h3>Bio Rescue</h3>
            <p>
              Rewrite the description in plain facts. A deterministic
              fact-checker flags contradictions against vaccination, health,
              age, gender, and fee, and a light abuse filter stops pasted or
              rushed submissions.
            </p>
          </li>
          <li>
            <h3>Simulated outcome</h3>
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
          {GALLERY_PHOTOS.map((photo) => (
            <Link
              key={photo.id}
              href={`/arena/mission/${photo.id}`}
              className="gallery-item"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath(`/photos/${photo.file}`)}
                alt={photo.alt}
                width={500}
                height={334}
              />
              <span>{photo.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
