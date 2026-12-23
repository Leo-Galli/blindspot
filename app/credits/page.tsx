import catalog from "@/public/photos/catalog.json"
import { withBasePath } from "@/lib/base-path"
import { buildPageMetadata } from "@/lib/site"

export const metadata = buildPageMetadata({
  title: "Credits and Licenses",
  description:
    "Attribution and licensing for Oxford-IIIT Pet Dataset photographs (CC BY-SA 4.0), self-hosted fonts, MIT code, and CC BY 4.0 documentation.",
  path: "/credits",
})

export default function CreditsPage() {
  return (
    <main id="main">
      <div className="page-header">
        <p className="eyebrow">Attribution and licenses</p>
        <h1>Credits</h1>
        <p className="lede">
          Public pages in this demo do not use PetFinder.my photos or listing
          text. Competition data stay inside the Kaggle notebook.
        </p>
      </div>
      <section aria-labelledby="photos-heading">
        <h2 id="photos-heading">Photographs</h2>
        <p>
          When animal photographs appear in the demo, they come from the
          Oxford-IIIT Pet Dataset, not from PetFinder.my.
        </p>
        <p>
          Dataset authors: Omkar M. Parkhi, Andrea Vedaldi, Andrew Zisserman,
          and C. V. Jawahar. The dataset was published at CVPR 2012.
        </p>
        <p>
          Official page:{" "}
          <a href="https://www.robots.ox.ac.uk/~vgg/data/pets/">
            https://www.robots.ox.ac.uk/~vgg/data/pets/
          </a>
        </p>
        <p>
          The official Visual Geometry Group page states that the dataset is
          available under a Creative Commons Attribution-ShareAlike 4.0
          International License. The copyright remains with the original owners
          of the images.
        </p>
        <p>
          License:{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">
            CC BY-SA 4.0
          </a>
          . If a photograph is cropped or otherwise adapted, that adapted file
          stays under CC BY-SA 4.0. These photographs are not relicensed as CC
          BY 4.0, and they are not covered by the MIT license of the code.
        </p>
        <p>
          A copy of the same dataset on another host may declare a different
          license. This project follows the official VGG page.
        </p>
        <p>
          The demonstration uses these resized files. Each file stays under CC
          BY-SA 4.0. The source file name is the original Oxford-IIIT file.
        </p>
        <ul className="plain-list">
          {catalog.photos.map((photo) => (
            <li key={photo.demo_id}>
              {photo.file}: {photo.source_file}, {photo.species}, {photo.license}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="fonts-heading">
        <h2 id="fonts-heading">Fonts</h2>
        <p>
          Source Sans 3 and Source Serif 4 are self-hosted from files in this
          repository. Both are licensed under the SIL Open Font License 1.1.
        </p>
        <ul>
          <li>
            <a href={withBasePath("/fonts/SourceSans3-OFL.txt")}>Source Sans 3 license</a>
          </li>
          <li>
            <a href={withBasePath("/fonts/SourceSerif4-OFL.txt")}>Source Serif 4 license</a>
          </li>
        </ul>
      </section>
      <section aria-labelledby="code-heading">
        <h2 id="code-heading">Code and documentation</h2>
        <p>
          Source code is MIT. Written documentation is CC BY 4.0. Photographs
          keep their own license.
        </p>
      </section>
    </main>
  )
}
