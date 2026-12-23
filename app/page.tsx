import Link from "next/link"
import { DemoNotices } from "@/components/demo-notices"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Blindspot",
  description:
    "Listing Rescue Arena and Lost-Pet Visibility Engine. Improve listing presentations and create lost-pet flyers directly in the browser with simulated payments.",
  path: "/",
})

export default function Home() {
  return (
    <main id="main">
      <section className="hero" aria-labelledby="home-heading">
        <p className="eyebrow">Listing Rescue Arena and Lost-Pet Visibility Engine</p>
        <h1 id="home-heading">Blindspot</h1>
        <p className="lede">
          Some adoptable animals stay unseen. Blindspot is a browser demo for
          improving a listing presentation and for making a lost-pet flyer. It
          does not claim that a photo or a description causes a faster adoption.
        </p>
        <div className="hero-actions">
          <Link className="button-link" href="/arena">
            Open the Arena
          </Link>
          <Link className="button-secondary" href="/flyer">
            Open the Flyer Optimizer
          </Link>
        </div>
        <dl className="hero-stats" aria-label="How this demo runs">
          <div>
            <dt>Processing</dt>
            <dd>On-device ONNX</dd>
          </div>
          <div>
            <dt>Accounts</dt>
            <dd>None required</dd>
          </div>
          <div>
            <dt>Payments</dt>
            <dd>Simulated only</dd>
          </div>
        </dl>
      </section>
      <DemoNotices />
      <section className="channel-grid" aria-labelledby="channels-heading">
        <h2 id="channels-heading">Two ways to take part</h2>
        <article className="channel">
          <p className="channel-tag">Free channel</p>
          <h3>Channel A: Listing Rescue Arena</h3>
          <p>
            Help without donating. Open a demonstration profile, then work
            through Photo Rescue and Bio Rescue in the browser.
          </p>
          <ul className="channel-points">
            <li>Crop, brightness, and contrast with live ONNX scoring</li>
            <li>Factual bio rewrite checked against the record</li>
            <li>Simulated micro-bounty routed to documented needs</li>
          </ul>
          <p className="channel-cta">
            <Link className="button-link" href="/arena">
              Open the Arena
            </Link>
          </p>
        </article>
        <article className="channel">
          <p className="channel-tag">Simulated premium</p>
          <h3>Channel B: Flyer Optimizer</h3>
          <p>
            For someone who has lost a dog or a cat. The photo stays on this
            device. The later checkout is simulated.
          </p>
          <ul className="channel-points">
            <li>Upload a real photo locally without server storage</li>
            <li>Reuse the vision and bio clarity checks in-browser</li>
            <li>Download print-ready PNG and PDF flyers</li>
          </ul>
          <p className="channel-cta">
            <Link className="button-link" href="/flyer">
              Open the Flyer Optimizer
            </Link>
          </p>
        </article>
      </section>
      <p className="meta-links">
        Read the <Link href="/credits">photo credits</Link> and the{" "}
        <Link href="/privacy">privacy note</Link>.
      </p>
    </main>
  )
}
