"""Build the MDPro4 release files from an up-to-date MDPro4 game folder.

The card scripts are fixed and tested in the game folder, so that folder, and not
the Omega conversion in package_mdpro4_ccg.py, is the source of an MDPro4 release.

Writes the public/CCG Downloads/MDPro4 files, and a payload folder that both the
offline installer and scripts/ccg-updaters/build_update_packs.py use.

CCG_Prompts.conf and CCG_Prompts.cdb are merged into strings.conf and
CCG_MDPro4.cdb: published updaters reject a manifest that names other files.
"""
from __future__ import annotations

import argparse
import re
import shutil
import sqlite3
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOWNLOADS = ROOT / "public" / "CCG Downloads" / "MDPro4"
# Published online installers always download exactly three picture archives.
PIC_PARTS = 3
MAX_PART_BYTES = 95_000_000
TOKEN = 0x4000


def write_zip(path: Path, files: list[Path], compression: int) -> None:
    with zipfile.ZipFile(path, "w", compression) as archive:
        for file in files:
            entry = zipfile.ZipInfo(file.name, (2026, 1, 1, 0, 0, 0))
            entry.compress_type = compression
            archive.writestr(entry, file.read_bytes())


def merge_database(source: Path, prompts: Path, target: Path) -> dict[int, int]:
    shutil.copyfile(source, target)
    connection = sqlite3.connect(target)
    try:
        extra = sqlite3.connect(f"{prompts.resolve().as_uri()}?mode=ro", uri=True)
        try:
            for table in ("datas", "texts"):
                for row in extra.execute(f"SELECT * FROM {table}"):
                    marks = ",".join("?" * len(row))
                    connection.execute(f"INSERT INTO {table} VALUES ({marks})", row)
        finally:
            extra.close()
        connection.commit()
        if connection.execute("PRAGMA integrity_check").fetchone() != ("ok",):
            raise ValueError("The merged card database is damaged")
        cards = dict(connection.execute("SELECT id, type FROM datas"))
        if cards.keys() != {row[0] for row in connection.execute("SELECT id FROM texts")}:
            raise ValueError("Card data and card text do not match")
        return cards
    finally:
        connection.close()


def merge_strings(source: Path, prompts: Path, target: Path) -> None:
    parts = [path.read_text(encoding="utf-8-sig").strip() for path in (source, prompts)]
    keys = [match.group(1) for match in re.finditer(r"(?m)^(!\w+ \S+)", "\n".join(parts))]
    if len(keys) != len(set(keys)):
        raise ValueError("strings.conf and CCG_Prompts.conf define the same entry")
    target.write_text("\n\n".join(parts) + "\n", encoding="utf-8", newline="\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--game", type=Path, required=True, help="MDPro4 game folder")
    parser.add_argument("--payload", type=Path, required=True, help="new folder for the installer payload")
    args = parser.parse_args()
    source = args.game / "Expansions"
    expansions = args.payload / "Expansions"
    art = args.payload / "Picture" / "Art"
    for folder in (expansions / "script", expansions / "pics", art):
        folder.mkdir(parents=True)

    cards = merge_database(source / "CCG_MDPro4.cdb", source / "CCG_Prompts.cdb", expansions / "CCG_MDPro4.cdb")
    merge_strings(source / "strings.conf", source / "CCG_Prompts.conf", expansions / "strings.conf")
    shutil.copyfile(source / "CCG_Banlist.lflist.conf", expansions / "CCG_Banlist.lflist.conf")
    playable = sorted(card for card, kind in cards.items() if not kind & TOKEN)
    for card in playable:
        shutil.copyfile(source / "script" / f"c{card}.lua", expansions / "script" / f"c{card}.lua")
        shutil.copyfile(source / "pics" / f"{card}.jpg", expansions / "pics" / f"{card}.jpg")
        shutil.copyfile(args.game / "Picture" / "Art" / f"{card}.jpg", art / f"{card}.jpg")
    for folder, pattern, target in (("script", "*.lua", expansions / "script"), ("pics", "*.jpg", expansions / "pics")):
        for file in (source / folder).glob(pattern):
            if not (target / file.name).is_file():
                raise ValueError(f"{file} belongs to no card in the database")

    for name in ("CCG_MDPro4.cdb", "strings.conf", "CCG_Banlist.lflist.conf"):
        shutil.copyfile(expansions / name, DOWNLOADS / name)
    shutil.copyfile(expansions / "strings.conf", DOWNLOADS / "test-strings.conf")
    write_zip(DOWNLOADS / "CCG_MDPro4_Database.zip", [expansions / "CCG_MDPro4.cdb"], zipfile.ZIP_DEFLATED)
    write_zip(DOWNLOADS / "CCG_MDPro4_Scripts.zip", sorted((expansions / "script").iterdir()), zipfile.ZIP_DEFLATED)
    pics = sorted((expansions / "pics").iterdir())
    size = -(-len(pics) // PIC_PARTS)
    for part in range(PIC_PARTS):
        path = DOWNLOADS / f"MDPro4_Pics_v{part + 1}.zip"
        write_zip(path, pics[part * size:(part + 1) * size], zipfile.ZIP_STORED)
        if path.stat().st_size > MAX_PART_BYTES:
            raise ValueError(f"{path.name} is too large for GitHub")
    print(f"{len(cards)} database rows, {len(playable)} cards with script, picture and art")


if __name__ == "__main__":
    main()
