import Link from "next/link"

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p>
          Payments in this demo are simulated. Sponsor names, when shown later,
          are fictional sponsors. Sample profiles, users, bot sessions, and
          activity are synthetic.
        </p>
        <p>
          Photos stay on this device. Blindspot does not upload a photo for
          Photo Rescue or the Flyer Optimizer.
        </p>
        <p>
          <Link href="/credits">Credits and photo license</Link>
          {" · "}
          <Link href="/privacy">Privacy</Link>
        </p>
      </div>
    </footer>
  )
}
