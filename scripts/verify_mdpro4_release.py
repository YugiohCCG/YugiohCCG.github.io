"""Audit the MDPro4 CCG expansion produced by the Omega release pipeline."""
from __future__ import annotations

import re
import sqlite3
import zipfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
DOWNLOADS = REPO_ROOT / "public" / "CCG Downloads" / "MDPro4"
DB_PATH = DOWNLOADS / "CCG_MDPro4.cdb"
SCRIPTS_ZIP = DOWNLOADS / "CCG_MDPro4_Scripts.zip"
STRINGS_PATH = DOWNLOADS / "strings.conf"
INSTALLER_ISS = REPO_ROOT / "scripts" / "ccg-mdpro4-installer.iss"
CARRIER_RE = re.compile(r"\b13[23]\d{6}\b")


def main() -> int:
    errors: list[str] = []
    if not DB_PATH.is_file():
        errors.append("MDPro4 database is missing")
    else:
        conn = sqlite3.connect(f"{DB_PATH.resolve().as_uri()}?mode=ro", uri=True)
        try:
            carriers = conn.execute(
                "SELECT COUNT(*) FROM datas WHERE id >= 132000000 AND id < 134000000"
            ).fetchone()[0]
            if carriers:
                errors.append(f"MDPro4 database still contains {carriers} Omega carrier rows")
            blob_setcodes = conn.execute(
                "SELECT COUNT(*) FROM datas WHERE typeof(setcode) = 'blob'"
            ).fetchone()[0]
            if blob_setcodes:
                errors.append("MDPro4 database still stores setcode as a blob")
            cards = conn.execute("SELECT COUNT(*) FROM datas").fetchone()[0]
            print(f"mdpro4 db: {cards} cards")
        finally:
            conn.close()

    if not SCRIPTS_ZIP.is_file():
        errors.append("MDPro4 scripts zip is missing")
    else:
        with zipfile.ZipFile(SCRIPTS_ZIP) as archive:
            leftovers = [
                name
                for name in archive.namelist()
                if name.endswith(".lua") and CARRIER_RE.search(archive.read(name).decode("utf-8"))
            ]
        if leftovers:
            errors.append("Omega carrier IDs remain in " + ", ".join(leftovers[:8]))
        else:
            print(f"mdpro4 scripts: {len(zipfile.ZipFile(SCRIPTS_ZIP).namelist())} files, carrier IDs rewritten")

    pic_parts = sorted(DOWNLOADS.glob("MDPro4_Pics_v*.zip"))
    if not pic_parts:
        errors.append("MDPro4 pic archives are missing")
    else:
        print(f"mdpro4 pics: {len(pic_parts)} part(s)")
        if INSTALLER_ISS.is_file():
            match = re.search(r"PICS_PART_COUNT\s*=\s*(\d+)", INSTALLER_ISS.read_text(encoding="utf-8"))
            if not match or int(match.group(1)) != len(pic_parts):
                errors.append("MDPro4 installer pic part count does not match the packaged archives")

    if not STRINGS_PATH.is_file() or "!setname" not in STRINGS_PATH.read_text(encoding="utf-8"):
        errors.append("MDPro4 strings.conf is missing CCG set names")

    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print("mdpro4 release audit passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
