import { DemoNotices } from "@/components/demo-notices"
import { FlyerOptimizer } from "@/components/flyer-optimizer"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Flyer Optimizer",
  description:
    "Optimize a real lost-pet photograph and notice directly in the browser, then download PNG and PDF flyers after a simulated checkout.",
  path: "/flyer",
})

export default function FlyerPage() {
  return (
    <main id="main">
      <div className="page-header">
        <p className="eyebrow">Channel B · On-device flyer tool</p>
        <h1>Flyer Optimizer</h1>
        <p className="lede">
          For someone who has lost a dog or a cat. Optimize a real photograph and
          a short notice in this browser, then download a flyer after a simulated
          checkout.
        </p>
      </div>
      <DemoNotices />
      <FlyerOptimizer />
    </main>
  )
}
