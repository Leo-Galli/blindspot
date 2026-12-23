export default function PrivacyPage() {
  return (
    <main id="main">
      <h1>Privacy</h1>
      <p className="lede">
        Blindspot is a static demo. Inference runs in the browser.
      </p>
      <ul className="plain-list">
        <li>No photo leaves this device, in Photo Rescue or the Flyer Optimizer.</li>
        <li>A rewritten description stays on this device. It is not sent to a server.</li>
        <li>A before and after card is drawn in this browser. The photographs are not uploaded.</li>
        <li>There is no account and no sign-in.</li>
        <li>There is no real payment and no card field. Checkout is simulated.</li>
        <li>There are no paid analytics and no profiling cookies.</li>
        <li>
          Theme choice is stored only in this browser, under the key
          blindspot-theme.
        </li>
        <li>
          Mission logs for the abuse filter stay in this browser and do not
          contain the photo.
        </li>
      </ul>
    </main>
  )
}
