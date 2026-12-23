import Link from "next/link"

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-copy">
          <p className="footer-brand">Blindspot</p>
          <p>
            Payments in this demo are simulated. Sponsor names are fictional
            sponsors. Sample profiles, users, and bot sessions are synthetic.
          </p>
          <p>
            Photos stay on this device. Blindspot does not upload a photo for
            Photo Rescue or the Flyer Optimizer.
          </p>
        </div>
        <div className="footer-links">
          <Link href="/arena">Arena</Link>
          <Link href="/flyer">Flyer Optimizer</Link>
          <Link href="/credits">Credits and license</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
      </div>
    </footer>
  )
}
