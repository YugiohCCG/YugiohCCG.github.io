"""Collect the MDPro4 bots that the installer and the updater give to players.

The bots are built and tested in the AquamarineBot folder of a game folder. That
folder also holds backups, logs, sources and test builds, so this takes only the
files named here. Each must also match $botFiles in ccg-updaters/update.ps1.
"""
from __future__ import annotations

import argparse
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
README = ROOT / "ccg-mdpro4-bots" / "READ ME.txt"
ENGINE = ["WindBot.exe", "WindBot.exe.config", "Dialogs/default.json", "x64/sqlite3.dll", "x86/sqlite3.dll"]
# The regular Shining Brigade bot is not given to players, only Shining Brigade Master.
# Its deck list stays, because the Master compares opponents' cards with it.
LEFT_OUT = {"Start Shining Brigade Bot.bat"}

DECK_FOLDERS = "..\\..\\..\\Data\\Windbot\\Decks\n..\\..\\Decks\n"


def bot_files(bots: Path) -> list[str]:
    names = ["AquamarineHelper.exe", "LICENSE", "Turn ON bots in Solo.bat", "Turn OFF bots in Solo.bat", *ENGINE]
    names += [p.name for p in bots.glob("Start * Bot.bat") if p.name not in LEFT_OUT]
    names += [f"Decks/{p.name}" for p in bots.glob("Decks/*.ydk") if not p.stem.endswith("_Original")]
    names += [f"Master/{name}" for name in ENGINE]
    names += [f"Master/Decks/{p.name}" for p in bots.glob("Master/Decks/*.ydk")]
    brain = bots / "Master" / "Brain"
    # paths.txt lists the data files brain.exe opens. Anything with a folder belongs to the game.
    data = [line.strip() for line in (brain / "paths.txt").read_text().splitlines() if line.strip()]
    names += ["Master/Brain/brain.exe", "Master/Brain/paths.txt"]
    names += [f"Master/Brain/{name}" for name in data if "\\" not in name]
    names += [f"Master/Brain/{p.name}" for p in brain.iterdir() if re.search(r"\.pol(\.v)?$", p.name)]
    return sorted(names)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--game", type=Path, required=True, help="MDPro4 game folder with the finished bots")
    parser.add_argument("--core-license", type=Path, required=True, help="LICENSE of the duel engine inside brain.exe")
    parser.add_argument("--payload", type=Path, required=True, help="new folder for the bots")
    args = parser.parse_args()
    source = args.game / "AquamarineBot"
    target = args.payload / "AquamarineBot"
    target.mkdir(parents=True)
    updater = (ROOT / "ccg-updaters" / "update.ps1").read_text(encoding="utf-8-sig")
    block = updater[updater.index("$botFiles ="):updater.index("# The bot rewrites")]
    allowed = re.compile("".join(re.findall(r"'([^']*)'", block)))
    helper = (source / "AquamarineHelper.exe").read_bytes()
    if "quiet".encode("utf-16-le") not in helper:
        raise ValueError("AquamarineHelper.exe has no quiet setup, which the installer and the updater need")

    for name in bot_files(source):
        (target / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, target / name)
    shutil.copyfile(README, target / "READ ME.txt")
    # The bot guesses the opponent's deck from the lists in these folders. Players' own
    # Deck folder is left out, and READ ME.txt says how to add it.
    (target / "Master" / "Brain" / "folders.txt").write_text(DECK_FOLDERS, encoding="ascii", newline="\r\n")
    shutil.copyfile(args.core_license, target / "Master" / "LICENSE")
    files = [p for p in target.rglob("*") if p.is_file()]
    for file in files:
        path = file.relative_to(args.payload).as_posix()
        if not allowed.fullmatch(path) or not file.stat().st_size:
            raise ValueError(f"The updater would reject {path}")
    print(f"{len(files)} files, {sum(f.stat().st_size for f in files):,} bytes")


if __name__ == "__main__":
    main()
