"""Convert the Omega CCG release into an MDPro4 expansion pack.

Omega ships CCG_v1.db plus Lua that routes effect text through hidden
132/133-million carrier IDs. MDPro4 expects a normal .cdb, integer setcodes,
real-card Stringid prompts, passcode-named pics, and strings.conf.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sqlite3
import zipfile
from pathlib import Path

from package_omega_ccg_scripts import COMPATIBILITY_SCRIPT_IDS
from sync_omega_ccg_db import (
    OFFICIAL_SHARED_SET_CODES,
    OMEGA_SET_CODES,
    decode_setcodes,
    message_carrier_id,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
CARDS_PATH = REPO_ROOT / "src" / "data" / "cards.json"
CATALOG_PATH = REPO_ROOT / "src" / "data" / "archetype-catalog.json"
DOWNLOADS = REPO_ROOT / "public" / "CCG Downloads"
OMEGA_DB = DOWNLOADS / "CCG_Database" / "CCG_v1.db"
OMEGA_SCRIPTS = DOWNLOADS / "CCG_Scripts"
OMEGA_SCRIPTS_ZIP = OMEGA_SCRIPTS / "CCG_Scripts.zip"
OMEGA_BANLIST = DOWNLOADS / "CCG_Banlist" / "CCG_Banlist.lflist.conf"
OMEGA_PICS_DIR = DOWNLOADS / "YGO_Omega_Images"
MDPRO_DIR = DOWNLOADS / "MDPro4"
MDPRO_DB = MDPRO_DIR / "CCG_MDPro4.cdb"
MDPRO_DB_ZIP = MDPRO_DIR / "CCG_MDPro4_Database.zip"
MDPRO_SCRIPTS_DIR = MDPRO_DIR / "script"
MDPRO_SCRIPTS_ZIP = MDPRO_DIR / "CCG_MDPro4_Scripts.zip"
MDPRO_STRINGS = MDPRO_DIR / "strings.conf"
MDPRO_TEST_STRINGS = MDPRO_DIR / "test-strings.conf"
MDPRO_BANLIST = MDPRO_DIR / "CCG_Banlist.lflist.conf"
MDPRO_PICS_BASE = "MDPro4_Pics_v"
INSTALLER_ISS = REPO_ROOT / "scripts" / "ccg-mdpro4-installer.iss"
CARD_SCRIPT_RE = re.compile(r"^c(\d+)\.lua$")
CARRIER_MIN = 132_000_000
CARRIER_MAX = 134_000_000
CARRIER_RE = re.compile(r"\b13[23]\d{6}\b")
# YGOPro race labels use system IDs 1020+bit. IDs 1050+ are card-type labels.
CUSTOM_RACE_SYSTEM_STRINGS = {
    1046: "Cyborg",
    1047: "Magical Knight",
}


def load_cards() -> list[dict]:
    return json.loads(CARDS_PATH.read_text(encoding="utf-8"))


def setcode_blob_to_int(value: object) -> int:
    if value is None:
        return 0
    if isinstance(value, int):
        return value
    blob = bytes(value)
    packed = 0
    for index, code in enumerate(decode_setcodes(blob)[:4]):
        packed |= (code & 0xFFFF) << (16 * index)
    return packed


def unpacked_setcodes(value: object) -> list[int]:
    if value is None:
        return []
    packed = int(value)
    return [((packed >> (16 * index)) & 0xFFFF) for index in range(4) if (packed >> (16 * index)) & 0xFFFF]


def carrier_map(card_ids: set[int]) -> dict[int, int]:
    mapping: dict[int, int] = {}
    for card_id in card_ids:
        carrier = message_carrier_id(card_id)
        previous = mapping.get(carrier)
        if previous is not None and previous != card_id:
            raise ValueError(f"carrier collision: {previous} and {card_id} share {carrier}")
        mapping[carrier] = card_id
    return mapping


def rewrite_script(text: str, carriers: dict[int, int]) -> str:
    def replace(match: re.Match[str]) -> str:
        value = int(match.group(0))
        return str(carriers.get(value, value))

    return CARRIER_RE.sub(replace, text)


def omega_script_paths() -> list[Path]:
    if OMEGA_SCRIPTS_ZIP.is_file():
        return []
    return sorted(path for path in OMEGA_SCRIPTS.glob("c*.lua") if CARD_SCRIPT_RE.fullmatch(path.name))


def convert_database(source: Path, dest: Path) -> tuple[int, set[int]]:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        dest.unlink()
    src = sqlite3.connect(f"{source.resolve().as_uri()}?mode=ro", uri=True)
    out = sqlite3.connect(dest)
    used_setcodes: set[int] = set()
    try:
        src.row_factory = sqlite3.Row
        out.executescript(
            """
            CREATE TABLE datas(
                id integer primary key,
                ot integer,
                alias integer,
                setcode integer,
                type integer,
                atk integer,
                def integer,
                level integer,
                race integer,
                attribute integer,
                category integer
            );
            CREATE TABLE texts(
                id integer primary key,
                name text,
                desc text,
                str1 text, str2 text, str3 text, str4 text,
                str5 text, str6 text, str7 text, str8 text,
                str9 text, str10 text, str11 text, str12 text,
                str13 text, str14 text, str15 text, str16 text
            );
            """
        )
        rows = src.execute(
            "SELECT d.*, t.name, t.desc, t.str1, t.str2, t.str3, t.str4, t.str5, t.str6, "
            "t.str7, t.str8, t.str9, t.str10, t.str11, t.str12, t.str13, t.str14, t.str15, t.str16 "
            "FROM datas d JOIN texts t ON t.id = d.id"
        ).fetchall()
        written = 0
        for row in rows:
            card_id = int(row["id"])
            if CARRIER_MIN <= card_id < CARRIER_MAX:
                continue
            packed = setcode_blob_to_int(row["setcode"])
            used_setcodes.update(unpacked_setcodes(packed))
            out.execute(
                "INSERT INTO datas VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (
                    card_id,
                    int(row["ot"] or 0),
                    int(row["alias"] or 0),
                    packed,
                    int(row["type"] or 0),
                    int(row["atk"] or 0),
                    int(row["def"] or 0),
                    int(row["level"] or 0),
                    int(row["race"] or 0),
                    int(row["attribute"] or 0),
                    int(row["category"] or 0),
                ),
            )
            out.execute(
                "INSERT INTO texts VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    card_id,
                    row["name"],
                    row["desc"],
                    *[row[f"str{index}"] for index in range(1, 17)],
                ),
            )
            written += 1
        out.commit()
        return written, used_setcodes
    finally:
        src.close()
        out.close()


def convert_scripts(carriers: dict[int, int]) -> list[Path]:
    if MDPRO_SCRIPTS_DIR.exists():
        shutil.rmtree(MDPRO_SCRIPTS_DIR)
    MDPRO_SCRIPTS_DIR.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []

    sources: list[tuple[str, str]] = []
    if OMEGA_SCRIPTS_ZIP.is_file():
        with zipfile.ZipFile(OMEGA_SCRIPTS_ZIP) as archive:
            for name in archive.namelist():
                if CARD_SCRIPT_RE.fullmatch(Path(name).name):
                    sources.append((Path(name).name, archive.read(name).decode("utf-8")))
    else:
        for path in omega_script_paths():
            sources.append((path.name, path.read_text(encoding="utf-8")))

    if not sources:
        raise ValueError("no Omega card scripts were found to convert")

    for name, text in sources:
        dest = MDPRO_SCRIPTS_DIR / name
        dest.write_text(rewrite_script(text, carriers), encoding="utf-8", newline="\n")
        written.append(dest)

    leftover = [path.name for path in written if CARRIER_RE.search(path.read_text(encoding="utf-8"))]
    if leftover:
        raise ValueError("Omega carrier IDs remain in: " + ", ".join(leftover[:12]))
    return written


def write_zip(paths: list[Path], zip_path: Path) -> None:
    zip_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in paths:
            archive.write(path, arcname=path.name)


def catalog_names() -> dict[int, str]:
    names: dict[int, str] = {}
    reverse = {code: key for key, code in OMEGA_SET_CODES.items()}
    if CATALOG_PATH.exists():
        for entry in json.loads(CATALOG_PATH.read_text(encoding="utf-8")):
            key = re.sub(r"[^a-z0-9]", "", str(entry.get("name") or "").lower())
            code = OMEGA_SET_CODES.get(key)
            if code:
                names[code] = str(entry["name"])
    official = set(OFFICIAL_SHARED_SET_CODES.values())
    for code, key in reverse.items():
        if code in official or code in names:
            continue
        names[code] = re.sub(r"([a-z])([A-Z])", r"\1 \2", key).replace("_", " ").title()
    return names


def used_setcodes_from_cdb(path: Path) -> set[int]:
    if not path.is_file():
        return set()
    conn = sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro", uri=True)
    try:
        codes: set[int] = set()
        for (packed,) in conn.execute("SELECT setcode FROM datas"):
            codes.update(unpacked_setcodes(packed))
        return codes
    finally:
        conn.close()


def write_strings(used_setcodes: set[int] | None = None) -> None:
    codes = used_setcodes if used_setcodes is not None else used_setcodes_from_cdb(MDPRO_DB)
    names = catalog_names()
    official = set(OFFICIAL_SHARED_SET_CODES.values())
    lines = [
        "# CCG custom strings for MDPro4",
        "# Generated from the Omega CCG set-code table.",
        "",
    ]
    for code in sorted(codes):
        if code in official:
            continue
        name = names.get(code)
        if name:
            lines.append(f"!setname 0x{code:x} {name}")
    lines.extend(["", "# CCG custom races"])
    for system_id, name in CUSTOM_RACE_SYSTEM_STRINGS.items():
        lines.append(f"!system {system_id} {name}")
    lines.append("# Celestial Warrior (0x40000000) and Galaxy (0x80000000) overlap YGOPro type labels.")
    text = "\n".join(lines) + "\n"
    MDPRO_STRINGS.write_text(text, encoding="utf-8", newline="\n")
    MDPRO_TEST_STRINGS.write_text(text, encoding="utf-8", newline="\n")


def omega_pic_archives() -> list[Path]:
    pattern = re.compile(r"^YGO_Omega_Pics_v\d+\.zip$")
    return sorted(
        (path for path in OMEGA_PICS_DIR.glob("YGO_Omega_Pics_v*.zip") if pattern.fullmatch(path.name)),
        key=lambda path: int(re.search(r"_v(\d+)\.zip$", path.name).group(1)),
    )


def collect_pics(staging: Path, overwrite: bool) -> int:
    staging.mkdir(parents=True, exist_ok=True)
    archives = omega_pic_archives()
    if archives:
        for archive_path in archives:
            with zipfile.ZipFile(archive_path) as archive:
                archive.extractall(staging)
        return len([path for path in staging.iterdir() if path.is_file()])

    from export_omega_ccg_pics import export_missing_pics

    exported, _skipped = export_missing_pics(
        CARDS_PATH,
        REPO_ROOT / "public" / "assets" / "cards",
        staging,
        overwrite,
    )
    return exported + len(list(staging.glob("*.jpg")))


def split_pics(staging: Path, max_bytes: int) -> int:
    for stale in MDPRO_DIR.glob(f"{MDPRO_PICS_BASE}*.zip"):
        stale.unlink()
    files = sorted(path for path in staging.iterdir() if path.is_file())
    if not files:
        return 0
    parts: list[list[Path]] = [[]]
    current = 0
    for path in files:
        size = path.stat().st_size
        if current + size > max_bytes and parts[-1]:
            parts.append([])
            current = 0
        parts[-1].append(path)
        current += size
    for index, batch in enumerate(parts, start=1):
        zip_path = MDPRO_DIR / f"{MDPRO_PICS_BASE}{index}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for src in batch:
                archive.write(src, arcname=src.name)
        print(f"  wrote {zip_path.relative_to(REPO_ROOT)} ({len(batch)} files)")
    return len(parts)


def existing_pic_parts() -> list[Path]:
    pattern = re.compile(rf"^{re.escape(MDPRO_PICS_BASE)}\d+\.zip$")
    return sorted(
        (path for path in MDPRO_DIR.glob(f"{MDPRO_PICS_BASE}*.zip") if pattern.fullmatch(path.name)),
        key=lambda path: int(re.search(r"_v(\d+)\.zip$", path.name).group(1)),
    )


def update_pics_constant(count: int) -> None:
    if not INSTALLER_ISS.exists() or count <= 0:
        return
    text = INSTALLER_ISS.read_text(encoding="utf-8")
    updated, replacements = re.subn(r"(\bPICS_PART_COUNT\s*=\s*)(\d+)(\s*;)", rf"\g<1>{count}\g<3>", text, count=1)
    if replacements:
        INSTALLER_ISS.write_text(updated, encoding="utf-8", newline="\n")


def package_mdpro4(
    *,
    skip_db: bool,
    skip_scripts: bool,
    skip_images: bool,
    overwrite: bool,
    max_bytes: int,
) -> dict[str, int]:
    MDPRO_DIR.mkdir(parents=True, exist_ok=True)
    cards = load_cards()
    card_ids = {int(card["passcode"]) for card in cards} | set(COMPATIBILITY_SCRIPT_IDS)
    if OMEGA_DB.is_file():
        conn = sqlite3.connect(f"{OMEGA_DB.resolve().as_uri()}?mode=ro", uri=True)
        try:
            card_ids.update(
                int(row[0])
                for row in conn.execute("SELECT id FROM datas")
                if not (CARRIER_MIN <= int(row[0]) < CARRIER_MAX)
            )
        finally:
            conn.close()
    carriers = carrier_map(card_ids)
    summary = {"cards": 0, "scripts": 0, "pics": 0, "pic_parts": 0}
    used_setcodes: set[int] | None = None

    if not skip_db:
        if not OMEGA_DB.exists():
            raise SystemExit(f"Omega DB missing: {OMEGA_DB}")
        summary["cards"], used_setcodes = convert_database(OMEGA_DB, MDPRO_DB)
        write_zip([MDPRO_DB], MDPRO_DB_ZIP)
        print(f"[mdpro4] wrote {MDPRO_DB.relative_to(REPO_ROOT)} ({summary['cards']} cards)")

    if not skip_scripts:
        scripts = convert_scripts(carriers)
        write_zip(scripts, MDPRO_SCRIPTS_ZIP)
        summary["scripts"] = len(scripts)
        shutil.rmtree(MDPRO_SCRIPTS_DIR, ignore_errors=True)
        print(f"[mdpro4] wrote {MDPRO_SCRIPTS_ZIP.relative_to(REPO_ROOT)} ({summary['scripts']} scripts)")

    write_strings(used_setcodes)
    if OMEGA_BANLIST.exists():
        shutil.copy2(OMEGA_BANLIST, MDPRO_BANLIST)

    if skip_images:
        summary["pic_parts"] = len(existing_pic_parts())
        update_pics_constant(summary["pic_parts"])
    else:
        staging = REPO_ROOT / "tmp" / "mdpro4_pics"
        shutil.rmtree(staging, ignore_errors=True)
        summary["pics"] = collect_pics(staging, overwrite)
        summary["pic_parts"] = split_pics(staging, max_bytes)
        update_pics_constant(summary["pic_parts"])
        shutil.rmtree(staging, ignore_errors=True)
        print(f"[mdpro4] packed {summary['pics']} pics into {summary['pic_parts']} part(s)")

    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="Package CCG cards for MDPro4.")
    parser.add_argument("--skip-db", action="store_true")
    parser.add_argument("--skip-scripts", action="store_true")
    parser.add_argument("--skip-images", action="store_true")
    parser.add_argument("--overwrite", action="store_true")
    parser.add_argument("--max-bytes", type=int, default=95_000_000)
    args = parser.parse_args()
    package_mdpro4(
        skip_db=args.skip_db,
        skip_scripts=args.skip_scripts,
        skip_images=args.skip_images,
        overwrite=args.overwrite,
        max_bytes=args.max_bytes,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
