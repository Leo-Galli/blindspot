import Link from "next/link"
import { Reveal } from "@/components/reveal"
import { TaglineReveal } from "@/components/tagline-reveal"
import { withBasePath } from "@/lib/base-path"
import { photoById } from "@/lib/demo-catalog"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Blindspot",
  description:
    "Open a demonstration listing in the browser, improve the photo and the bio, and keep every file on this device. Payments in the demo are simulated.",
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

const FAQ = [
  {
    question: "Does a photo leave this device?",
    answer:
      "No. Photo Rescue and the Flyer Optimizer read the file in this browser. Blindspot does not upload the photo.",
  },
  {
    question: "Are the payments real?",
    answer:
      "No. Every checkout is simulated and asks for no card details. The amounts are demonstration figures.",
  },
  {
    question: "Are these PetFinder.my listings?",
    answer:
      "No. Profiles, users, and bot sessions are synthetic. Photographs come from the Oxford-IIIT Pet Dataset under CC BY-SA 4.0.",
  },
  {
    question: "Does a better photo cause a faster adoption?",
    answer:
      "The demo does not claim that. Visibility Debt is an observational estimate, not a measured cause.",
  },
  {
    question: "What can I do for free?",
    answer:
      "The Listing Rescue Arena is free. You can open a demonstration profile, adjust the photograph, and rewrite the bio.",
  },
  {
    question: "What does the flyer cost?",
    answer:
      "The Flyer Optimizer uses a simulated 3 USD checkout. No real payment is made, and the download stays in the browser.",
  },
  {
    question: "Do I need an account?",
    answer: "No. There is no sign in. Theme and mission progress stay in this browser.",
  },
  {
    question: "What happens if the bio contradicts the record?",
    answer:
      "The fact checker shows the sentence and the field. The mission stays closed until the text matches the demonstration record.",
  },
] as const

export default function Home() {
  const hero = photoById("demo-04")
  const sheet = SHEET_IDS.map((id) => photoById(id)).filter(
    (photo): photo is NonNullable<typeof photo> => Boolean(photo),
  )
  const flyerPhoto = photoById("demo-07")

  return (
    <main id="main" className="home-main landing">
      <section className="landing-hero" aria-labelledby="home-heading">
        <div className="landing-hero-copy">
          <h1 id="home-heading" className="heading-1">
            Help an unseen animal
            <br />
            {" get noticed"}
          </h1>
          <p className="body-2 landing-hero-lead">
            Open a demonstration listing, fix the photograph, and rewrite the bio
            against the record. The model runs in this browser.
          </p>
          <p className="landing-hero-action">
            <Link className="button-link" href="/arena">
              Open the Arena
            </Link>
          </p>
          <p className="caption-1 landing-proof">
            Free demo. No account. Photos stay on this device. Checkout is
            simulated.
          </p>
        </div>
        {hero ? (
          <figure className="landing-hero-visual">
            {/* Static export serves these files directly. The default Next.js image loader is unavailable. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(`/photos/${hero.file}`)}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
            />
            <figcaption className="caption-2">
              Oxford-IIIT Pet Dataset photo, CC BY-SA 4.0.
            </figcaption>
          </figure>
        ) : null}
      </section>

      <Reveal>
        <section className="landing-section" aria-labelledby="problem-heading">
          <h2 id="problem-heading" className="heading-2">
            A thin listing gets scrolled past
          </h2>
          <p className="body-3">
            When a photograph is dark and a description says little, an adoptable
            animal is easy to miss. Blindspot lets you work on that presentation
            and see the score change on this device.
          </p>
          <p className="body-3">
            Observational demo only. It does not claim that a photo or a
            description causes a faster adoption.
          </p>
        </section>
      </Reveal>

      <TaglineReveal
        lines={[
          "A listing can be complete",
          "and still stay unseen.",
        ]}
      />

      <Reveal>
        <section className="landing-section" aria-labelledby="benefits-heading">
          <h2 id="benefits-heading" className="heading-2">
            What you get from the demo
          </h2>
          <ul className="benefit-list">
            <li>
              <strong className="title-1">The score updates while you edit.</strong>
              <span className="body-3">
                A compact vision model reads the photograph in the browser and
                returns Pawpularity with 12 composition flags.
              </span>
            </li>
            <li>
              <strong className="title-1">The photo stays with you.</strong>
              <span className="body-3">
                Crop, brightness, and contrast run on a local canvas. The file
                stays in this browser.
              </span>
            </li>
            <li>
              <strong className="title-1">The bio is checked against the record.</strong>
              <span className="body-3">
                A fact checker flags a contradiction with vaccination, health,
                age, gender, or fee, and names the sentence.
              </span>
            </li>
            <li>
              <strong className="title-1">A lost pet flyer stays local too.</strong>
              <span className="body-3">
                Load your own photo, score the notice, and download PNG and PDF
                after a simulated checkout.
              </span>
            </li>
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-section" aria-labelledby="how-heading">
          <h2 id="how-heading" className="heading-2">
            Three steps in the Arena
          </h2>
          <ol className="step-list">
            <li>
              <p className="caption-1">Photo Rescue</p>
              <h3 className="heading-5">Frame the photograph</h3>
              <p className="body-3">
                Crop with a rule of thirds grid, then set brightness and
                contrast. The animal itself stays unchanged.
              </p>
            </li>
            <li>
              <p className="caption-1">Bio Rescue</p>
              <h3 className="heading-5">Rewrite against the record</h3>
              <p className="body-3">
                Write the description in plain facts. Pasted or rushed sessions
                do not unlock the next step.
              </p>
            </li>
            <li>
              <p className="caption-1">Simulated outcome</p>
              <h3 className="heading-5">Route a demonstration bounty</h3>
              <p className="body-3">
                A verified upgrade opens a simulated bounty for documented needs
                and a before and after card.
              </p>
            </li>
          </ol>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-section" aria-labelledby="gallery-heading">
          <div className="gallery-head">
            <h2 id="gallery-heading" className="heading-2">
              Demonstration profiles
            </h2>
            <Link href="/arena">Browse all 24 listings</Link>
          </div>
          <p className="body-3">
            These profiles are synthetic. The photographs are real files from an
            open dataset, not live PetFinder.my listings.
          </p>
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
                <span className="caption-1">
                  {photo.species === "cat" ? "Cat" : "Dog"} {photo.demo_id}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-section flyer-path" aria-labelledby="flyer-heading">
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
          <div>
            <h2 id="flyer-heading" className="heading-3">
              Lost a dog or a cat?
            </h2>
            <p className="body-3">
              The Flyer Optimizer is the second path. Use a photo from your
              device and keep it there.
            </p>
            <p>
              <Link className="button-secondary" href="/flyer">
                Build a flyer
              </Link>
            </p>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-section" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="heading-2">
            Questions before you start
          </h2>
          <div className="faq-list">
            {FAQ.map((item) => (
              <details key={item.question} className="faq-item">
                <summary className="title-1">{item.question}</summary>
                <p className="body-3">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="landing-close" aria-labelledby="close-heading">
          <h2 id="close-heading" className="heading-2">
            Start with a demonstration listing
          </h2>
          <p className="body-3">
            The Arena is free. No card is requested. Photos stay on this device.
            Payments shown later in the demo are simulated.
          </p>
          <p>
            <Link className="button-link" href="/arena">
              Open the Arena
            </Link>
          </p>
        </section>
      </Reveal>
    </main>
  )
}
