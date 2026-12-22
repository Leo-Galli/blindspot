import Link from "next/link"
import { DemoNotices } from "@/components/demo-notices"

export default function Home() {
  return (
    <main id="main">
      <p className="eyebrow">Listing Rescue Arena and Lost-Pet Visibility Engine</p>
      <h1>Blindspot</h1>
      <p className="lede">
        Some adoptable animals stay unseen. Blindspot is a browser demo for
        improving a listing presentation and for making a lost-pet flyer. It
        does not claim that a photo or a description causes a faster adoption.
      </p>
      <DemoNotices />
      <section className="channel-grid" aria-labelledby="channels-heading">
        <h2 id="channels-heading">Two ways to take part</h2>
        <article className="channel">
          <h3>Channel A: Listing Rescue Arena</h3>
          <p>
            Help without donating. Open a demonstration profile, then work
            through Photo Rescue and Bio Rescue in the browser.
          </p>
          <p>
            <Link className="button-link" href="/arena">
              Open the Arena
            </Link>
          </p>
        </article>
        <article className="channel">
          <h3>Channel B: Flyer Optimizer</h3>
          <p>
            For someone who has lost a dog or a cat. The photo stays on this
            device. The later checkout is simulated.
          </p>
          <p>
            <Link className="button-link" href="/flyer">
              Open the Flyer Optimizer
            </Link>
          </p>
        </article>
      </section>
      <p>
        Read the <Link href="/credits">photo credits</Link> and the{" "}
        <Link href="/privacy">privacy note</Link>.
      </p>
    </main>
  )
}
