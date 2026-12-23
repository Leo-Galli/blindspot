import { DemoNotices } from "@/components/demo-notices"
import { FlyerOptimizer } from "@/components/flyer-optimizer"

export default function FlyerPage() {
  return (
    <main id="main">
      <h1>Flyer Optimizer</h1>
      <p className="lede">
        For someone who has lost a dog or a cat. Optimize a real photograph and
        a short notice in this browser, then download a flyer after a simulated
        checkout.
      </p>
      <DemoNotices />
      <FlyerOptimizer />
    </main>
  )
}
