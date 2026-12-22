"""Copy a small Oxford-IIIT subset into public/photos for the static demo."""

from __future__ import annotations

import json
import tarfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROFILES = json.loads(
    (ROOT / "artifacts" / "visibility-debt" / "visibility_debt_demo_synthetic.json").read_text(
        encoding="utf-8"
    )
)
OUT_DIR = ROOT / "public" / "photos"
MAX_SIDE = 720
# Stock overlays are not usable in the public demo. Skip those source files.
SKIP_SOURCE_FILES = {"Abyssinian_101.jpg"}


def species_of(name: str) -> str:
    stem = Path(name).name
    return "cat" if stem[:1].isupper() else "dog"


def main(archive: Path) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    cats: list[str] = []
    dogs: list[str] = []
    with tarfile.open(archive, "r:gz") as bundle:
        members = [
            member
            for member in bundle.getmembers()
            if member.isfile() and member.name.lower().endswith(".jpg")
        ]
        members.sort(key=lambda member: member.name)
        for member in members:
            if Path(member.name).name in SKIP_SOURCE_FILES:
                continue
            kind = species_of(member.name)
            if kind == "cat":
                cats.append(member.name)
            else:
                dogs.append(member.name)

        photos = []
        cat_index = 0
        dog_index = 0
        for profile in PROFILES["profiles"]:
            want_cat = profile["Type"] == 2
            pool = cats if want_cat else dogs
            index = cat_index if want_cat else dog_index
            if index >= len(pool):
                raise SystemExit("Not enough Oxford-IIIT photos for the demonstration list.")
            member_name = pool[index]
            if want_cat:
                cat_index += 1
            else:
                dog_index += 1
            extracted = bundle.extractfile(member_name)
            if extracted is None:
                raise SystemExit(f"Could not read {member_name}")
            image = Image.open(extracted).convert("RGB")
            image.thumbnail((MAX_SIDE, MAX_SIDE))
            filename = f"{profile['demo_id']}.jpg"
            image.save(OUT_DIR / filename, format="JPEG", quality=86, optimize=True)
            species = "cat" if want_cat else "dog"
            photos.append(
                {
                    "demo_id": profile["demo_id"],
                    "file": filename,
                    "species": species,
                    "source_file": Path(member_name).name,
                    "alt": f"Demonstration photograph of a {species} from the Oxford-IIIT Pet Dataset.",
                    "license": "CC BY-SA 4.0",
                    "width": image.width,
                    "height": image.height,
                }
            )

    catalog = {
        "source": "Oxford-IIIT Pet Dataset",
        "official_page": "https://www.robots.ox.ac.uk/~vgg/data/pets/",
        "license": "CC BY-SA 4.0",
        "note": "These photographs are a small subset for the public demo. They are not PetFinder.my photos and they are not competition data. Adapted files stay under CC BY-SA 4.0.",
        "photos": photos,
    }
    (OUT_DIR / "catalog.json").write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(photos)} photographs")


if __name__ == "__main__":
    import sys

    if len(sys.argv) != 2:
        raise SystemExit("usage: python scripts/prepare-demo-photos.py <images.tar.gz>")
    main(Path(sys.argv[1]))
