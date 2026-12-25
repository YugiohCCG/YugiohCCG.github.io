"""Refresh the passcode-to-ID lookup used by the Duelingbook deck export."""

import json
from pathlib import Path
from urllib.request import urlopen


CATALOG_URL = "https://static.duelingbook.com/cards.json"
OUTPUT = Path(__file__).resolve().parents[1] / "public/data/duelingbook-cards.json"


def main():
    with urlopen(CATALOG_URL, timeout=30) as response:
        catalog = json.load(response)

    by_passcode = {}
    for card in catalog["cards"]:
        card_id = card.get("id")
        passcode = card.get("s")
        name = card.get("n")
        if not isinstance(card_id, int) or card_id <= 0 or not name:
            continue
        if not isinstance(passcode, int) or not 0 < passcode < 100_000_000:
            continue
        # Cards with multiple artworks share a passcode. Use the first artwork ID.
        if passcode not in by_passcode or card_id < by_passcode[passcode][0]:
            by_passcode[passcode] = [card_id, name]

    if len(by_passcode) < 10_000:
        raise ValueError("Duelingbook returned an incomplete catalog")

    OUTPUT.write_text(
        json.dumps(by_passcode, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(by_passcode)} Duelingbook card IDs to {OUTPUT.name}")


if __name__ == "__main__":
    main()
