import Link from "next/link"

export default function NotFound() {
  return (
    <main id="main">
      <h1 className="heading-2">Page not found</h1>
      <p className="body-3">That address is not part of this demo.</p>
      <p>
        <Link className="button-link" href="/">
          Back to the start
        </Link>
      </p>
    </main>
  )
}
