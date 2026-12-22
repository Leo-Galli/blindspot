import { DemoNotices } from "@/components/demo-notices"

export default function ArenaPage() {
  return (
    <main id="main">
      <h1>Listing Rescue Arena</h1>
      <p className="lede">
        Channel A is free and runs in the browser. Demonstration profiles are
        synthetic. They are not PetFinder.my listings and they do not use
        competition photos or original descriptions.
      </p>
      <DemoNotices />
      <aside className="notice" aria-labelledby="debt-heading">
        <h2 id="debt-heading">Visibility Debt</h2>
        <p>
          VisibilityDebt = P(LongStay | real presentation) - P(LongStay |
          reference presentation), with the same intrinsic traits. LongStay
          means AdoptionSpeed = 4 in the historical table.
        </p>
        <p>
          This figure is an observational estimate, not a demonstrated causal
          effect. Changing a photo or a description is not shown here to cause
          a faster adoption.
        </p>
      </aside>
      <section aria-labelledby="list-heading">
        <h2 id="list-heading">Demonstration list</h2>
        <p role="status">
          No animals are listed on this shell yet. The ranked demonstration
          list is not loaded here.
        </p>
      </section>
    </main>
  )
}
