export function DemoNotices() {
  return (
    <aside className="notice notice-banner" aria-label="Demo notices">
      <div className="notice-pills" aria-hidden="true">
        <span className="pill">Simulated payments</span>
        <span className="pill">Fictional sponsors</span>
        <span className="pill">On-device photos</span>
      </div>
      <p>
        This is a static demo. Payments are simulated. Sponsors are fictional
        sponsors. Demonstration profiles, users, and bot sessions are synthetic.
      </p>
      <p>Photos stay on this device. They are not sent to a server.</p>
    </aside>
  )
}
