from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import shutil
import sqlite3
from official_omega_reference import official_database
import unicodedata
import zlib
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CARDS_PATH = REPO_ROOT / "src" / "data" / "cards.json"
DEFAULT_DB_PATH = Path(r"C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Databases\CCG_v1.db")
DEFAULT_OFFICIAL_DB_PATH = official_database()
DEFAULT_OUTPUT_DIR = REPO_ROOT / "scripts" / "output"
DEFAULT_MAP_PATH = DEFAULT_OUTPUT_DIR / "CCG_v1_id_map.json"
DEFAULT_BACKUP_DIR = DEFAULT_OUTPUT_DIR / "db_backups"


TYPE_BITS = {
    "Monster": 0x1,
    "Spell": 0x2,
    "Trap": 0x4,
    "Normal": 0x10,
    "Effect": 0x20,
    "Fusion": 0x40,
    "Ritual": 0x80,
    "Spirit": 0x200,
    "Union": 0x400,
    "Gemini": 0x800,
    "Tuner": 0x1000,
    "Synchro": 0x2000,
    "Token": 0x4000,
    "Quick-Play": 0x10000,
    "Continuous": 0x20000,
    "Equip": 0x40000,
    "Field": 0x80000,
    "Counter": 0x100000,
    "Flip": 0x200000,
    "Toon": 0x400000,
    "Xyz": 0x800000,
    "Pendulum": 0x1000000,
    "Special Summon": 0x2000000,
    "Link": 0x4000000,
}

# Omega transports effect descriptions as signed 32-bit integers. A normal
# aux.Stringid(card_id, slot) key is card_id * 16 + slot, so the documented
# 210m-259m custom-card range always overflows. Current Omega builds then route
# negative keys to the system-string branch instead of card localization.
#
# Each real CCG card gets a hidden, signed-safe prompt carrier whose str1..str16
# values duplicate the real card's strings. Omega displays the carrier name in
# activation prompts, so carriers deliberately use the source card's real name.
# The 132m-133m range is empty in the current official DB.
MESSAGE_CARRIER_BASE = 132_000_000
MESSAGE_CARRIER_MODULUS = 2_000_000
MAX_SIGNED_STRING_CARD_ID = (2**31 - 1) // 16
MESSAGE_CARRIER_OT = 4
MESSAGE_CARRIER_TYPE = TYPE_BITS["Monster"] | TYPE_BITS["Token"]

ATTRIBUTE_BITS = {
    "EARTH": 0x1,
    "WATER": 0x2,
    "FIRE": 0x4,
    "WIND": 0x8,
    "LIGHT": 0x10,
    "DARK": 0x20,
    "DIVINE": 0x40,
    "NATURE": 0x80,
    "ELECTRIC": 0x100,
    "METAL": 0x200,
    "ICE": 0x400,
}

RACE_BITS = {
    "Warrior": 0x1,
    "Spellcaster": 0x2,
    "Fairy": 0x4,
    "Fiend": 0x8,
    "Zombie": 0x10,
    "Machine": 0x20,
    "Aqua": 0x40,
    "Pyro": 0x80,
    "Rock": 0x100,
    "Winged Beast": 0x200,
    "Plant": 0x400,
    "Insect": 0x800,
    "Thunder": 0x1000,
    "Dragon": 0x2000,
    "Beast": 0x4000,
    "Beast-Warrior": 0x8000,
    "Dinosaur": 0x10000,
    "Fish": 0x20000,
    "Sea Serpent": 0x40000,
    "Reptile": 0x80000,
    "Psychic": 0x100000,
    "Divine-Beast": 0x200000,
    "Creator God": 0x400000,
    "Wyrm": 0x800000,
    "Cyberse": 0x1000000,
    "Illusion": 0x2000000,
    "Cyborg": 0x4000000,
    "Magical Knight": 0x8000000,
    "Celestial Warrior": 0x40000000,
    "Galaxy": 0x80000000,
}

LINK_ARROW_BITS = {
    "BL": 0x1,
    "down-left": 0x1,
    "B": 0x2,
    "down": 0x2,
    "BR": 0x4,
    "down-right": 0x4,
    "L": 0x8,
    "Left": 0x8,
    "R": 0x20,
    "Right": 0x20,
    "TL": 0x40,
    "up-left": 0x40,
    "T": 0x80,
    "up": 0x80,
    "Top": 0x80,
    "TR": 0x100,
    "up-right": 0x100,
}

TREATED_AS_RE = re.compile(
    r"(?:always|also(?:\s+always)?)\s+treated\s+as\s+an?\s+\"([^\"]+)\"\s+card",
    re.IGNORECASE,
)

OFFICIAL_SHARED_SET_CODES = {
    "vylon": 0x30,
    "fiendsmith": 0x1B0,
    "floowandereeze": 0x16D,
    "vanquishsoul": 0x195,
    "symphonicwarrior": 0x1066,
    "sylvan": 0x90,
    "gladiator": 0x19,
    "gladiatorbeast": 0x1019,
    "altergeist": 0x103,
    "cardian": 0xE6,
    "flowercardian": 0xE6,
    "chaos": 0xCF,
    "gaia": 0xBD,
    "gaiathefierceknight": 0xBD,
    "galaxy": 0x7B,
    "ghostrick": 0x8D,
    "ghoti": 0x18A,
    "harpie": 0x64,
    "kuriboh": 0xA4,
    "myutant": 0x157,
    "nemleria": 0x191,
    "nephthys": 0x11F,
    "orcust": 0x11B,
    "pendulum": 0xF2,
    "phantasmspiral": 0xFA,
    "prophecy": 0x6E,
    "rankupmagic": 0x95,
    "reactor": 0x63,
    "redeyes": 0x3B,
    "stardust": 0xA3,
    "starryknight": 0x159,
    "thunderdragon": 0x11C,
    "ursarctic": 0x163,
    "vampire": 0x8E,
    "ashened": 0x1AD,
    "crusadia": 0x116,
    "dinomorphia": 0x173,
    "krawler": 0x104,
    "machina": 0x36,
    "vaylantz": 0x17D,
    "worldlegacy": 0xFE,
}

OMEGA_SET_CODES = {
    "hadalpod": 0x34FE,
    "drytron": 0x154,
    "azamina": 0x1BC,
    "sinfulspoils": 0x19E,
    "magic": 0x34FD,
    "axolittle": 0x34FC,
    "ancientgear": 0x7,
    "amazement": 0x15B,
    **OFFICIAL_SHARED_SET_CODES,
    "rroot": 0xA110,
    "underroot": 0xA111,
    "overroot": 0xA112,
    "afterroot": 0xA113,
    "killamity": 0xA120,
    "kaliyuga": 0xA121,
    "terrarumian": 0xA122,
    "darkswamp": 0xA123,
    "hydra": 0xA124,
    "grayscale": 0x575D,
    "leet": 0xFE88,
    "scarstech": 0x52F8,
    "adamantiosthedarkarmor": 0x920D,
    "phlogistondragon": 0x0F78,
    "phlogisticuprising": 0x6F9E,
    "phlogistonsroar": 0x4376,
    "aldrez": 0xC1C,
    "frute": 0x813,
    "niuhao": 0xB69,
    "toproto": 0xE80D,
    "stellaer": 0xE40D,
    "ataxia": 0x7398,
    "thehallowedscripts": 0x59C4,
    "taxis": 0x27E9,
    "dysmandr": 0x0A6B,
    "stellar": 0x257C,
    "eldora": 0x0738,
    "wickedpuppeteer": 0xE0A9,
    "virpedicaemortis": 0x39E2,
    "nautica": 0x08F0,
    "bob": 0x92B1,
    "cryingchaos": 0x6F4,
    "shiningbrigade": 0x7a34,
    "windborne": 0x21FC,
    "chronosaur": 0xdae7,
    "aquamarine": 0xf3c,
    "ohmen": 0x8de0,
    "ohmenchanic": 0x8de1,
    "arckcestial": 0x4ac0,
    "bau": 0xba8,
    "bauy": 0xba8,
	"halloween": 0xFB6D,
	"skewy": 0xAC74,
	"crewal": 0xE2F,
    "gravinity": 0x760,
    "galactica": 0x9C9,
    "eclipse": 0xF2F4,
    "eclipseobserver": 0xEB17,
    "azrynior": 0x2159,
    "sacredtreasure": 0x8A20,
    "talismandrakearms": 0x452F,
    "aipex": 0x715B,
    "recollection": 0x6167,
    "aerocat": 0x3DE1,
    "pyre": 0x3135,
}

# These named sub-series share a broader primary archetype in cards.json but
# are independently referenced by card text. Giving them a secondary setcode
# avoids closed card-code lists and automatically supports future members.
NAME_BASED_ARCHETYPE_PATTERNS = (
    ("symphonicwarrior", r"\bSymphonic Warrior\b"),
    ("nephthys", r"\bNephthys\b"),
    ("sylvan", r"\bSylvan\b"),
    ("rroot", r"\b(?:Underroot|Overroot|Afterroot)\b"),
    ("underroot", r"\bUnderroot\b"),
    ("overroot", r"\bOverroot\b"),
    ("afterroot", r"\bAfterroot\b"),
    ("killamity", r"\bKillamity\b"),
    ("kaliyuga", r"\bKali Yuga\b"),
    ("terrarumian", r"\bTerrarumian\b"),
    ("darkswamp", r"\bDark Swamp\b"),
    ("hydra", r"\bHydra\b"),
    ("rankupmagic", r"\bRank-Up-Magic\b"),
    ("eclipseobserver", r"\bEclipse Observer\b"),
    ("azrynior", r"\bAzrynior\b"),
    ("sacredtreasure", r"\bSacred Treasure\b"),
    ("talismandrakearms", r"\bTalismandrake Arms\b"),
    ("aipex", r"\bA\.I\.P Ex\b"),
    ("recollection", r"\bRecollection\b"),
    ("crusadia", r"\bCrusadia\b"),
    ("machina", r"\bMachina\b"),
    ("worldlegacy", r"\bWorld Legacy\b"),
)

# "Chapter II Verse IV" is explicitly included by the Ataxia support card,
# while retaining "The Hallowed Scripts" as its primary series.
ADDITIONAL_CARD_SET_CODES = {
    259132086: (444,),
    259678240: (414, 444),
    259627399: (414, 444),
    259950225: (414, 444),
    **{code: (0xA123,) for code in range(239935093, 239935103)},
    284636661: (0x0F3C,),  # Aquamarine Seagrass Zostera
    284636662: (0x0F3C,),  # Aquamarine Coral Krait
    284636663: (0x0F3C,),  # Aquamarine Seafan Gorgonia
    284636664: (0x0F3C,),  # Aquamarine Sand Clypeasteria
    284636665: (0x0F3C,),  # Aquamarine Aquasanctuary
    284636666: (0x0F3C,),  # Aquamarine Bubble Colony
    244161941: (0x195,),  # Vanquish Soul Brawl
    238274857: (0x30,),  # Vylon Chevron
    238274858: (0x30,),  # Vylon Glome
    238274859: (0x30,),  # Vylon Volt
    238274860: (0x30,),  # Vylon Torus
    238274861: (0x30, 0x53),  # Vylon's Aid: also Constellar (source says "alway")
    238274862: (0x30,),  # Vylon Observatory
    238274863: (0x30,),  # Vylon Eta
    241957394: (0x7398,),
    257549955: (0xE40D,),
    259214334: (0xE40D,),
    254065048: (0x7398,),
    248638801: (0x00CF,),
    251331463: (0xF2F4,),
}

TRAP_MONSTER_DATA_OVERRIDES = {
    # A Trap's database type stays Trap; AddMonsterAttribute reads these stats
    # when its activation Special Summons it as a monster.
    284636661: {"atk": 500, "def": 2300, "level": 6, "race": RACE_BITS["Aqua"], "attribute": ATTRIBUTE_BITS["WATER"]},
}

# Alternate passcodes retained for backwards-compatible decks and replays. These
# receive full database metadata and point at the current card through ``alias``.
COMPATIBILITY_CARD_ALIASES = {
    210678856: 259920959,  # Aquamarine Reef Hapalochlena
}

# Rows kept by older Omega DBs but not shipped with the current release assets.
RELEASE_EXCLUDED_LEGACY_IDS = {
    220812388: "Ash Blossom & Joyous Spring",
    239482600: "Pumqueen the Queen of Ghosts",
    242053169: "Bobbie Bluefin & the Nautical Nocrturnes",
    242748764: "Carina, Frogotten of Eldora",
    246320447: "The Forbidden Frute",
    247646578: "Stellaer of the Sky",
    247650478: "The Fruted Path",
    254434619: "Arckcestial Crystal Shard",
}

EXTRA_TOKEN_CARDS = [
    {
        "id": 239935103,
        "name": "Hydra Head Token",
        "desc": 'Special Summoned by the effect of "Terrifying Hydra".',
        "setcode": OMEGA_SET_CODES["hydra"],
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 0,
        "def": 0,
        "level": 1,
        "race": RACE_BITS["Reptile"],
        "attribute": ATTRIBUTE_BITS["WATER"],
    },
    {
        "id": 239823001,
        "name": "Pyre Token",
        "desc": 'Special Summoned by the effect of "Devotee of the Pyre".',
        "setcode": 0,
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 0,
        "def": 0,
        "level": 1,
        "race": RACE_BITS["Pyro"],
        "attribute": ATTRIBUTE_BITS["FIRE"],
    },
    {
        "id": 98090004,
        "name": "Grayscale Token",
        "desc": 'Special Summoned by the effect of "Grayscale Awakening: Revelation".',
        "setcode": OMEGA_SET_CODES["grayscale"],
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 800,
        "def": 800,
        "level": 4,
        "race": RACE_BITS["Fiend"],
        "attribute": ATTRIBUTE_BITS["LIGHT"],
    },
    {
        "id": 217700539,
        "name": "Aldrez Token",
        "desc": 'Special Summoned by the effect of "Aldrez Blitz".',
        "setcode": OMEGA_SET_CODES["aldrez"],
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 1000,
        "def": 1000,
        "level": 4,
        "race": RACE_BITS["Spellcaster"],
        "attribute": ATTRIBUTE_BITS["DARK"],
    },
    {
        "id": 222257686,
        "name": "Guidance Token",
        "desc": 'Special Summoned by the effect of "Branching to Guidance".',
        "setcode": 0,
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 0,
        "def": 0,
        "level": 1,
        "race": RACE_BITS["Spellcaster"],
        "attribute": ATTRIBUTE_BITS["LIGHT"],
    },
    {
        "id": 240299293,
        "name": "Protogenic Essence Token",
        "desc": 'Special Summoned by the effect of "To Proto" cards.',
        "setcode": OMEGA_SET_CODES["toproto"],
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 0,
        "def": 0,
        "level": 1,
        "race": RACE_BITS["Galaxy"],
        "attribute": ATTRIBUTE_BITS["LIGHT"],
    },
    {
        "id": 234178974,
        "name": "Puppet Token",
        "desc": 'Special Summoned by the effect of "Wicked Puppeteer" cards.',
        "setcode": OMEGA_SET_CODES["wickedpuppeteer"],
        "type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
        "atk": 1500,
        "def": 200,
        "level": 4,
        "race": RACE_BITS["Warrior"],
        "attribute": ATTRIBUTE_BITS["DARK"],
    },
	{
		"id": 238064523,
		"name": "Winborne Swallow Token",
		"desc": 'Special Summoned by the effect of "Windborne Galesong Flock".',
		"setcode": OMEGA_SET_CODES["windborne"],
		"type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
		"atk": 1000,
		"def": 1000,
		"level": 4,
		"race": RACE_BITS["Winged Beast"],
		"attribute": ATTRIBUTE_BITS["WIND"],
	},
	{
		"id": 229021850,
		"name": "Galactican Machinator Token",
		"desc": 'Special Summoned by the effect of "Galacticanes Venatici".',
		"setcode": OMEGA_SET_CODES["galactica"],
		"type": TYPE_BITS["Monster"] | TYPE_BITS["Normal"] | TYPE_BITS["Token"],
		"atk": 1000,
		"def": 0,
		"level": 4,
		"race": RACE_BITS["Machine"],
		"attribute": ATTRIBUTE_BITS["LIGHT"],
	},
]

CARD_STRING_OVERRIDES = {
    "hadalpodallure": ["Activate Hadalpod Allure", "Send a Hadalpod monster to activate this turn", "Shuffle two banished traps and take control of a monster", "Banish Allure and send a Hadalpod card to Set a Trap"],
    "hadalpodambience": ["Activate Hadalpod Ambience", "Send a Hadalpod monster to activate this turn", "Add a Hadalpod monster from the Deck", "Banish Ambience and send a Hadalpod card to send two opposing monsters"],
    "hadalpodbaby": ["Send a face-up Continuous Trap to Special Summon Baby", "Add a Hadalpod card from the Deck", "Return Baby to your hand"],
    "hadalpodbioluminescent": ["Send a Trap to Special Summon Bioluminescent", "Send another Hadalpod monster from the Deck and draw one", "Shuffle Bioluminescent into the Deck and draw one"],
    "hadalpodchallenge": ["Activate Hadalpod Challenge", "Send a Hadalpod monster to activate this turn", "Send a Hadalpod card and recover a Hadalpod card", "Banish Challenge and send a Hadalpod card to banish an opposing card"],
    "hadalpodconstrictor": ["Send a Trap to Special Summon Constrictor", "Set a Hadalpod Continuous Trap", "Shuffle Constrictor into the Deck and draw one"],
    "hadalpodlurker": ["Send a Trap to Special Summon Lurker", "Banish a Hadalpod card and Set a Spell or Trap", "Shuffle Lurker into the Deck and draw one"],
    "hadalpodshell": ["Send a Trap to Special Summon Shell", "Send a Hadalpod Trap from the Deck to the GY", "Shuffle Shell into the Deck and draw one"],
    "hadalpodtrench": ["Activate Hadalpod Trench", "Set a Hadalpod Continuous Trap?", "Shuffle one card from each GY into the Deck"],
    "drytronabell": ["Shuffle Drytron monsters into the Deck to Ritual Summon a Drytron monster"],
    "drytronepsilontyl": ["Tribute a Drytron or Ritual monster to Special Summon Epsilon Tyl", "Add a Drytron Spell or Trap from the Deck?"],
    "drytronshootingstar": ["Target a monster and send a Drytron to boost its ATK", "Banish this card to Set a Drytron Trap from the Deck"],
    "azaminaforest": ["Set 2 Sinful Spoils Spells or Traps?", "Cannot activate or send to the GY to activate a card or effect", "Banish a White Forest card, then add an Azamina Spell or Trap"],
    "azaminaigniskenai": ["Set an Azamina or Sinful Spoils card from your GY", "Send a Spell or Trap to the GY", "Special Summon the sent monster?", "Place Igni Skenai as a Continuous Spell"],
    "azaminaqueenofthesinfulspoils": ["Discard a Sinful Spoils card and Special Summon Queen", "Place a monster as a Sinful Spoils Continuous Spell", "Add an Azamina Spell from your Deck or GY"],
    "incompletesinfulspoilsezli": ["Send an Azamina card and apply its origin effect", "Set differently named Azamina Spells or Traps", "Set another Azamina Spell or Trap?", "This card can be activated this turn"],
    "onemagician": ["Send a monster you control to the GY to Special Summon One \u2605 Magician", "Return One \u2605 Magician and draw an extra card for your next normal draw, then bottom one"],
    "twomagician": ["Return Two \u2605 Magician to the Extra Deck and apply one effect", "Draw an extra card for your next normal draw, then bottom one card", "Change all opposing monsters to Defense Position"],
    "threemagician": ["Return Three \u2605 Magician to the Extra Deck and apply one effect", "Draw an extra card for your next normal draw", "Change all opposing monsters to Defense Position", "Conduct up to two Normal Summons or Sets during your next turn"],
    "allmagician": ["Return All \u2605 Magician to the Extra Deck and apply two effects in sequence", "Skip drawing two cards and bottoming one", "Skip turning opposing monsters face-down", "Skip the next Standby Phase Special Summon", "Special Summon one monster from your hand?"],
    "infinitemagic": ["Activate Infinite \u2605 Magic", "Draw one card, then put one hand card on the bottom of the Deck?", "Special Summon a lower-Level or lower-Link Rating \u2605 Magic monster, then Set this card"],
    "astralgazer": ["Add or Set a Spell or Trap that lists \u2605 Magic", "Set the selected card?", "Special Summon Astral \u2605 Gazer from the GY"],
    "anaxolittleadventure": ["Show Axolittle Spells and negate an opposing card", "Reveal 1 Axolittle Spell in your hand", "Show 3 differently named Axolittle Spells", "Return Adventure from your GY to your hand", "Return a Set card or an Axolittle card?"],
    "anaxolittlebowl": ["Summon The Axolittle, then Set an Axolittle Spell", "Banish Bowl and return a Spell or Trap", "This Spell cannot be activated this turn"],
    "anaxolittlepainting": ["Return a controlled Axolittle or Set card", "Reveal 2 Axolittle cards and take control?", "Reveal an Axolittle card and Set Painting"],
    "anaxolittlepond": ["Return a card you control", "Reveal an Axolittle Spell and gain 1000 LP?", "Return or shuffle cards Set by an effect"],
    "anaxolittlerest": ["Activate An Axolittle Rest", "Reveal a card in your hand?", "Send an Axolittle card to the GY, then draw", "Set an Axolittle Spell and Set Rest again", "Rest cannot be activated this turn"],
    "anaxolittlescoop": ["Banish a monster", "Give an Axolittle monster the original ATK?", "Banish Scoop and Set an Axolittle Spell"],
    "anaxolittletown": ["Add The Axolittle or an eligible Axolittle Spell", "Negate an opposing monster until the end of this turn"],
    "theaxolittle": ["Reveal The Axolittle, Set a Spell, then Special Summon", "Return a Spell or Trap to the hand", "Banish a Spell from your GY and recover The Axolittle"],
    "ancientgearassault": ["Destroy opposing Spells and Traps", "Destroy all opposing Spells and Traps instead?", "Banish Assault and recover an Ancient Gear Spell or Trap"],
    "amazementamazinginvitation": [
        "Add 1 Arlekino monster from your Deck or GY to your hand",
        "Reveal another Trap to activate Amazement Amazing Invitation",
        "Banish this card from your GY and Set your Attraction Traps",
        "Equip an Attraction Trap from your hand or GY to a face-up monster?",
    ],
    "amazementanimatorstella": [
        "Reveal this card in your hand and apply its effect for this turn",
        "Set your equipped Attraction Trap",
        "The Trap Set by Stella can be activated this turn",
        "Set a differently named Attraction Trap from your Deck or GY?",
    ],
    "floowandereezeandthehotwinds": ["Choose an effect", "Banish a hand card; return this card", "Place a Field or Continuous Spell", "Banish both monsters", "Apply both effects"],
    "floowandereezeandthemagnificentsky": ["Banish materials to Tribute Summon", "Change a Defense Position monster to Attack Position"],
    "floowandereezeandthemythicjourney": ["Banish this card instead of destroying a card"],
    "fiendsmithssoprana": ["Send a Fiendsmith from Extra Deck; optionally return a card", "Summon a LIGHT Fiend Monster Card from your Spell/Trap Zone", "Return an opponent field or GY card?"],
    "fiendsmithsoffertorium": ["Summon Fiendsmith Engraver; optionally Link Summon", "Banish this card; Set a Fiendsmith Trap", "Link Summon a Fiendsmith monster?"],

    "terrifyinghydra": ["Summon Hydra Head Tokens or revive in the center zone", "Destroy all opponent field cards"],
    "kaliyugajakarta": ["Negate an opponent Spell/Trap effect", "Banish a card from either GY", "Take 2000 damage", "Banish this card face-down"],
    "azalethesylvanhighsovereign": ["Detach materials; excavate and revive Sylvans", "Excavate until a non-Plant; destroy opponent cards", "Select excavated cards to keep on top"],
    "rubykillamityconvergence": ["Negate all opponent face-up cards", "Attach up to 4 own cards including a Killamity monster", "Attach opponent Monster, Spell and/or Trap cards?"],
    "moltenzoictristegsaurus": ["Destroy your monster and an opponent card; summon from each GY", "Revive this card at the next Battle Phase"],
    "skullunderseamelanocetus": ["Banish a Fish; draw 1", "Banish an opponent field card?", "Tribute a Fish; revive and banish an opponent GY card"],
    "killamitypine": ["Special Summon this card from hand", "Xyz Summon a Rank 12 monster?", "Revive this card and a Rank 12 Xyz; negate their effects"],
    "killamityazure": ["Discard 1 card; revive this card", "Return an opponent monster to hand", "Detach 1 material instead of Level/Rank 12 destruction?"],
    "killamitygoldenrod": ["Special Summon this card from hand", "Set a Killamity Spell/Trap from Deck", "Attach this card to a Rank 12 Xyz", "Grant the Deck summon effect?", "Detach a monster; summon a different-Attribute Killamity monster"],
    "killamityash": ["Send a Level 12 Deck monster; Special Summon this card", "Special Summon a Killamity monster from hand or GY"],
    "killamitycrimson": ["Reveal a Rank 12 Xyz; Special Summon this card", "Add another Killamity monster from Deck"],
    "killamityshowdown": ["Attach a matching opponent monster to a Rank 12 Xyz", "Banish this card; negate an opponent face-up card this turn"],
    "killamityapparition": ["Reveal a monster; search a different-Attribute Killamity monster", "Banish this card and detach 1 Rank 12 material; draw", "Draw 1 more card?"],
    "perseveranceofthehydrasheart": ["Revive or place a WATER Reptile; destroy your WATER Reptile card", "Special Summon the selected monster", "Place as Continuous Spell", "Banish this card instead of your WATER Reptile card?"],
    "terrifyingfogofthedarkswamp": ["Negate the effect; destroy its card and your WATER Reptile card", "Banish 2 GY cards; recover a Dark Swamp Spell"],
    "threeheadedsnakeoftheswamp": ["Place a WATER Reptile; add a low-Level Swamp-mentioning monster", "Recover a banished WATER Reptile after Fusion material banishment", "Add the selected monster to hand", "Place the selected monster as Continuous Spell"],
    "heartofthehydra": ["Send another Deck WATER Reptile; place this card as Continuous Spell", "Add a Dark Swamp Spell/Trap from Deck"],
    "terrifyingdarkswamp": ["Place a Deck WATER Reptile as a Continuous Spell", "Destroy a battling Hydra", "Change the opponent monster ATK/DEF to 0?", "Shuffle up to 2 banished WATER Reptiles into Deck"],
    "rageoftheterrifyingdarkswamp": ["Destroy a WATER Reptile from hand, field or Deck", "Destroy another field card?", "Banish this card instead of losing Terrifying Dark Swamp?"],
    "kaliyugaahimsakajustijhn": ["Xyz Summon using a FIRE Xyz revived this turn", "Draw 1 card; gain 1000 LP", "Revive after Kali Yuga effect destruction", "Shuffle a FIRE monster with a Level into Deck?"],
    "kaliyugajarita": ["Detach 1 material; place a Kali Yuga Continuous Spell/Trap", "Destroy your Kali Yuga card or Spell/Trap; revive this card", "Attach an opponent Spell/Trap?"],
    "kaliyugamurugan": ["Revive a Kali Yuga monster; Summon this card from hand", "Return this card after your Kali Yuga monster is destroyed", "Destroy a card in your hand or field", "Pay 2000 LP"],
    "kaliyugasampati": ["Pay 1000 LP; negate a monster effect activation, then destroy another card", "Revive after Kali Yuga effect destruction"],
    "kaliyugabheki": ["Destroy a Kali Yuga monster in Deck; inflict 400 damage", "Destroy a Kali Yuga card; return this card and gain 400 LP"],
    "kaliyugakarkotaka": ["Summon after a Kali Yuga monster was destroyed this turn", "Declare Level 4 to 8 for a Kali Yuga monster"],
    "kaliyugamayavada": ["Destroy an opponent face-up card?", "Banish a FIRE monster; place this card from GY", "Destroy another Kali Yuga card", "Discard 1 card"],
    "kaliyugaangulimala": ["Destroy another Kali Yuga card; Summon this card", "Take a Kali Yuga card from Deck", "Destroy an opponent Spell/Trap?", "Add the selected card to hand", "Send the selected card to GY"],
    "kaliyugadukkha": ["Add a Kali Yuga monster from Deck?", "Summon a Kali Yuga monster from hand or GY", "Destroy a card in your hand or field", "Pay 2000 LP"],
    "kaliyugayajna": ["Destroy a Kali Yuga card from hand or field; draw 1", "Destroy a Kali Yuga card you control; Set this card from GY"],
    "kaliyugavritra": ["Destroy this card; Summon a Kali Yuga monster from Deck in Attack Position", "Revive this card; discard if destroyed by Vritra"],
    "lunalophosaur": ["Discard this card; add Lost World from Deck or GY", "Banish this card; destroy a Level 3 or lower Dinosaur you control", "Summon a Jurraegg Token to each field?"],
    "wingedsnakeoftheswamp": ["Banish a card from your opponent\'s GY", "Set a Dark Swamp Spell/Trap from Deck or banishment"],
    "sparklingsnakeoftheswamp": ["Discard this card; send another WATER Reptile from Deck to GY", "Destroy a monster on the field"],
    "fiercesnakeoftheswamp": ["Discard this card; send another WATER Reptile from Deck to GY", "Destroy a Spell/Trap on the field"],
    "terrorblossomfromunderroot": ["Add an Underroot card from your Deck", "Move up to 3 opponent cards between GY and banishment", "Send the monster this card battles to GY, then revive a different monster"],
    "terrorblossomfromoverroot": ["Set an Overroot Trap from your Deck", "Attach a field card, then place a card from its controller's GY or banishment", "Send the monster this card battles to GY, then revive a different monster", "Special Summon the rroot monster face-up instead of Setting it?"],
    "terrorblossomfromafterroot": ["Set an Afterroot Trap from your Deck", "Banish an opponent's Extra Deck monster, then offer a negated GY revival", "Send the monster this card battles to GY, then revive a different monster", "Special Summon the targeted monster with its effects negated?"],
    "symphonicwarriorspeeaker": ["Destroy this Pendulum; place another Symphonic Warrior Pendulum from Deck", "Increase a Symphonic Warrior's Level; Special Summon this card", "Special Summon a Symphonic Warrior from hand, Deck, or face-up Extra Deck"],
    "symphonicwarriormettronomo": ["Tribute a Symphonic Warrior; Summon different names with equal total Level", "Banish this card; change a Symphonic Warrior's Level", "Increase Level by 1", "Decrease Level by 1"],
    "incarnationofnephthys": [
        "Reveal this card and a Nephthys Ritual; send a Ritual Spell and copy its Ritual effect",
        "Banish this card; destroy opponent cards based on Tributed Ritual materials",
        "Shuffle 2 Nephthys monsters into the Deck during your next Standby Phase",
    ],
    "apostleofnephthys": [
        "Reveal this card; destroy another hand card and Special Summon this card",
        "Destroy an opponent's monster after Summon",
        "Revive this card during your next Standby Phase",
        "Add a Nephthys Spell from Deck or GY?",
    ],
    "scionofnephthys": [
        "Reveal this card; destroy a Nephthys monster and Special Summon this card",
        "Add a Ritual or Level 8 Nephthys monster from Deck",
        "Recover a Nephthys card during your next Standby Phase",
        "Special Summon this card after Sacred Phoenix activated this turn?",
    ],
    "brazierofnephthys": [
        "Destroy another card; add a low-Level and a high-Level Nephthys monster",
        "Destroy an opponent's card after a Nephthys card is destroyed",
    ],
    "symphonicwarriormegastaar": [
        "Tribute a WIND Machine Synchro; Special Summon this Pendulum",
        "Remove Symphonic Counters; banish up to that many opponent cards",
        "Place this card in your Pendulum Zone",
    ],
    "symphonicwarriordisccs": [
        "Return a card to hand; Special Summon this Pendulum",
        "Add a Symphonic Warrior or a card mentioning Symphonic Counters",
        "Return this card to hand; Special Summon a Symphonic Warrior",
        "Remove 3 Symphonic Counters; Special Summon a Symphonic Warrior",
    ],
    "symphonicwarriorddj": [
        "Flip a face-down Symphonic Warrior to face-up Defense Position",
        "Return this Pendulum to hand; Special Summon a Symphonic Warrior from your Pendulum Zone",
        "Special Summon a Level 4 or lower Symphonic Warrior face-down; apply the WIND Extra Deck restriction",
        "Special Summon this card from hand, then optionally Synchro Summon",
        "Add a Symphonic Warrior monster from Deck to hand",
        "Synchro Summon using monsters you control, including this card?",
    ],
    "blossomskullfromunderroot": ["Discard this card; return an Extra Deck monster and offer its owner a replacement", "Decrease this card's Level, then Summon an rroot Fusion/Synchro/Xyz monster", "Special Summon this card after it is banished or returned to GY", "Special Summon a different same-Type and same-Level/Rank/Link monster?"],
    "terrorskullfromunderroot": ["Add an Underroot monster from your Deck", "Decrease this card's Level, then Summon an rroot Fusion/Synchro/Xyz monster", "Add this returned or banished card to your hand", "Add another Underroot card from the same location?"],
    "netherskullfromunderroot": ["Move a monster between GY and banishment; Special Summon this card", "Send an Underroot monster from Deck to GY, then banish a GY card", "Banish this card; shuffle rroot cards into the Deck"],
    "overskullfromunderroot": ["Banish this card; Special Summon an Underroot monster from your Deck", "Decrease this card's Level and optionally treat it as non-Tuner", "Special Summon this card after it returns from banishment", "Treat this card as non-Tuner for an rroot Synchro Summon?"],
    "terrarumiantrumpetpitchers": ["Destroy another Terrarumian; Special Summon this card in Defense Position", "Special Summon this card from your hand after your Pendulum is destroyed", "Destroy an opponent's monster and gain its original DEF", "Special Summon a face-up Terrarumian Pendulum from your Extra Deck?"],
    "terrarumiansundew": ["Destroy up to 2 Terrarumian cards; Special Summon in Defense Position", "Special Summon a Terrarumian Pendulum Monster from Deck, then destroy a card", "Shuffle face-up Extra Deck monsters into the Deck", "Destroy a second Terrarumian card?", "Add a face-up Terrarumian Pendulum Monster from your Extra Deck?"],
    "terrarumianivy": ["Destroy another Terrarumian card; Special Summon this card", "Revive a Terrarumian or negate an opponent's Special Summoned monster", "Special Summon a Terrarumian Pendulum Monster from your GY?", "Special Summon a Terrarumian monster from your GY with its effects negated", "Negate the effects of an opponent's Special Summoned monster"],
    "terrarumianstaghornfern": ["Negate an opponent's response effect and destroy this card", "Destroy another Terrarumian card; Special Summon this card", "Send a Terrarumian from Deck or an opponent's monster to the GY", "Special Summon another Terrarumian Pendulum Monster from your hand?", "Send a Terrarumian monster from Deck to the GY", "Target an opponent's Level 6 or lower monster; send it to the GY"],
    "terrarumiannerveplant": ["Destroy another Terrarumian card; Special Summon this card", "Destroy a Spell/Trap on the field", "Set a Terrarumian Spell/Trap from your GY?"],
    "terrarumianswordfern": ["Destroy another Terrarumian card; Special Summon and place a Pendulum", "Set a Terrarumian Spell/Trap from your Deck"],
    "terrarumiancoinplant": ["Destroy another Terrarumian card; Special Summon and place a Pendulum", "Banish a card from the opponent's GY or temporarily from their hand", "Banish a random card from your opponent's hand instead?"],
    "terrarumiancushionmoss": ["Destroy another Terrarumian card; Special Summon and place a Pendulum", "Add a Terrarumian monster from your Deck"],
    "terrarumiangrowth": ["Destroy another Terrarumian card; place a Pendulum Monster from Deck", "Banish this card; Set a Terrarumian Spell/Trap from your GY"],
    "terrarumianvenusflytrap": [
        'Destroy 1 "Terrarumian" card; draw 1 card',
        'Destroy a pointed "Terrarumian" monster and another card',
    ],
    "terrarumiantillandsia": [
        'Add 1 "Terrarumian" card from your Deck',
        'Destroy another card you control?',
        'Special Summon this card from your GY',
    ],
    "terrarumianterrarium": ["Take a Terrarumian Pendulum Monster from your Deck?", "Add it to your hand", "Destroy it"],
    "terrarumianspores": ["Negate the activation and destroy that card", "Tribute a Terrarumian monster; Set this card", "Destroy a Terrarumian card you control?"],
    "aquamarinebubblecolony": ["Special Summon by banishing different-name Aquamarine monsters from your GY"],
    "aquamarinecoralkrait": ["Target a face-up card; send it to the GY", "Special Summon an Aquamarine Fusion Monster from your Extra Deck"],
    "aquamarinesandclypeasteria": ["Special Summon this card from your hand", "Fusion Summon using banished materials returned to the GY", "Banish another Aquamarine card; Special Summon this card"],
    "aquamarineseagrasszostera": ["Special Summon this card as a Trap Monster", "Discard an Aquamarine card to activate this Set turn", "Banish an Aquamarine card from your GY", "Send a low-Level Aquamarine from Deck and banish another from GY?"],
    "aquamarineseafangorgonia": ["Special Summon this card from your hand", "Set an Aquamarine Spell/Trap from Deck", "Add Aquamarine Aquasanctuary, then discard 1"],
    "aquamarineaquasanctuary": ["Add an Aquamarine card, then discard 1", "Special Summon an Aquamarine monster from your GY", "Add an Aquamarine card from your Deck?"],
    "heavyarmouredballistabahariasaurus": ["Summon a Dinosaur from your GY to your opponent's field, then destroy adjacent cards", "Send a Spell to the GY; Special Summon this destroyed card"],
    "mevalkagnaeyeofzenith": ["Banish 3 different Type/Attribute monsters; Special Summon this card", "Lose 1000 ATK; take control of a matching monster", "Destroy all monsters that battled this turn"],
    "vanquishsoulbrawl": ["Reveal a monster; Summon a differently attributed Vanquish Soul", "Return this and 2 other Vanquish Soul cards to the Deck bottom"],
    "vylonobservatory": ["Special Summon a Vylon Tuner from your Deck", "Equip destroyed-card replacements from GY", "Special Summon a Vylon Tuner?"],
    "vylonchevron": ["Send a Vylon card to the GY; Summon a Level 4 or lower Vylon from Deck", "Synchro Summon a LIGHT Synchro Monster", "Pay 500 LP; equip this card to a face-up monster"],
    "vylontorus": ["Destroy a Vylon card, then Special Summon this card", "Add a Vylon monster and Spell, then discard 1", "Special Summon a Vylon monster from hand or GY"],
    "vylonvolt": ["Reveal another Vylon monster; Special Summon both", "Equip a Vylon Union monster from Deck or GY"],
    "vylonglome": ["Equip this card to a Vylon monster", "Unequip and Special Summon this card", "Add a Vylon monster from your Deck", "Special Summon a non-Tuner Vylon monster from your GY"],
    "vylonsaid": ["Special Summon 2 LIGHT monsters from your GY", "Banish this and a Vylon Synchro Monster; add an Equip Spell"],
    "vyloneta": ["Add 1 Vylon Equip Spell from Deck or GY to your hand", "Equip this card to a Vylon Synchro Monster you control", "Destroy this Equip card instead?"],
    "machinamegaframe": ["Add 1 Machina monster from your Deck to your hand", "Send 1 Level 10 Machina monster from Deck to GY, then Special Summon this card"],
    "machinatrailblazer": ["Special Summon this card from your hand", "Set 1 Machina Spell/Trap from your Deck", "Destroy 1 monster on the field?"],
    "theintergalataxian": [
        'Send and apply 1 "Galactica" Spell, then Special Summon this card',
        "End the Battle Phase",
        "Return this card to the hand",
    ],
    "divinitytoinfinity": ["Banish and apply 1 opponent Spell/Trap from their GY"],
    "yurei": [
        "Reveal this card and Tribute 1 Spirit monster; negate the effect",
        "Normal Summon this card and double the battling Spirit monster's ATK",
        "Return this card to the hand",
    ],
    "hannya": [
        "Tribute this card; Normal Summon 1 Spirit monster",
        "Banish this card; add 2 Spirit monsters with different Levels and Attributes",
    ],
    "abenoseimei": [
        "Make your hand size limit 7 until the end of your opponent's next turn",
        "Change a Spirit monster's Level by 1 and gain its original ATK",
        "Return this card to the Extra Deck, then Special Summon 2 Spirit monsters",
    ],
    "melanthakeeperoflamentations": [
        "Special Summon this card from your hand",
        "Shuffle 1 card from your hand into the Deck",
        "Send the Extra Deck Summoned monster(s) to the GY",
    ],
    "nauticamusicale": [
        'Add 1 "Nautica" monster from your Deck or GY',
        "Apply the draw, opponent search, hand-bottom, LP gain, and name lock effect",
    ],
    "nauticaoceanica": [
        'Add the appropriate "Nautica Oceanica" effect to the resolving effect',
        "Add a Nautica monster, then place a hand card on the bottom of your Deck",
        "Have your opponent Summon another monster from their hand",
    ],
    "raventhelightningiiaerocat": [
        'Reveal another "Aerocat" card; Special Summon this card',
        'Special Summon 1 "Aerocat" monster from your hand, GY, or Xyz Material',
        "Attach this card to a Rank 6 WIND Xyz Monster",
    ],
    "glinttheblackbirdaerocat": [
        'Discard this card; add 1 "Aerocat" Spell/Trap',
        'Special Summon this card and give an "Aerocat" monster 500 ATK',
        "Attach this card to a Rank 6 WIND Xyz Monster",
    ],
    "vikthechinookaerocat": [
        'Reveal 1 "Aerocat" Xyz Monster; Normal Summon without Tributing',
        'Add 1 "Aerocat" monster from your Deck',
        "Attach this card to a Rank 6 WIND Xyz Monster",
    ],
    "navithenavhawkaerocat": [
        "Apply any number of the Xyz Summon effects in sequence",
        "Negate and destroy the opponent's monster effect",
        "Detach materials and shuffle the same number of cards from the GYs",
        "Attach 1 card from your GY or banishment",
    ],
    "shadetheaigalonaerocat": [
        "Detach 1 material from a Rank 6 Xyz Monster; Special Summon this card",
        'Attach 1 card on the field to an "Aerocat" Xyz Monster',
    ],
    "goliaththeairshipaerocat": [
        "Detach all materials, then apply any number of the listed effects",
        'Add up to 2 "Aerocat" cards with different card types',
        'Attach 1 "Aerocat" card from your GY to a Rank 6 monster',
        'Add a second "Aerocat" card with a different card type',
    ],
    "argaliathegripenaerocat": [
        'Special Summon this card while you have an "Aerocat" monster',
        "Destroy 1 opponent monster, then optionally attach from their GY",
        "Attach this card to a Rank 6 WIND Xyz Monster",
        "Attach 1 card from your opponent's GY",
    ],
    "altergeistregissae": ["Negate 1 face-up card's effects", "Set 1 Altergeist Trap from the GY", "Tribute from the hand"],
    "altergeistifritware": ['Special Summon 1 "Altergeist" monster from your GY', 'Negate the monster effect, then add 1 "Altergeist" Trap from your GY'],
    "dragonprotectorofnature": ["Special Summon 1 Level 4 or lower NATURE monster"],
    "transcendthependulum": ["Destroy all Spells/Traps, then place 2 Pendulum Monsters in your Pendulum Zones", "Pendulum Summon Pendulum Monsters in Defense Position"],
    "strikingmirrorforce": ["Destroy attack position monsters"],
    "risingelemental": ["Banish 1 monster from your GY; banish opponent monsters with the same Attribute"],
    "yummykuriboh": ["Special Summon this card and 1 Level 1 monster"],
    "sealedglyphsdragon": ["Become unaffected by the opponent's Spell/Trap effects"],
    "devoteeoffire": ['Send 1 Dragon from the Extra Deck to the GY, then Set 1 Spell/Trap that lists "Phlogiston Dragon"', "Negate a Spell/Trap activation"],
    "shamanoffire": ["Send and copy a Spell that lists Phlogiston Dragon"],
    "guardianoffire": ['Send this card and discard 1 card; add a monster that lists "Phlogiston Dragon"'],
    "phlogisticuprising": ['Shuffle "Phlogiston Dragon" into the Deck; Set this card from your GY'],
    "phlogisticignition": ["Make your FIRE monsters gain ATK", "Set this card from your GY"],
    "phlogistonswake": ['Give 1 "Phlogiston Dragon" additional attacks', 'Make your opponent\'s monsters attack 1 "Phlogiston Dragon"', "Pay LP in multiples of 300?", "Banish this card; Special Summon 1 FIRE monster from your GY"],
    "phlogistondragon": ['Send up to 2 cards that list "Phlogiston Dragon" from your Deck to the GY'],
    "phlogisticscorchingdragonhorde": ["Destroy opponent cards based on the LP you paid", 'Send 3 monsters that list "Phlogiston Dragon" from your Deck or Extra Deck to the GY'],
    "curryboh": ["Special Summon this card from your hand and convert damage into LP gain", "Banish this card; gain LP equal to 1 monster's ATK"],
    "starryknightarcenciel": ["Negate and destroy a DARK monster's effect", 'Return this card to the hand; Normal Summon 1 "Starry Knight" monster'],
    "starryknightnebriel": ["Special Summon this card", "Special Summon a Level 7 LIGHT Dragon or Starry Knight", "Reveal a Level 7 LIGHT Dragon; add 1 LIGHT Fairy"],
    "starryknightstarryqueen": ["Shuffle this card; Special Summon a Level 7 LIGHT Dragon", "Set a Starry Knight Spell/Trap; Special Summon this card", "Place this card in the Pendulum Zone"],
    "chamroshesaegis": ["Special Summon a Level 2 Tuner Synchro Monster", "Change up to 3 monsters' battle positions"],
    "gaiatheironcladknight": ["Special Summon this card from your hand", 'Banish this card and a Dragon; Special Summon a listed "Gaia" Fusion Monster', 'Shuffle this card into the Deck; return banished "Gaia" monsters to the GY'],
    "curseddragonoftheknight": ["Special Summon this card from your hand", 'Banish a Dragon or Warrior Normal Monster; Special Summon a listed "Gaia" monster'],
    "gaiathemagnificentknight": ["Special Summon this card from the hand", "Send a Warrior; add a Level 5 Dragon"],
    "blazinggaiathespiralknight": ["Add a Gaia the Fierce Knight monster", "Make the Fusion Monster gain 2600 ATK", "Copy a Spiral Spell/Trap's activation effect"],
    "dynatosthechallenger": ["Copy 1 opponent monster's effect and make this card's ATK/DEF equal to that monster's +100"],
    "arckcestialcrystalshards": ['Discard 1 card; Special Summon 1 Level 4 or lower "Arckcestial" monster from your Deck', 'Add 1 banished "Arckcestial" card to your hand, then discard 1 card'],
    "arckcestialfeather": ['Add 1 "Arckcestial" monster from your Deck to your hand', 'Add 1 Level 4 or lower "Arckcestial" monster from your GY to your hand'],
    "arckcestialfireball": ["Special Summon this card if it was discarded", 'Special Summon 1 "Arckcestial" monster from your hand, then discard 1 card', 'Add 1 "Arckcestial" Spell/Trap from your Deck to your hand, then discard 1 card'],
    "arckcestialorb": ['Discard 1 other "Arckcestial" card; Special Summon this card from your hand', 'Attach this card from your GY to an "Arckcestial" Xyz Monster'],
    "arckcestialprism": ["Special Summon this card from your hand", 'Special Summon 1 Level 4 or lower "Arckcestial" monster from your GY'],
    "arckcestialdescend": ["Add the selected monster to the hand", "Send the selected monster to the GY", "Special Summon an Arckcestial from the GY", "Set this card from the GY"],
    "arckcestialmeadow": ["", 'Special Summon 1 "Arckcestial" monster from your GY'],
    "arckcestialpillarofheavens": ['Return up to 2 banished "Arckcestial" cards to the GY', "Set this banished card"],

    "zenatilcriminalbookkeeperofcryingchaos": ['Shuffle 3 "Crying Chaos" cards into the Deck', "Gain ATK equal to half a pointed Synchro Monster's ATK"],
    "zebraofcryingchaos": ["Special Summon 1 Zombie monster from your GY", "Inflict 500 damage for each Zombie monster you control and in your GY"],
    "ramofcryingchaos": ["Special Summon 1 Level 4 or lower Zombie monster from your GY", "Tribute 1 monster; destroy 1 card on the field"],
    "natirtheswordsmasterofcryingchaos": ["Special Summon 1 Level 3 Zombie Tuner from your Deck or GY", "Shuffle 1 banished Zombie into the Deck; negate the effect"],
    "revelationofcryingchaos": ["Special Summon 1 Level 4 or lower Zombie from your Deck or GY", 'Tribute 1 "Crying Chaos" monster; negate the effect and gain ATK'],
    "chronosaurraptor": ['Add 1 "Chrono-Saur" monster from your Deck to your hand', 'Special Summon 1 "Chrono-Saur" monster from your hand or GY'],
    "dragonofcryingchaos": ["Return all cards your opponent controls to the hand", "Negate the monster effect, then shuffle 1 Zombie from your GY into the Deck"],
    "lightwithinthecryingchaos": ["Banish this card; add a Zombie Tuner to your hand or place it on the bottom of the Deck"],
    "awhisperofcryingchaos": ["Banish this card; take control of 1 opponent monster and negate it"],
    "muntithwindborneskydragonoftheshiningsun": ["Banish all monsters your opponent controls until the End Phase", 'Target 1 "Windborne" monster in your GY to add during your next Standby Phase'],
    "iscyllawindbornekrakenofsunkendepths": ['Gain 200 ATK/DEF when you add a "Windborne" card', "Special Summon this card from your GY and reduce its Level by 2"],
    "shiningbrigadehopedivision": ['Tribute this card; Special Summon 2 Level 2 "Shining Brigade" monsters'],
    "shiningbrigadeforwarddivision": ['Add 1 "Shining Brigade" Spell from your Deck or GY to your hand'],
    "shiningbrigadefloweringdivision": ['Add 1 "Shining Brigade" card from your GY or banishment to your hand'],
    "shiningbrigadelovingdivision": ['Banish 1 "Shining Brigade" card from your GY; Special Summon this card', 'Set 1 "Shining Brigade" Trap from your Deck, GY, or banishment'],
    "rankupmagickeyofarckcelestialforce": ["Xyz Summon Rank-Up", "Add this card from GY to hand"],
    "urphielsfeatherdownpour": ["Banish 1 card on the field", "Set this card from the GY", "Banish 1 additional card"],
    "arckcestialburning": ["Return to hand", "Set this card from GY"],
    "lightillusionofvazagiel": ["Special Summon Arckcestial", "Set this card from GY", "Synchro Summon"],
    "malphielarckcestialofprotection": ["Change Level to 4", "Send 1 card to GY"],
    "vazagielarckcestialofsecrets": ["Change Level to 4", "Special Summon Arckcestial", "Send random card from hand to GY"],
    "azerielarckcestialofdemise": ["Send 1 Arckcestial card", "Detach to search RUM", "Special Summon this card", "Destroy 1 face-up card", "Add Rank-Up-Magic from GY"],
    "ophielarckcestialofwisdom": ["Add 1 Arckcestial Spell/Trap", "Special Summon this card", "Target GY Spell/Trap to add"],
    "sarifielarckcestialofmoonlight": ["Xyz Summon using Rank 4", "Attach Arckcestial", "Special Summon and discard"],
    "urphielthehigharckcestial": ["Negate activation", "Special Summon Arckcestials", "Banish 1 Arckcestial from GY instead"],
    "bauymagician": ["Special Summon from banishment", "Quick Summon 1 Bau monster", "Cannot Special Summon Link Monsters"],
    "dreamingbau": ["Banish to search and draw", "Quick Special Summon", "Draw 1 card", "Banish 1 Bau card", "Synchro Summon"],
    "robau": ["Special Summon from banishment", "Equip to a Bau monster", "Add monster from banishment to hand", "Normal Summon 1 monster"],
    "bau": ["Add 1 Bau card", "Destroy opponent monster", "Special Summon from GY"],
    "wingedbauyfenrir": ["Banish 1 Bau card", "Negate hand/GY monster effect"],
    "toprotoousia": [
        "Special Summon 1 Protogenic Essence Token",
        "Banish this card; add 1 face-up banished monster",
    ],
    "toprotoarchegoni": [
        "Discard 1 card; add 1 listed Spell/Trap",
        "Banish this card; protect 1 Galaxy monster",
    ],
    "protogenesis": [
        'Reveal 1 "To Proto" monster',
    ],
    "thebeginning": [
        'Banish 1 monster; add 1 "To Proto" monster',
        "Special Summon 1 Protogenic Essence Token",
    ],
    "protogenicastralcycle": [
        "Special Summon 1 Protogenic Essence Token",
        'Banish 1 Effect Monster; Special Summon 1 "To Proto" monster',
    ],
    "toprotochrono": [
        "Special Summon this card from your hand",
        "Negate 1 monster's effects, gain its ATK/DEF, and advance active turn counters",
        'Add 1 differently named banished "To Proto" monster to your hand',
    ],
    "toprototaxis": [
        "Special Summon this card from your hand",
        "Tribute 1 Token; double 1 monster's ATK/DEF",
        'Add 1 banished "To Proto" monster',
    ],
    "stellaeroftheplants": [
        "Special Summon this card from your hand",
        'Attach this card to 1 "Stellaer" Xyz Monster',
    ],
    "toprotoataxia": [
        "Special Summon this card from your hand",
        "Tribute 1 Token; shift 1 monster's ATK/DEF",
        'Add 1 banished "To Proto" monster',
    ],
    "toprotopsychi": [
        "Special Summon this card from your hand",
        "Gain LP equal to battle damage inflicted",
        "Tribute 1 Token; pay LP and gain ATK/DEF",
        'Add 1 banished "To Proto" monster',
    ],
    "toprotoeisodos": [
        "Special Summon 2 Protogenic Essence Tokens",
        'Banish 1 monster and 1 "To Proto" monster',
        "Special Summon this card",
        "Return this card to the Extra Deck",
    ],
    "polemistisgiaataxia": [
        "Special Summon this card from your Extra Deck",
        'Add or send 1 "Ataxia" Spell/Trap',
        "Add it to your hand",
        "Send it to the GY",
    ],
    "ektelestisgiataxis": [
        "Special Summon this card from your Extra Deck",
        'Add or send 1 "Taxis" Spell/Trap',
        "Add it to your hand",
        "Send it to the GY",
    ],
    "stellaerofthecold": [
        "Special Summon this card from your hand",
        'Special Summon 1 "Stellaer" monster from your hand',
    ],
    "stellaerofthenight": [
        "Special Summon this card from your hand",
        'Add 1 "Stellaer" monster',
    ],
    "stellaerofthesea": [
        "Special Summon this card from your hand",
        'Special Summon 1 non-Xyz "Stellaer" monster',
    ],
    "stellaerofthegems": [
        "Special Summon this card from your hand",
        "Make 2 monsters become Level 8-10",
    ],
    "stellaerofthebreeze": [
        "Special Summon this card from your hand",
        'Special Summon this card and 1 "Stellaer" monster',
        'Xyz Summon 1 "Stellaer" Xyz Monster',
    ],
    "stellaerofthevolcanos": [
        "Special Summon this card from your hand",
        "Inflict damage equal to total Rank x100",
    ],
    "prideofthestellaers": [
        'Add 1 "Stellaer" monster',
        'Special Summon 1 "Stellaer" monster from your hand',
        'Xyz Summon 1 "Stellaer" monster',
    ],
    "astellaerisreborn": [
        'Special Summon 1 "Stellaer" monster',
        "Banish this card instead",
    ],
    "stellaerspain": [
        "Negate the activation",
    ],
    "stellaeroflighting": [
        'Xyz Summon using 1 "Stellaer" monster',
        'Add 1 "Stellaer" monster from GY/banishment',
        "Destroy this card; draw 1 card",
    ],
    "stellaeroftheflames": [
        'Xyz Summon using 1 "Stellaer" monster',
        "Detach 1 material; destroy 1 card",
        "Destroy this card; draw 1 card",
    ],
    "stellaerofthewaters": [
        'Xyz Summon using 1 "Stellaer" monster',
        'Add 1 "Stellaer" Spell/Trap from your GY',
        "Destroy this card; draw 1 card",
    ],
    "stellaeroftheair": [
        'Xyz Summon using 1 "Stellaer" monster',
        "Detach 1 material; send 1 monster to the GY",
        "Destroy this card; draw 1 card",
    ],
    "stellaerofthedarkness": [
        'Xyz Summon using 1 "Stellaer" monster',
        "Detach 1 material; send 1 monster to the GY",
        "Destroy this card; draw 1 card",
    ],
    "stellaerofpurity": [
        "Attach 1 Xyz Monster and its materials",
        "Detach materials; negate the activation",
        "Destroy this card; Special Summon 1 Xyz Monster",
    ],
    "stellaeroftheground": [
        'Xyz Summon using 1 "Stellaer" monster',
        "Special Summon 1 opponent's GY monster",
        "Destroy this card; draw 1 card",
    ],
    "birthofazrynior": [
        "Special Summon 1 Protogenic Essence Token",
        "Add this card to your hand",
        "Shuffle 1 LIGHT or DARK Dragon into the Deck",
    ],
    "fallofazrynior": [
        "Special Summon 1 DARK Protogenic Essence Token",
        "Add this card to your hand",
    ],
    "restorationofazrynior": [
        "Tribute 1 Token; Special Summon destroyed monsters",
    ],
    "azryniortheabundaenceofpurity": [
        'Place 1 "Azrynior" Continuous Spell/Trap',
        "Special Summon 1 Protogenic Essence Token",
    ],
    "dysmandrthedepraevityofworlds": [
        'Place 1 "Dysmandr" Continuous Spell/Trap',
        "Special Summon 1 DARK Protogenic Essence Token",
    ],
    "extinctionofdysmandr": [
        "Tribute 1 Token; destroy matching Effect Monsters",
    ],
    "eldoratheintergalacticempire": [
        "Destroy this card; negate that effect",
        'Destroy matching Effect Monsters, then Set "Eldora in Depraevity"',
        'Set 1 "Eldora in Depraevity"?',
    ],
    "eldoraindepraevity": [
        "Special Summon 1 matching monster from your GY or Deck",
    ],
    "frozengirlbloodmoon": [
        "Discard this card; negate that effect",
    ],
    "ghostdollmidnightmanor": [
        "Discard this card; negate the activation",
    ],
    "dominussentinel": [
        "Negate the targeted effect",
    ],
    "clockofaldrez": [
        'Send 1 "Aldrez" card to the GY',
        "Rewrite the activated effect",
    ],
    "aldrezgrandmaster": [
        'Special Summon 1 "Aldrez" monster',
    ],
    "phantasmspiralresurgence": [
        "Halve ATK/DEF and negate",
        'Add 1 "Phantasm Spiral" card',
    ],
    "phantasmspiralshrine": [
        'Place 1 "Umi" face-up',
        "Shuffle cards into the Deck; draw 1",
    ],
    "phantasmspiralensnarement": [
        "Change 1 monster face-down",
        'Equip 1 "Phantasm Spiral" Equip Spell',
    ],
    "grandpuppetofwickedpuppeteer": [
        "Tribute 1 monster; Special Summon this card",
        "Destroy 1 opponent's card",
    ],
    "knightpuppetofwickedpuppeteer": [
        "Tribute 1 monster; Special Summon this card",
        "Protect your monsters",
    ],
    "minionpuppetsofwickedpuppeteer": [
        "Tribute 1 monster; Special Summon this card",
        "Take control of 1 opponent's monster",
    ],
    "guardianofwickedpuppeteer": [
        'Discard this card; send 1 "Wicked Puppeteer" card',
        'Banish this card; Ritual Summon "Orchis"',
    ],
    "thetruewickedpuppeteerorchis": [
        "Discard 1 card; add 2 cards",
        "Special Summon this card",
        "Special Summon 1 Puppet Token",
    ],
    "wickedpuppeteerorchis": [
        "Banish Extra Deck cards; Special Summon Tokens",
        "Tribute 1 monster; take control",
        "Banish 3 cards",
        "Banish 6 cards",
    ],
    "wickedpuppeteertragedy": [
        'Ritual Summon "Orchis"',
        'Banish this card; send 1 "Wicked Puppeteer" monster',
    ],
    "wickedpuppeteery": [
        'Add 1 "Wicked Puppeteer" monster',
        'Add "Tragedy" and 1 monster',
    ],
    "ginkthesylvanhighchampion": [
        'Add 1 "Sylvan" monster; excavate the top card',
        'Detach materials; excavate and negate a Spell/Trap effect',
    ],
    "sylvanduchessprout": [
        'Excavate the top 2 cards of your Deck',
        'Banish this card; declare a Level for 1 "Sylvan" monster',
    ],
    "sylvanblast": [
        'Place "Sylvan" monsters from Deck or GY on top of your Deck?',
        'Tribute 1 Plant monster; excavate its Level/Rank/Link Rating',
    ],
    "sylvangreetings": [
        'Excavate 5 cards; add up to 2 "Sylvan" Spell/Trap Cards',
        'Add excavated "Sylvan" Spell/Trap Cards to your hand?',
        'Special Summon 1 "Sylvan" monster from hand or GY',
    ],
    "sylvanflamioak": [
        'Choose 1 to 3; excavate that many cards',
        'Special Summon this card from hand or GY',
        'Add 1 "Sylvan" Spell/Trap from Deck or GY',
    ],
    "sylvangoleaf": [
        'Place 1 "Sylvan" monster on top of your Deck',
        'Excavate 1 card; send a Plant and change Level',
        'Special Summon 1 targeted "Sylvan" monster from your GY',
    ],
    "sylvanflamushroomo": [
        'Reveal "Sylvan" cards; excavate the same number of cards',
        'Special Summon 1 "Sylvan" monster from hand or GY',
    ],
    "prayerofnephthys": [
        'Destroy 1 Level 8 "Nephthys" monster; Special Summon 2 Level 2 monsters',
        'Banish this card; add 1 "Nephthys" Spell/Trap or "Phoenix Wing Wind Blast"',
    ],
    "divinephoenixofnephthys": [
        'Destroy 1 "Nephthys" monster; Special Summon',
        "Special Summon this card",
        "Destroy 1 card",
        'Ritual Summon 1 "Nephthys" monster',
    ],
    "pedicaespapa": [
        'Add "Bear Trap" or 1 "Mine" Field Spell',
        'Send 1 "Recollection"; gain 500 ATK',
    ],
    "virpedicaemortisentityshappyservant": [
        "Pay cost; add 2 cards",
        "Discard 1 card",
        'Send 1 "Recollection" card',
    ],
    "virpedicaemortisfearlesshunter": [
        "Destroy 1 Spell/Trap",
    ],
    "virpedicaemortistheunhallowedwarden": [
        "Tribute 1 other monster; shuffle",
        "Tribute 1 monster; Special Summon this card",
    ],
    "virpedicaemortistruenightmare": [
        'Target 1 "Vir Pedicae Mortis" monster',
        "Destroy up to 2 opponent cards",
    ],
    "entitysrealmpedicaeestate": [
        'Add 1 "Vir Pedicae Mortis" monster',
        "Double ATK and attack all monsters",
        "Banish 1 card from opponent's GY",
    ],
    "recollectionstaticleadandnerve": [
        "Add 1 monster; discard 1 card",
    ],
    "recollectionalessoniniron": [
        "Pay 1000 LP; protect 1 monster",
    ],
    "recollectionthemine": [
        'Special Summon 1 monster; add "Kaboom Papa"',
    ],
    "recollectionkaboompapa": [
        "Destroy Mine and Papa; destroy all cards",
    ],
    "beartrap": [
        "Negate the Summon or attack",
        "Set this card",
    ],
    "securitakeagent": [
        "Special Summon 1 monster from opponent's GY",
    ],
    "harmonypearlwoodthenauticaldeepwaters": [
        "Special Summon this card",
        "Search 1 Level 1 Aqua monster",
        "Added monster cannot activate effects",
    ],
    "melodymerheartthenauticalcoralreef": [
        "Special Summon this card",
        'Add 1 "Nautica" card from your GY',
    ],
    "emmaoceannusthenauticalcoastlines": [
        "Special Summon this card",
        'Xyz Summon 1 "Nautica" Xyz Monster',
    ],
    "bobbiebluefinthenauticalnocturnes": [
        "Special Summon this card",
    ],
    "scarletseareefthenauticalcreatures": [
        'Add "Exploring the Nautical Waters"',
        "Draw 1 card; opponent summons",
    ],
    "evandercoldwaterthenauticalabyss": [
        "Detach 1 material; return 1 monster",
    ],
    "nauticalbackwashingoceanicwaves": [
        'Return 1 "Nautica" monster',
        "Banish this card; recycle 3 Aqua monsters",
    ],
    "melissaoceanheartthenauticalseabed": [
        "Detach 2 materials; Set or add",
        'Set 1 "Nautica" Spell/Trap',
        'Add 1 "Nautica" monster',
    ],
    "exploringthenauticalwaters": [
        'Add 1 "Nautica" monster',
    ],
    "nauticaladventurestorrentialseas": [
        "Return 2 monsters to the hand",
        "Attach this card as material",
    ],
    "bookkeeperofcryingchaos": [
        "Special Summon 1 Zombie",
        "Special Summon 1 Level 3 Zombie",
    ],
    "plaguedoctorofcryingchaos": [
        "Special Summon this card",
        "Become a Tuner",
    ],
    "scarecrowofcryingchaos": [
        "Send 1 \"Crying Chaos\" monster",
        "Special Summon 1 Link-2 Zombie",
    ],
    "slugofcryingchaos": [
        "Special Summon 1 Level 3 Zombie Tuner",
        "Special Summon this card",
    ],
    "witchofcryingchaos": [
        "Add 1 \"Crying Chaos\" Spell/Trap",
        "Place on bottom of Deck and draw",
    ],
    "hunterofcryingchaos": [
        "Add or Set 1 \"Crying Chaos\" card",
        "Add it to your hand",
        "Set it to your field",
    ],
    "guardianofcryingchaos": [
        "Special Summon this card",
        "Increase Level by 2",
        "Decrease Level by 2",
    ],
    "goatofcryingchaos": [
        "Add 1 Level 3 Tuner",
        "Special Summon 1 Level 4 or lower Zombie",
    ],
    "armorednovamechascaledxyrion": [
        "Xyz Summon using 1 Rank 8 Dragon Xyz Monster",
        "Detach 1 material; negate the activation",
        "Destroy this card; Special Summon 1 Rank 8 Dragon Xyz Monster",
    ],
    "solemnrebirth": [
        "Banish this card; Set destroyed Spell/Trap Cards",
    ],
    "talismandrakespark": [
        "Inflict 500 damage to your opponent",
        'Add 1 "Talismandrake" monster',
        "Place this card in your Pendulum Zone",
    ],
    "talismandrakeembers": [
        'Special Summon 1 "Talismandrake" Fusion Monster',
        "Draw 1 card",
        "Place this card in your Pendulum Zone",
    ],
    "talismandrakeheat": [
        "Return 1 DARK Pyro Fusion Monster; return this card to the hand",
        "Special Summon this card from your hand",
        "Fusion Summon 1 DARK Pyro Fusion Monster",
    ],
    "talismandrakesear": [
        'Fusion Summon 1 "Talismandrake" Fusion Monster',
        'Special Summon/place "Talismandrake" Pendulum cards',
    ],
    "talismandrakearmsunited": [
        'Place up to 2 "Talismandrake" Pendulum Monsters',
        'Equip 1 "Talismandrake Arms" Spell/Trap',
    ],
    "lefttalismandrakearmsblazesuppressor": [
        "Destroy 1 face-up card",
        "Equip this card from your GY",
    ],
    "righttalismandrakearmsblazehalberd": [
        "Set 1 face-up monster",
        "Equip this card from your GY",
    ],
    "righttalismandrakearmsblazesabre": [
        "Negate 1 face-up opponent card",
        "Equip this card from your GY",
    ],
    "lefttalismandrakearmsblazeshield": [
        'Special Summon 1 "Talismandrake" monster',
        "Equip this card from your GY",
    ],
    "talismandrakepyre": [
        "Add or send 1 card from your Deck",
        "Destroy 1 Pendulum Zone card; place another",
        'Add 1 "Talismandrake" card',
        "Add 1 DARK Pyro monster",
        'Send 1 "Talismandrake Arms" Spell/Trap to the GY',
    ],
    "talismandrakecremation": [
        'Add or equip 1 "Talismandrake Arms" Spell/Trap',
        "Shuffle up to 3 cards from GYs/banishment into the Deck",
        "Add it to your hand",
        "Equip it to a DARK Pyro monster",
    ],
    "talismandrakeenkindle": [
        'Add or equip 1 "Talismandrake Arms" Spell/Trap',
        "Banish the activated card",
        "Add it to your hand",
        "Equip it to a DARK Pyro monster",
    ],
    "maidenoftalismandrakesseraphina": [
        'Shuffle 3 "Talismandrake" monsters; Special Summon this card',
        'Add or equip 1 "Talismandrake Arms" Spell/Trap',
        "Place this card in your Pendulum Zone",
        "Pay 1000 LP; destroy all opponent cards",
        "Add it to your hand",
        "Equip it to this card",
    ],
    "bishopofaldrez": [
        'Add 1 "Aldrez" Spell/Trap',
        "Special Summon this card; draw 1",
    ],
    "pawnofaldrez": [
        "Draw 1 card",
        "Special Summon this card",
    ],
    "queenofaldrez": [
        "Special Summon this card",
        'Add 1 "Aldrez" card',
    ],
    "aldrezbattery": [
        'Add 1 "Aldrez" monster',
        "Banish this card; make ATK 0",
        'Have 1 "Aldrez" monster gain the lost ATK',
    ],
    "aldrezblitz": [
        'Special Summon 1 "Aldrez" monster',
        "Set this card from the GY",
        "Special Summon 1 Aldrez Token",
    ],
    "aldrezopening": [
        'Shuffle up to 3 "Aldrez" cards; draw 1',
    ],
    "checkedinaldrez": [
        'Send 1 "Aldrez" monster; send 1 opponent monster',
        'Banish this card; add 1 "Aldrez" card',
    ],
    "checkmateinaldrez": [
        "Negate 1 face-up monster",
        'Banish this card; Special Summon 1 "Aldrez" monster',
        "Destroy all other opponent monsters",
    ],
    "knightofaldrez": [
        'Discard 1 card; take 1 "Aldrez" card',
        'Special Summon sent "Aldrez" Xyz Monster',
        "Add it to your hand",
        "Special Summon it",
    ],
    "rookofaldrez": [
        'Add or Special Summon 1 "Aldrez" card',
        'Special Summon sent "Aldrez" Xyz Monster',
        "Add it to your hand",
        "Special Summon it",
    ],
    "kingofaldrez": [
        'Detach 1 material; Special Summon 1 "Aldrez" monster',
        'Add 1 "Aldrez" Trap',
        'Special Summon 1 "Aldrez" Link Monster',
    ],
    "thebluefrute": [
        'Special Summon 1 "Frute" monster face-down',
        "Make ATK/DEF 0",
    ],
    "theyellowfrute": [
        'Send this card; Special Summon 1 "Frute" monster',
        "Draw 1 or draw 2 then discard 1",
        "Special Summon face-up",
        "Special Summon face-down",
        "Draw 1 card",
        "Draw 2 cards, then discard 1",
    ],
    "theredfrute": [
        "Special Summon this card",
        'Add "Fruteonia" or Set 1 "Frute" Spell/Trap',
        'Add "Fruteonia"',
        'Set 1 "Frute" Spell/Trap',
    ],
    "thegreenfrute": [
        "Tribute 1 WATER monster; Special Summon this card",
        'Send 1 "Frute" card to the GY',
        'Send 1 "Frute" monster',
        'Send 1 "Frute" Spell/Trap',
    ],
    "thewhitefrute": [
        "Tribute 1 WATER monster; Special Summon this card",
        'Add 1 "Frute" monster',
        "Add it to your hand",
        "Special Summon it face-up",
        "Special Summon it face-down",
    ],
    "fruteonia": [
        "Tribute 1 WATER monster; add 1 card",
        'Return 1 banished "Frute" card to the GY',
    ],
    "fruteopia": [
        'Add 1 "Frute" monster or "Fruteification"',
        "Send this card; Special Summon that monster",
        "Banish this card; WATER monsters gain ATK",
    ],
    "fruteaching": [
        'Special Summon 1 "Frute" monster',
        "Change 1 monster's battle position",
        "Special Summon face-up",
        "Special Summon face-down",
        "Change it face-up",
        "Change it face-down",
    ],
    "fruteification": [
        "Target/revive, then Ritual Summon",
        "Banish this card; send 1 WATER Ritual Monster",
    ],
    "theflyingfrute": [
        'Send or Set 1 "Frute" card',
        "Tribute 1 WATER monster; banish 1 GY card",
        'Send 1 "Frute" card',
        'Set 1 "Frute" Spell/Trap',
    ],
    "thehangingfrute": [
        'Special Summon 1 "Frute" monster',
        "Tribute 1 WATER monster; protect your monsters",
    ],
    "thefrutefulmoon": [
        'Set 1 "Frute" Spell/Trap',
        "Tribute 1 WATER monster; set 1 monster",
    ],
    "thefrutedwarrior": [
        "Set 1 opponent monster",
        "Tribute 1 WATER monster; gain ATK",
    ],
    "sacredtreasurebojin": [
        'Apply 1 "Sacred Treasure" effect',
        "Destroy 1 monster",
        'Special Summon 1 "NiuHao" monster',
        'If this and another "Sacred Treasure" are banished: both players discard 1 card',
    ],
    "sacredtreasurechunyin": [
        'Apply 1 "Sacred Treasure" effect',
        "Set 1 monster",
        'Banish 2 "NiuHao" monsters',
        "Add 1 banished card",
    ],
    "sacredtreasurehuangjin": [
        'Apply 1 "Sacred Treasure" effect',
        "Destroy 1 Spell/Trap",
        "Banish 1 GY card",
        'If this and another "Sacred Treasure" are banished: draw 1 card',
    ],
    "niuhaobauba": [
        'Special Summon 1 "NiuHao" monster',
        'Banish this card; add 1 "Sacred Treasure" Spell',
        "Special Summon this card",
    ],
    "niuhaohikam": [
        'Banish 1 "NiuHao" monster from your Deck',
        'Banish this card; Set 1 "Sacred Treasure" Spell',
        "Special Summon this card",
    ],
    "niuhaooro": [
        'Add 1 "Sacred Treasure" Spell',
        'Banish this card; send 1 "Sacred Treasure" Spell',
        "Special Summon this card",
    ],
    "niuhaolokaeo": [
        'Xyz Summon 1 "NiuHao" Xyz Monster',
        'Banish this card; shuffle 1 "Sacred Treasure" Spell',
        "Special Summon this card",
    ],
    "niuhaozaoka": [
        'Add 1 "NiuHao" or "Sacred Treasure" card',
        "Banish this card; excavate 3 cards",
        "Special Summon this card",
    ],
    "niuhaokoai": [
        'Shuffle up to 2 "NiuHao" monsters',
        'Banish "Sacred Treasure" Spells',
    ],
    "niuhaozao": [
        'Apply 2 "Sacred Treasure" activation effects',
    ],
    "pipthedomesticated": [
        'Add 1 "Domestica" Fairy monster',
        "Shuffle this card; Fairy monsters gain ATK",
    ],
    "tovethedomesticated": [
        "Draw 1 card; send up to 2 cards",
        "Shuffle this card; send 1 monster",
        "Send up to 2 cards from your hand",
    ],
    "domesticapraerie": [
        'Tribute this card; add 1 "Domestica" monster',
    ],
    "domesticaanjelie": [
        'Tribute this card; add 1 "Domestica" Spell/Trap',
    ],
    "domesticalunalie": [
        'Tribute this card; add 1 "Domestica" card',
        "Send 1 card from your hand to the GY",
    ],
    "domestication": [
        "Reveal a Fusion Monster and material",
        "Shuffle this card into the Deck instead",
    ],
    "domesticunderworld": [
        "Shuffle that card; add 1 monster",
        'Special Summon "Domestica" Fairy monsters',
        "Send that monster to the GY",
    ],
    "domesticaintheunderworld": [
        "Set this card from your GY",
        "Draw cards, then send cards",
    ],
    "domesticainthewild": [
        "Set this card from your GY",
        "Reveal a Fusion Monster",
        "Tribute 1 monster",
        "Fusion Summon that monster",
    ],
    "domesticakyrie": [
        "Special Summon this card",
        'Activate 1 "Domestic Underworld"',
        'Send 1 "Domestica" monster',
    ],
    "pipinthewild": [
        "Tribute this card; send all monsters",
        'Return this card; add "Pip, the Domesticated"',
    ],
    "branchingtoguidance": [
        "Reveal 1 monster; Special Summon 1 Guidance Token",
        "Banish this card; Special Summon 1 Guidance Token",
    ],
    "rigelthethousandarmed": [
        "Gain ATK and attack all monsters",
    ],
    "prophecyofinfernos": [
        "Return 1 FIRE Extra Deck monster; Special Summon this card",
    ],
    "prophecyofwaterfalls": [
        "Return 1 WATER Extra Deck monster; Special Summon this card",
    ],
    "prophecyofboulders": [
        "Return 1 EARTH Extra Deck monster; Special Summon this card",
    ],
    "prophecyofstorms": [
        "Return 1 WIND Extra Deck monster; Special Summon this card",
    ],
    "prophecyofrays": [
        "Return 1 LIGHT Extra Deck monster; Special Summon this card",
    ],
    "prophecyofshadows": [
        "Return 1 DARK Extra Deck monster; Special Summon this card",
    ],
    "stellaeroftheswamp": [
        'Xyz Summon using 1 "Stellaer" monster',
        "Detach 2 materials; destroy 1 face-up monster",
        "Destroy this card; draw 1 card",
    ],
    "sustainedsuccubussaria": [
        'Add 1 "Stain" card',
        "Shuffle cards into the Deck",
        'Shuffle 1 "Stain" card from your GY',
        "Make this card's ATK become 0",
    ],
    "astainlessstory": [
        'Send 1 "Stain" monster; apply its Summon effect',
        "Banish this card; each player draws 1 card",
        "Add it to the hand",
        "Place it on the bottom of the Deck",
        "Set it",
    ],
    "mylothedomesticated": [
        'Add 1 "Domestica" Fairy monster',
        "Shuffle this card; protect Fairy monsters",
    ],
    "nuwathedomesticated": [
        'Add 1 "Domestica" Fairy monster',
        "Shuffle this card; prevent activations",
    ],
    "mylointhewild": [
        "Tribute this card; Set all monsters",
        'Return this card; add "Mylo, the Domesticated"',
    ],
    "nuwainthewild": [
        "Tribute this card; negate all other monsters",
        'Return this card; add "Nuwa, the Domesticated"',
    ],
    "onibi": [
        "Normal Summon 1 Spirit monster",
        "Tribute this card from your hand",
        'Add 1 Spirit monster except "Onibi"',
    ],
    "enra": [
        "Normal Summon this card from your hand",
        "Normal Summon 1 Spirit monster",
        "Make 1 Spirit monster indestructible by battle",
    ],
    "kokeshisa": [
        "Tribute 1 Spirit monster; Normal Summon this card",
        "Return 1 monster to the hand",
        "Make 1 Spirit monster untargetable",
    ],
    "shishi": [
        "Tribute 1 other Spirit monster; draw 2 cards",
        "Return 1 face-up card to the hand when it leaves",
    ],
    "muramasa": [
        "Tribute Summon using an opponent's Special Summoned monster",
        "Add or equip 1 Spirit Equip Spell",
        "Add it to the hand",
        "Equip it to this card",
    ],
    "kanmuriyama": [
        "Add 1 Spirit monster with a different Attribute",
        "Add this card to the hand",
        "Return the battling monster to the hand",
    ],
    "takamanohara": [
        "Discard 2 cards; add up to 2 Spirit monsters",
        "Banish this card; stop a Spirit monster returning to hand",
    ],
    "reitachigakitahi": [
        "Shuffle up to 3 Spirit monsters into the Deck; draw 1",
    ],
    "otakemarutheaccuser": [
        "Prevent other Spirit monsters returning during the End Phase",
        "Return 1 opponent's card to the hand",
        "Return this card to the Extra Deck; Special Summon 2 Spirit monsters",
    ],
    "championofthegrandblue": [
        'Add or Special Summon 1 "Grand Blue" card',
        "Add it to the hand",
        "Special Summon it",
        'Special Summon this card and equip 1 "Grand Blue" monster',
    ],
    "divingdaughtersofthegrandblue": [
        'Send 1 "Grand Blue" monster from your Deck to the GY',
        'Target 1 other "Grand Blue" card; Special Summon this card',
    ],
    "serenemermaidofthegrandblue": [
        "Special Summon this card from your hand",
        'Fusion Summon 1 "Grand Blue" Fusion Monster',
    ],
    "jellylassofthegrandblue": [
        'Special Summon this card if you control "Umi"',
        'Fusion Summon 1 "Grand Blue" Fusion Monster',
        'Special Summon 1 other "Grand Blue" monster from your GY',
    ],
    "jellymissofthegrandblue": [
        'Special Summon this card if you control a "Grand Blue" monster',
        "Negate 1 face-up opponent card and gain 800 ATK/DEF",
        'Fusion Summon 1 "Grand Blue" Fusion Monster from your GY materials',
    ],
    "brillianceofthegrandblue": [
        'Add 1 "Grand Blue" card',
        "Add this card to your hand",
        'Send 1 "Grand Blue" card to the GY',
        "Discard 1 card",
    ],
    "citywithinthegrandblue": [
        'Add 1 "Grand Blue" monster',
    ],
    "grandblueprincess": [
        'Add or send 1 "Grand Blue" card',
        'Special Summon 1 "Grand Blue" monster, then send the target',
        "Shuffle 1 banished card; gain 300 DEF",
        "Add it to the hand",
        "Send it to the GY",
    ],
    "oracleofthegrandblue": [
        "Negate 1 face-up monster, then destroy",
        'Set or add 1 "Grand Blue" Spell',
        "Destroy 1 face-up opponent card",
        "Set it",
        "Add it to the hand",
    ],
    "grandbluematriarch": [
        "Tribute 1 WATER monster; negate the activation",
        "Special Summon that WATER monster",
    ],
    "grandblueprince": [
        "Special Summon 1 WATER monster from your GY",
        "Shuffle 1 card from the GY into the Deck",
        'Send 1 "Grand Blue" card to the GY',
    ],
    "stellaerofthelightningrunes": [
        "Special Summon this card from your hand",
        'Special Summon 1 "Stellaer" Xyz Monster from your GY',
    ],
    "priestessofnephthys": [
        'Destroy 1 "Nephthys" monster in your Deck',
        'Shuffle this card into the Deck; add 1 "Nephthys" Spell/Trap',
    ],
    "sacredfeatherofnephthys": [
        'Ritual Summon 1 "Nephthys" Ritual Monster',
        'Destroy 1 card you control; place 1 "Nephthys" Continuous Trap',
        "Use hand/field monsters",
        "Use 1 monster from the Deck",
    ],
    "stellaerofthefrozen": [
        'Xyz Summon using 1 "Stellaer" monster',
        "Detach 2 materials; Set 1 face-up card",
        "Destroy this card; draw 1 card",
    ],
    "rageofnephthys": [
        "Make opponent's monsters lose ATK",
        "Shuffle 4 cards; change the activated effect",
    ],
    "toveinthewild": [
        "Tribute this card; return Spell/Trap Zone cards",
        'Return this card; add "Tove, the Domesticated"',
    ],
    "remembranceofthemelody": [
        "Return up to 3 banished Spells/Traps to the GY",
        "Banish this card; add 1 banished Spell/Trap",
    ],
    "chaosfusion": [
        "Fusion Summon 1 LIGHT or DARK Fusion Monster",
        "Banish this card; return LIGHT and DARK monsters",
    ],
    "ursarcticmikailus": [
        "Tribute 1 other Level 7+ monster; Special Summon this card",
        'Set 1 "Ursarctic" Spell/Trap from your Deck',
        "Draw 1 card",
        "This Set card can be activated this turn",
    ],
    "ursarcticmegailus": [
        "Tribute 1 other Level 7+ monster; Special Summon this card",
        "Destroy 1 monster your opponent controls",
        "Draw 1 card",
    ],
    "ursarcticleoship": [
        'Add 1 "Ursarctic" card',
        'Special Summon 1 "Ursarctic" monster from your hand',
    ],
    "ursarcticoctantis": [
        'Special Summon 1 Level 7 "Ursarctic" Synchro Monster',
        'Banish this card; Special Summon 1 "Ursarctic" monster',
    ],
    "ursarctichextanius": [
        "Special Summon 1 WATER monster with 700 ATK or DEF",
        'Shuffle up to 3 other "Ursarctic" cards; draw 1',
    ],
    "ursarcticnordbar": [
        'Special Summon 1 "Ursarctic" monster from your GY',
        'Add 1 "Ursarctic" monster',
        "Negate activation and destroy",
    ],
    "stardrakeofgraviticcoils": [
        "Xyz Summon this card using 1 lowest-ATK/DEF monster",
    ],
    "reactorshocker": [
        "Negate all other activated effects in this Chain",
    ],
    "thecondescender": [
        "Send this card to the GY; reduce Level/Rank",
        "Special Summon this card from your GY",
    ],
    "stainedbirdbria": [
        'Discard 1; shuffle this into opponent\'s Deck and add 1 "Stain" card',
        "Place a GY/banished card on the bottom of the Deck or add it",
        "Place it on the bottom of the Deck",
        "Add it to the hand",
    ],
    "staineddeerdante": [
        "Destroy 1 card your opponent controls",
        'Show a face-up "Stain" card; shuffle this into opponent\'s Deck',
    ],
    "stainedfoxfeness": [
        "Special Summon this card from your hand",
        "Negate 1 other face-up card",
        'Send 1 Level 4 or lower "Stain" monster; shuffle this into opponent\'s Deck',
    ],
    "stainedraptorrollo": [
        "Special Summon 1 monster from the GY",
        "Shuffle this into opponent's Deck; place that monster on top of the Deck",
    ],
    "stainedsolitaire": [
        'Reveal 1 "Stain" Fusion Monster; Special Summon this card',
        'Shuffle a "Stain" monster into opponent\'s Deck; add 1 "Stain" card',
    ],
    "stargazerofthestained": [
        'Tribute this card; add 1 "Stain" card',
        'Banish this card; Special Summon 1 face-up "Stain" monster from opponent\'s Deck',
    ],
    "stainedscionesssilia": [
        'Fusion Summon 1 "Stain" Fusion Monster',
        'Discard 1; send and add 1 "Stain" card',
    ],
    "stainedsovereignsilas": [
        'Add or Set 1 "Stain" card',
        "Prevent a face-up card's effects from being activated",
        'Shuffle this into opponent\'s Deck; Special Summon 1 "Stain" monster',
        "Add to hand",
        "Set it",
    ],
    "stainedsilhouette": [
        "Special Summon this card from your hand",
        'Reveal 1 "Stain" card; activate 1 effect',
        'Special Summon 1 low-Level "Stain" monster',
        "Copy an opponent monster's name and effects",
    ],
    "abstainfromlight": [
        'Fusion Summon 1 "Stain" Fusion Monster',
    ],
    "shatteringsustained": [
        'Tribute 1 "Stain" monster; Special Summon 1 low-Level "Stain" monster',
        'Banish 1 "Stain" monster; Set this card',
        'Tribute 1 face-up "Stain" monster in opponent\'s Deck',
    ],
    "stainedavatar": [
        'Banish a face-up "Stain" monster instead',
        "Destroy 1 other card on the field",
        'Apply a "Stain" Spell/Trap\'s activation effect',
    ],
    "stainedsorceresssilphia": [
        'Shuffle 1 "Stain" monster into opponent\'s Deck next Standby Phase',
        "This card gains 300 ATK",
        "Lose 2000 ATK; banish 2 monsters until the End Phase",
    ],
    "distaineddruiddragar": [
        "Tribute 1 monster; gain LP and Set opponent monsters",
    ],
    "stainlesskaleidragon": [
        "Negate the Summon or effect and destroy",
        "Look at opponent's hand and Set cards",
    ],
    "aetherstormzenithwiretailedsypharion": [
        "Xyz Summon using 1 Rank 8 Dragon Xyz Monster",
        "Detach 1 material; destroy 1 opponent card",
        "Attach 1 Dragon monster you control as material",
    ],
    "heartofthecards": [
        "Declare 1 card name",
    ],
    "theorcustograph": [
        'Special Summon 1 banished "Orcust" monster',
        "Banish this card; negate 1 face-up opponent card",
    ],
    "galatea2theorcustdivider": [
        'Return 1 banished "Orcust" card to the GY',
    ],
    "tomeofeclipse": [
        "Banish all other Spell/Trap Cards on the field",
    ],
    "eclipseobserverbaleygr": [
        'Banish 1 "Eclipse" Quick-Play Spell; copy its activation effect',
    ],
    "eclipseobserverchandra": [
        "Detach 1 material; excavate and add 2 cards",
        "Shuffle up to 3 banished cards into your Deck",
        "Send opponent cards to the GY, then opponent draws",
    ],
    "eclipseobserverseara": [
        "Return all opponent Spell/Trap Cards to the hand",
        "Negate a Spell/Trap activation, destroy it, then opponent draws 2",
        'Set up to 2 "Eclipse" Quick-Play Spells',
    ],
    "ethermademoiselle": [
        "Special Summon 1 LIGHT or DARK monster from your GY",
        "Negate and destroy an opponent card/effect on the field",
    ],
    "eclipseobserveraaliyah": [
        "Special Summon this card from your hand",
        "Destroy 1 opponent Spell/Trap",
        "Place 1 card in a GY on the bottom of the Deck",
    ],
    "eclipseobserverriley": [
        'Take 1 "Eclipse Observer" card from your Deck',
        'Add 1 "Eclipse" Quick-Play Spell from your GY',
        "Add the selected card to your hand",
        "Special Summon the selected monster",
    ],
    "eclipseobservernora": [
        'Send 1 "Eclipse" Quick-Play Spell or "Eclipse Observer" card to the GY',
        "Draw 1 card",
    ],
    "eclipseobserverella": [
        "Special Summon this card, then opponent draws 2",
        'Set 1 "Eclipse" Quick-Play Spell',
        'Special Summon 1 "Eclipse Observer" monster from your GY',
    ],
    "eclipseobservermaya": [
        'Discard this card; Set 1 "Eclipse" Quick-Play Spell from your hand',
        "Special Summon this card from your GY",
    ],
    "eclipseobservatory": [
        'Add 1 "Eclipse Observer" monster and 1 "Eclipse" Quick-Play Spell',
        "Negate and banish the Special Summoned monster",
    ],
    "grimoireofeclipse": [
        'Fusion Summon 1 "Eclipse Observer" monster',
    ],
    "encyclopediaofeclipse": [
        "Negate all face-up monsters, then opponent draws",
    ],
    "manualofeclipse": [
        "Banish up to 5 opponent GY monsters",
    ],
    "spellbookofeclipse": [
        "Xyz Summon 1 Spellcaster Xyz Monster",
    ],
    "nemleriasnightmare": [
        "Special Summon this card as an Effect Monster",
        "Banish 2 Extra Deck cards; destroy 1 opponent card",
    ],
    "nemleriasdreambedroom": [
        'Excavate cards, then Special Summon excavated "Nemleria" monsters',
        'Banish 2 Extra Deck cards; add 1 "Nemleria" card from GY',
        'Special Summon excavated "Nemleria" monsters',
    ],
    "nemleriadreamcreatorpyjama": [
        'Discard 1 "Nemleria"; place "Dreaming Nemleria" in Extra Deck; Special Summon this card',
        'Banish 2 Extra Deck cards; make 1 "Nemleria" card unaffected by earlier Chain effects',
        "Return 1 card your opponent controls to the hand",
    ],
    "nemleriadreamdevourersoleil": [
        "Banish 3 Extra Deck cards; Special Summon this card",
        'Send 1 Level 10 Beast; Special Summon 1 "Nemleria" monster from Deck',
    ],
    "pyjamapartyofhappynemleria": [
        'Banish 2 Extra Deck cards; add 1 "Nemleria" monster',
        "Banish 1 card your opponent controls",
    ],
    "nightnightnemleria": [
        'Place "Dreaming Nemleria" in Extra Deck; Set 1 "Nemleria" Spell/Trap',
    ],
    "rushatthegnome": [
        "Target 1 opponent monster; it cannot be Tributed or used as material this turn",
        "Activate this Trap from your hand while you control no cards",
    ],
    "calculeet": [
        "Target 1 Cyberse; add a Cyberse with matching ATK/DEF, then maybe banish the target",
    ],
    "digitaleet": [
        "Target 1 Cyberse; Special Summon this card, then maybe banish that target",
        "Fusion Summon 1 Cyberse Fusion Monster using this card",
        "Fusion monster gains 1000 ATK/DEF per zero-stat material",
    ],
    "virtualeet": [
        "Banish 1 Cyberse monster from your GY; destroy 1 opponent card",
    ],
    "gladiatorbeastsabearius": [
        'Special Summon 1 Beast "Test" monster from your Deck',
        'Shuffle this card into the Deck; Special Summon 1 "Gladiator Beast" monster',
    ],
    "gladiatorbeastattrocitar": [
        'Shuffle monsters you control; Special Summon "Gladiator Beast" monsters',
        'Shuffle this card into the Deck; Special Summon 1 "Gladiator Beast" monster',
    ],
    "gladiatorbeastsatyrius": [
        'Special Summon 1 Level 4 or lower "Gladiator Beast" monster',
        'Return this card to the Extra Deck; Special Summon 1 "Gladiator Beast" monster',
        'Special Summon "Gladiator Beast Satyrius" by shuffling 2 materials',
    ],
    "graylingthegrayscaleimp": [
        'Main Phase: send 1 "Grayscale" monster from Deck to GY',
        'If sent to GY: discard 1; add 1 Level 8 "Grayscale" monster',
    ],
    "graysentrytheguardofgrayscale": [
        'Main Phase: Special Summon this card from hand',
        'If Special Summoned: immediately Xyz Summon a "Grayscale" Xyz Monster',
        'If a "Grayscale" Link is Summoned: discard 1; Special Summon this from GY',
    ],
    "grayroverthewanderinggrayscale": [
        'Main Phase: Special Summon this card from hand',
        'If Special Summoned: immediately Link Summon a "Grayscale" Link Monster',
        'If a "Grayscale" Xyz is Summoned: discard 1; Special Summon this from GY',
    ],
    "graylockthesorcererofgrayscale": [
        'Main Phase: Special Summon this card from hand',
        'If Special Summoned: Set 1 "Grayscale" Spell/Trap from Deck',
        'If a "Grayscale" monster is Summoned: discard 1; Special Summon this from GY',
    ],
    "grayhexthechanterofgrayscale": [
        'Main Phase: Special Summon this card from hand',
        'If Special Summoned: add or send 1 "Grayscale" card from Deck',
        'Add the selected "Grayscale" card to your hand',
        'Send the selected "Grayscale" card to the GY',
        'If a "Grayscale" monster is Summoned: discard 1; Special Summon this from GY',
    ],
    "grayseerthegrayscalespy": [
        'Main Phase: discard 1; Special Summon 1 non-Link "Grayscale" from Deck/GY',
    ],
    "grayterrorthegrayscalebeast": [
        'Opponent monster effect: Tribute pointed "Grayscale"; rewrite that effect',
        'Then attach 1 monster from either GY to a "Grayscale" Xyz Monster?',
    ],
    "graydimmthegrayscaleshadow": [
        'Detach 1; Special Summon 1 "Grayscale" monster from your GY',
        'Opponent GY/banished effect: detach 1; rewrite that effect',
    ],
    "grayshadethephantomofgrayscale": [
        'Opponent Spell/Trap: detach 1; attach 1 GY Spell to your Xyz',
        'End Phase: detach 2; add 1 "Grayscale" card from your GY',
    ],
    "graydeuxtheeternalgrayscaleentity": [
        'Xyz Summon this using Rank 8 Xyz + Link-4 "Grayscale"',
        'If Xyz Summoned: attach opponent monsters up to your "Grayscale" count',
        'Opponent effect: detach 2; rewrite it to attach a monster',
    ],
    "grayscaleawakeningrevelation": [
        'Reveal 1 "Grayscale" monster; add different "Grayscale" monster, then discard',
        'GY: banish this; Special Summon 1 Grayscale Token',
    ],
    "grayscaleawakeningeclipse": [
        'Discard 1 "Grayscale" monster; draw 1 card',
        'Discard 1 card; Set 1 "Grayscale" Spell/Trap from your GY',
        'Use Eclipse: draw 1 or Set a "Grayscale" Spell/Trap from GY',
    ],
    "grayscaleawakeningnullbind": [
        'Activate: negate opponent monsters up to your Xyz/Link count',
        'GY: banish this; Special Summon 1 "Grayscale" monster negated',
        'Attach negated non-LIGHT monsters to a "Grayscale" Xyz Monster?',
    ],
    "nemleriabigeepy": [
        'Shuffle banished cards; Special Summon "Nemleria" monsters',
        "Banish this card; opponent banishes 3 Extra Deck cards; negate 1 opponent card",
        'Special Summon "Nemleria" monsters',
    ],
    "nemleriadreamcreatorveilleuse": [
        'Discard 1 "Nemleria"; place "Dreaming Nemleria" in Extra Deck; Special Summon this card',
        "Destroy 1 card your opponent controls",
        'Banish 3 Extra Deck cards; add 1 "Nemleria" Spell',
        'Add "Dreaming Nemleria" to your hand',
        'Shuffle "Dreaming Nemleria" into the Deck',
        'Recover "Dreaming Nemleria" from Extra Deck',
    ],
    "aipexlarva": [
        "Special Summon this card from your hand",
        "If Summoned: draw 1, reveal it, then Special Summon it if it is a Beast",
        'Beast monster effect: Tribute this; activate an "A.I.P" Trap this turn',
        "Special Summon the revealed Beast monster?",
    ],
    "aipexshrieker": [
        'Tribute this; Special Summon 2 Level 6 or lower "A.I.P Ex" monsters from Deck',
        'Banish this from GY instead of destroying your "A.I.P Ex" monster',
    ],
    "aipexclaw": [
        "Special Summon this card from your hand",
        "If Summoned: send 1 Beast monster from Deck to GY",
        'Beast monster effect: Tribute this; Special Summon 1 "A.I.P Ex" monster from GY',
        "Attach this card to the Xyz Monster as material?",
    ],
    "aipexmaw": [
        "Special Summon this card from your hand",
        'If Summoned: Set 1 "A.I.P" Trap from Deck',
        'Beast monster effect: Tribute this; rewrite it to destroy non-"A.I.P Ex" Beasts',
    ],
    "aipexpredator": [
        "Tribute 1 Beast monster; Special Summon this card from hand or GY",
        'If Summoned: Set 1 "A.I.P" Spell/Trap from Deck',
    ],
    "aiplab": [
        "Activate: optionally Special Summon 1 Beast monster from hand or GY",
        'Beast monster effect: all "A.I.P Ex" monsters you control gain 300 ATK',
        'If an "A.I.P Ex" monster is Special Summoned: change 1 Beast monster\'s Level by 3',
        "Special Summon 1 Beast monster from hand or GY?",
        "Increase Level by 3",
        "Decrease Level by 3",
    ],
    "failuresoftheaip": [
        'Attach 1 opponent monster to an "A.I.P Ex" Xyz Monster',
        'GY: banish this; shuffle another "A.I.P" Trap into Deck, then draw 1',
    ],
    "aipexassimilation": [
        'Take control of 1 opponent monster; treat it as "A.I.P" and negate it',
        'GY: banish this; shuffle another "A.I.P" Trap into Deck, then draw 1',
    ],
    "aipexhivemind": [
        "Target 1 monster in either GY; shuffle it, then draw or Xyz Summon",
        "Activate this Continuous Trap",
    ],
    "calleroftheaipex": [
        "If Special Summoned: Special Summon 1 Beast from hand or either GY",
        "Main Phase: detach 1; reorder the top 5 cards of both Decks",
    ],
    "zeromotheroftheaipex": [
        "Main Phase: detach 1; attach up to 2 monsters on the field to this card",
    ],
    "redeyesgearfriedtheironknight": [
        'If Summoned: add 1 "Red-Eyes" Spell/Trap, then lock Link Summons',
        'GY: banish this; shuffle 5 other "Red-Eyes" cards, then maybe draw',
        'Draw 1 card because "Red-Eyes Black Dragon" was shuffled?',
    ],
    "redeyesmoondragon": [
        "Equip this card from hand/GY to a monster you control",
        'Equipped: destroy another Dragon/Warrior/Fiend Monster Card; add a "Red-Eyes" monster',
    ],
    "redeyesmeteormetaldragon": [
        'If Summoned: equip 1 "Red-Eyes" monster from hand/GY',
        "Main Phase: Fusion Summon a Dragon/Warrior/Fiend Fusion Monster",
        'Fusion Material: equip this card to a "Red-Eyes" monster',
    ],
    "redeyesroar": [
        'Add 1 "Red-Eyes" monster from Deck to hand',
        'Equip 1 Level 4 or lower "Red-Eyes" monster to a face-up monster',
        "GY: banish this; Fusion Summon a Dragon/Warrior/Fiend Fusion Monster",
    ],
    "redeyesturbodragon": [
        'If Fusion Summoned: add 1 "Red-Eyes" Spell/Trap from Deck',
        "Main Phase: send 1 Equip Card; destroy 1 opponent card",
    ],
    "redeyesboosterdragon": [
        'If Fusion Summoned: add 1 "Red-Eyes" monster during this End Phase',
        "Main Phase: send 1 Equip Card; negate 1 opponent monster",
    ],
    "heraldofwhitelight": [
        "If sent by card effect: add 1 Ritual Monster or Ritual Spell",
        "GY: banish this and discard Fairy; negate targeting effect",
    ],
    "thunderdragonbehemoth": [
        "Banish Thunder monsters from hand and field; Special Summon this",
        'If Special Summoned: add up to 2 "Thunder Dragon" cards, then discard 1',
        "Banish 1 Thunder from GY instead of destroying this card",
    ],
    "glitchlingbitron": [
        'Special Summon 1 "Bitron" from your hand, Deck, or GY',
        'Send 1 "Glitchling" Spell/Trap; apply its activation effect',
        "Place 1 Corruption Counter on a card on the field?",
    ],
    "glitchlingprotron": [
        'Special Summon 1 "Protron" from your hand, Deck, or GY',
        'Tribute this card; Ritual Summon 1 "Glitchling" Ritual Monster',
        "Place 1 Corruption Counter on a card on the field?",
    ],
    "glitchlingwitch": [
        'Reveal this card and another monster; add 1 "Glitchling" monster',
        'Ritual Summon 1 "Glitchling" Ritual Monster from Deck or Extra Deck',
    ],
    "glitchlingdatatransfert": [
        "Banish this card; Pendulum Summon a Cyberse monster",
    ],
    "glitchlingoctron": [
        'Add up to 2 "Glitchling" cards from GY/banishment/Extra Deck',
        "Banish this card; place Corruption Counters",
    ],
    "glitchlingdigitron": [
        'Special Summon 1 "Digitron" from your hand, Deck, or GY',
        "Tribute 1 Cyberse; negate a hand/GY monster effect",
        "Place 1 Corruption Counter on a card on the field?",
    ],
    "glitchlingmage": [
        "Ritual Summon Cyberse Ritual Monsters using Cyberse monsters you control",
        'Reveal this card and another monster; add 1 "Glitchling" Spell/Trap',
        "Ritual Summon 1 Cyberse Ritual Monster using hand/Deck materials",
    ],
    "charmeliakiana": [
        'Activate 1 "Charmelia" Continuous Spell/Trap',
        "If Tributed for a Ritual Summon: draw 1 card",
    ],
    "charmeliahanabi": [
        'Discard 1 other "Charmelia" monster; Special Summon this card and 1 different-name monster',
        'If Tributed for a Ritual Summon: activate 1 "Charmelia" Continuous Spell/Trap',
    ],
    "charmeliaelysia": [
        "Discard this card; Ritual Summon 1 \"Charmelia\" Ritual Monster",
        'If Tributed for a Ritual Summon: place this on the bottom of the Deck, then Special Summon 1 "Charmelia" monster',
    ],
    "charmeliarobin": [
        'Discard this card, or banish it from GY; Special Summon 1 "Charmelia" monster',
        'If Tributed for a Ritual Summon: add 1 "Charmelia" card',
    ],
    "charmeliapray": [
        'Ritual Summon 1 "Charmelia" Ritual Monster',
    ],
    "charmeliadeal": [
        'Add 1 "Charmelia" Ritual Monster and/or Ritual Spell',
        'Place this card face-up in your Spell & Trap Zone',
    ],
    "charmeliabeast": [
        'Add this card to your hand, then draw for your "Charmelia" Ritual Monsters',
    ],
    "magicalgirlexplosion": [
        'Tribute 1 "Charmelia" monster; negate and banish 1 opponent monster',
        'Special Summon 1 "Charmelia" Ritual Monster',
    ],
    "charmeliafairykyubey": [
        'Reveal and shuffle this card; Special Summon 1 "Charmelia" monster from Deck',
        "Target 1 opponent monster; place it in your Spell & Trap Zone",
    ],
    "charmeliafairymorningstar": [
        "Send 1 Continuous Spell/Trap; negate and destroy up to 2 opponent cards",
        'If sent to GY: add up to 2 "Charmelia" cards',
    ],
    "glitchlingleotron": [
        'Destroy this card; Ritual Summon 1 "Glitchling" Ritual Monster',
        'Special Summon "Bitron", "Protron", or "Digitron"',
        "Tribute Cyberse monsters; negate a Spell/Trap effect",
        'Special Summon a "Glitchling" monster that mentions it?',
    ],
    "glitchlingcorruption": [
        'Add 1 "Glitchling" card from Deck or face-up Extra Deck?',
        'Ritual Summon 1 "Glitchling" monster from GY or Extra Deck',
        "Place Corruption Counters on this card",
    ],
    "glitchlinghexatron": [
        "Add Cyberse Ritual and Ritual Spell/Cyberse Normal cards",
        "Remove counters; destroy your card; negate and gain ATK",
    ],
    "aureliondivineillumination": [
        "Declare up to 3 names; excavate bottom 3; maybe Special Summon this",
        "Return this card to hand; negate opponent activation",
        "Declare another card name?",
    ],
    "lanceluminarjusticiar": [
        'If opponent Special Summons: Special Summon this, then maybe add "Aurelion"',
        "Opponent Special Summons: draw 1, then bottom 1 hand card",
        'Add "Aurelion Divine Illumination" from Deck to hand?',
    ],
    "scarstechdraco": [
        "CL2+: Special Summon this card from your hand",
        'If Summoned: shuffle up to 5 "Scarstech" cards, then draw 1',
    ],
    "scarstechwyvern": [
        "CL2+: Special Summon this card from your hand",
        'If Summoned: send 1 "Scarstech" monster from Deck to GY',
        'CL2+: "Scarstech" monsters gain 100 ATK/DEF x Chain Link',
    ],
    "scarstechinvader": [
        "CL3+: send this to GY; take control, make DARK/Galaxy",
        'GY: CL5+ or "Scarstech" activation; Special Summon this',
    ],
    "gananthescarstechcity": [
        "When a card/effect resolves: this card gains 300 ATK",
    ],
    "qeretsthescarstechmothership": [
        'When a card/effect resolves: your "Scarstech" monsters gain 300 ATK',
        "Lose exactly 3000 ATK; negate that targeting activation",
    ],
    "adamantiosthedarkarmor": [
        "Detach 1 material; equip 1 Equip Spell from hand, Deck, or GY",
        "Destroy 1 Equip Spell you control instead of this leaving",
    ],
    "discipleoffire": [
        'Reveal this card; add "Phlogistic Uprising!"',
        "GY after LP paid: discard 1; add 1 FIRE monster from GY",
        "GY after LP paid: Special Summon this, then maybe gain LP",
    ],
    "sorceressoffire": [
        'Shuffle up to 2 "Phlogist" Spell/Trap Cards; Special Summon this',
        'Discard this; pay LP; send 1 monster that lists "Phlogiston Dragon"',
    ],
    "phlogistonsroar": [
        "Set-turn permission during your turn",
        'Pay LP; negate opponent monster effect with higher ATK than "Phlogiston Dragon"',
        "GY after LP paid: Set this card, then banish it when it leaves",
    ],
    "harpiecyberdancer": [
        'Return 1 "Harpie Lady" monster; Special Summon this card',
        'Send 1 "Harpie" monster; Normal Summon 1 Winged Beast',
        'If sent from field to GY: Set 1 "Harpie Lady" Spell/Trap',
    ],
    "harpieladysistersphoenixformation": [
        'If Synchro Summoned: destroy cards using "Harpie Lady" GY targets',
        'Tribute this; Special Summon "Harpie Lady" monsters, then bounce cards',
    ],
    "mirageformationdragon": [
        'Reveal this and "Elegant Egotist"; Special Summon this with material',
        'If Special Summoned from Extra Deck: Set "Harpie Lady" Spell/Trap Cards',
        "Detach 1; target 1 card you control and 1 opponent face-up card",
        "Return both targeted cards to the hand",
        "Destroy both targeted cards",
    ],
    "wyvernalluna": [
        "Target 1 WIND Insect monster in your GY; add it to your hand",
        'Special Summon this card, then maybe send 1 "Wyvernal" monster from Deck to GY',
    ],
    "wyvernalcaudina": [
        'Reveal this card; Special Summon 1 other "Wyvernal" monster, then discard this card',
        'Send 2 "Wyvernal" monsters with the same name from Deck to GY',
    ],
    "wyvernalmyops": [
        "Banish 1 Insect monster from your GY; Special Summon this card",
        "Special Summon 1 WIND Insect monster from your hand",
        "Banish this card; target 1 opponent card; negate its effects",
    ],
    "wyvernalcrenata": [
        "Special Summon this card by sending 1 Insect monster from hand or field to GY",
        'Set 1 "Wyvernal" Spell/Trap from Deck',
        "If sent to GY as Fusion Material: draw 1 card",
    ],
    "wyvernalsphinx": [
        'Reveal this card; Fusion Summon 1 "Wyvernal" Fusion Monster',
        "Banish 1 other card from your GY; add this card to your hand",
    ],
    "wyvernallymantria": [
        "If Fusion Summoned: add 1 WIND Insect monster from Deck",
        "Target 1 Insect monster in your GY; Special Summon it",
    ],
    "wyvernalmegalopyge": [
        'If Fusion Summoned: add 1 "Wyvernal" card, then maybe destroy 1 other card',
        "Destroy 1 WIND Insect monster you control; destroy all opponent monsters",
    ],
    "wyvernalsanctuary": [
        'Send 1 Insect monster you control to GY; Special Summon 1 "Wyvernal" monster from Deck',
        "Fusion Summon by shuffling Insect materials from hand, GY, or banishment into Deck",
    ],
    "wyvernalgathering": [
        'Add 1 "Wyvernal" monster from Deck and send another to GY',
        "Banish this card; shuffle up to 4 Insect monsters from GY into Deck, then draw",
    ],
    "devoteeofthepyre": [
        'Add 1 "Pyre" Spell from your Deck to your hand',
    ],
    "vaylantzdestroyerpatrician": [
        "Special Summon this card to the Main Monster Zone in its same column",
        "Move 1 monster to an adjacent Main Monster Zone",
    ],
    "arktosxvaylantzgamemaster": [
        "Special Summon this card to the Main Monster Zone in its same column",
        "Move 1 monster you control to another Main Monster Zone",
    ],
    # July 2026 batch: explicit aux.Stringid messages audited against every
    # script call site. Keep descriptions, prompts, and options in slot order.
    "starfurybauydragon": [
        "Banish 3 cards from your GY; return 1 card on the field to the hand",
        'Shuffle this card into the Extra Deck; add 1 "Bau" card from your GY or banishment',
    ],
    "baeldemonincarnate": [
        "Banish 1 material and the top 4 cards of your Deck; change this card's ATK",
        "Special Summon 1 Level 4 or lower FIRE Fiend from your banishment",
    ],
    "bauyworld": [
        'Add or banish 1 "Bau" monster from your Deck',
        'Banish the selected "Bau" monster and 1 card from your hand',
    ],
    "bauyspellcasting": [
        'Activate "Bauy World" or Special Summon 1 "Bau" Tuner',
        "Set this banished card",
        'Activate 1 "Bauy World"',
        'Special Summon 1 "Bau" Tuner',
        "Negate and banish 1 face-up card",
    ],
    "raibau": [
        "Negate a Spell/Trap activation",
        "Set this banished card",
    ],
    "bauyemergencyroom": [
        'Pay 500 LP; Special Summon 1 "Bau" monster from your GY or banishment',
        "Place this banished card face-up in your Spell & Trap Zone",
    ],
    "bhodithecorruptedhalloweentree": [
        "Special Summon up to 2 Fiend monsters from your GY or banishment",
        "Tribute 1 other Fiend; equip it to this card",
    ],
    "toddlerpumpkien": [
        "Special Summon this card from your hand",
        "Add 1 DARK Zombie monster when this card is used as material",
    ],
    "dreadfulsouldrain": [
        "Discard 2 cards; return all monsters on the field to the hand",
        "Draw up to 2 cards when this face-up card is sent from the Spell & Trap Zone to the GY",
    ],
    "brayshelloftheghoti": [
        'Banish this card and 2 "Ghoti" monsters from your Deck',
    ],
    "shekupstingoftheghoti": [
        "Banish 1 Fish; Special Summon this card",
        'Add or banish 1 Level 4 or lower "Ghoti" monster from your Deck',
        "Special Summon this banished card during the next Standby Phase",
        'Banish the selected "Ghoti" monster',
    ],
    "ghotifromadeeperdepththanthedeepestdeep": [
        "Banish all cards from both GYs",
        'Banish 1 Fish; Set 1 "Ghoti" Trap from your Deck or banishment',
    ],
    "myutantel51": [
        'Banish this card; add 1 "Myutant Evolution Lab" from your Deck',
        'Banish 1 card; Special Summon the corresponding "Myutant" monster',
    ],
    "myutantevolution": [
        'Add 1 "Myutant" card, then optionally place 1 card on the bottom of the Deck and draw',
        'Shuffle a Level 8 or higher "Myutant" into the Deck, then banish and Special Summon',
        "Place 1 card on the bottom of the Deck, then draw 1 card",
    ],
    "myutantamalgamate": [
        'Set 1 "Myutant" Spell/Trap from your Deck, GY, or banishment',
        'Send 1 "Myutant" card, banish the corresponding monster, and copy its effect',
    ],
    "pumpqueenthequeenofghosts": [
        'Special Summon this card, then add 1 "Castle of Dark Illusions"',
    ],
    "pumprincetheprinceofghosts": [
        "Place 3 Pumpkin Counters on this card",
        "Place 1 Pumpkin Counter on this card during the Standby Phase",
    ],
    "hallothegiveroftricks": [
        'Add 1 "Hallo-Ween!" Spell/Trap from your Deck',
        'Special Summon 1 "Ween" monster from your Deck or GY',
    ],
    "weenguidancetotreats": [
        "Special Summon 1 Level 3 Zombie or Fiend from either GY",
        'Special Summon 1 "Hallo" monster from your hand',
    ],
    "hallothehollowtrickster": [
        'Special Summon 1 "Hallo" Spirit monster and inflict damage',
        'Inflict damage to yourself; add 1 "Hallo-Ween!" Spell from your Deck',
    ],
    "halloweenbasketoftreats": [
        'Tribute 1 "Hallo" or "Ween" monster; Special Summon its counterpart',
        "Banish this card from your GY; inflict damage, then destroy the targeted monster",
    ],
    "happyhalloween": [
        'Remove 3 Pumpkin Counters; Special Summon 1 "Hallo" or "Ween" monster from your hand or GY',
    ],
    "anightoffrightonhalloween": [
        'Send 1 "Ween" monster to the GY; Special Summon 1 "Hallo, the Hollow Trickster"',
    ],
    "skewybooboo": [
        "Return this card to the hand; negate a monster effect activation",
        'Add 1 other "Skewy!" monster from your GY to your hand',
    ],
    "skewycandeehex": [
        "Place Candy Counters on this card",
        "Remove 2 Candy Counters; draw 1 card or Special Summon from your Deck",
        "Draw 1 card",
        'Special Summon 1 "Skewy!" monster from your Deck in Defense Position, but negate its effects',
    ],
    "skewypumpkipal": [
        'Reveal the top card of your Deck; add or Special Summon a "Skewy!" monster, otherwise send it to the GY',
        "Place 1 Candy Counter when this card is sent to the GY",
        'Special Summon the revealed "Skewy!" monster',
    ],
    "skewytwickortweat": [
        "Choose which effect to apply",
        'Add 1 "Skewy!" monster from your Deck to your hand',
        'Special Summon 1 "Skewy!" monster from your hand or Deck',
    ],
    "skewypawtytyme": [
        'Negate and destroy a card or effect, then optionally Special Summon 1 "Skewy!" monster',
        'Special Summon 1 "Skewy!" monster from your GY',
    ],
    "crewalcapn": [
        'Add 1 "Crewal" card from your Deck to your hand',
        "Special Summon 1 Monster Card from your Spell & Trap Zone",
        'Send 1 "Crewal" Spell/Trap to the GY; Special Summon this card from your hand or GY',
    ],
    "crewalcrew": [
        'Add 1 "Crewal" Spell/Trap from your Deck to your hand',
        "Place 1 Zombie monster in your Spell & Trap Zone, then Special Summon this card",
    ],
    "crewalhelmsman": [
        "Send 1 face-up Spell/Trap you control to the GY; Special Summon this card",
        "Special Summon 1 Zombie monster from your GY",
        "Special Summon this Monster Card from your Spell & Trap Zone",
    ],
    "crewalsailor": [
        'Send 1 "Crewal" card from your Deck to the GY; place this card in your Spell & Trap Zone',
        'Add 1 "Crewal" or Zombie monster from your GY or banishment to your hand',
    ],
    "morbydripthecrewalwhale": [
        "Place this card and 1 opponent monster in the Spell & Trap Zones",
        "Special Summon this card from your Spell & Trap Zone, then banish Monster Cards in the Spell & Trap Zones",
        "Banish all Monster Cards in the Spell & Trap Zones",
    ],
    "crewalbooty": [
        'Add 1 Level 4 "Crewal" monster from your Deck to your hand',
        "Place 1 Zombie monster from your GY or banishment in your Spell & Trap Zone",
        'Add 1 Level 4 "Crewal" monster from your Deck to your hand',
        "Special Summon 1 Zombie Monster Card from your Spell & Trap Zone",
    ],
    "crewalmeeting": [
        "Send 1 Continuous Trap from your Deck to the GY; place 1 Level 5 Zombie in your Spell & Trap Zone",
        'Banish this card from your GY; add 1 "Crewal" or Zombie monster from your GY',
    ],
    "crewaltide": [
        "Send 1 Level 4 Zombie monster from your Deck to the GY",
        'Special Summon 1 "Crewal" monster from your Spell & Trap Zone, GY, or banishment',
    ],
    "crewalattack": [
        "Special Summon 1 Zombie Monster Card from your Spell & Trap Zone",
        "Place 1 monster you control and 1 opponent card in the same column in the Spell & Trap Zones",
    ],
    "crewalcursedsea": [
        "Xyz Summon using a Zombie monster you control",
        "Place 1 Zombie monster from your GY in your Spell & Trap Zone",
        "Special Summon 1 Monster Card from your Spell & Trap Zone during your opponent's turn",
    ],
    "melvillethecrewalvessel": [
        "Attach 1 opponent card to this card as material",
        "Detach all materials; place this card in your Spell & Trap Zone and reveal the top cards of your Deck",
        'Add the revealed "Crewal" cards to your hand',
    ],
    "ghostrickbat": [
        "Set this card face-down",
        "Special Summon this card face-down or use it as material for an Extra Deck Summon",
    ],
    "ghostrickdjinn": [
        "Set this card face-down",
        'Special Summon this card face-down after a Set or "Ghostrick" monster is Summoned',
        'Change the Levels of your "Ghostrick" monsters',
        "Detach 1 material; grant an effect to a Set opponent monster",
    ],
    "ghostrickslime": [
        "Set this card face-down",
        "Special Summon this card face-down after your opponent Summons a monster",
        "Set the targeted opponent monster face-down",
    ],
    "ghostrickhaunt": [
        "Change a monster's battle position, then optionally return a card to the hand",
        'Set this card from your GY after a Level 1 "Ghostrick" hand effect resolves',
        "Return 1 monster on the field to the hand",
    ],
    "ghostrickcamella": [
        'Detach 1 material; add 1 "Ghostrick" monster from your Deck to your hand',
        'Attach up to 2 "Ghostrick" monsters from your GY or banishment to an Xyz Monster',
    ],
    "ghostrickcutifer": [
        'Xyz Summon this card using a "Ghostrick" Xyz Monster',
        "Detach 1 material; Set 1 opponent's Set card to your field",
        'Attach this card and its materials to another "Ghostrick" Xyz Monster',
    ],
    "ghostrickoni": [
        'Attach 1 "Ghostrick" monster from your Deck, then perform an Xyz Summon',
        'Choose 1 "Ghostrick" monster; reduce an opponent monster\'s ATK by its ATK',
    ],
    "ghostrickpastrygeist": [
        'Detach 1 material; Set 1 "Ghostrick" card from your Deck',
        'Flip 1 Set "Ghostrick" monster face-up',
        'Set 1 "Ghostrick" card from your GY',
    ],
    "vampireavenger": [
        'Special Summon 1 "Vampire" monster from your hand',
        "Pay 500 LP; Special Summon this card from your GY",
    ],
    "vampirelugat": [
        "Pay 500 LP; Special Summon this card when it is added to your hand",
        'Add 1 "Vampire" Spell/Trap from your Deck to your hand',
    ],
    "vampirereptilian": [
        'Pay 500 LP; Special Summon this card, make the Levels 8, then Xyz Summon a "Vampire" monster',
    ],
    "vampiretraveler": [
        "Pay 500 LP; Special Summon this card from your hand",
        'Add 1 "Vampire" card from your Deck to your hand',
        'Pay 500 LP; Special Summon 1 "Vampire" monster from your GY, but banish it when it leaves the field',
    ],
    "vampireestrie": [
        "Destroy 1 opponent monster and gain ATK equal to its original ATK",
        'Pay 1000 LP; add 1 Level 2 "Vampire" monster from your Deck to your hand',
    ],
    "scarstechcrusader": [
        'Special Summon this card from your hand, then only Special Summon DARK monsters',
        'Add 1 "Scarstech" card from your Deck to your hand',
        'Return 1 "Scarstech" card you control to the hand, then destroy 1 opponent card',
    ],
    "scarstechdragon": [
        "Special Summon this card from your hand when a Chain is created",
        'Add 1 "Scarstech" Spell/Trap from your Deck to your hand',
        "Inflict 200 damage for each Chain Link",
    ],
    "scarstechswarmer": [
        "Special Summon this card from your hand or GY, then only Special Summon Galaxy monsters",
        'Special Summon 1 "Scarstech" monster from your Deck based on the Chain Link',
    ],
    "scarstechsniper": [
        "Send this card to the GY; Special Summon 1 Level 4 Galaxy monster from your GY",
        "Special Summon 1 Level 4 DARK monster from your hand or GY",
    ],
    "scarstechbeacon": [
        "Special Summon this card from your hand at Chain Link 3 or higher",
        "Immediately Link Summon 1 Galaxy monster",
    ],
    "scarstechprincipality": [
        "Send this card to the GY; destroy cards up to the current Chain Link",
        "Special Summon this card from your GY at Chain Link 3 or higher",
    ],
    "scarstechstagger": [
        'Send 1 card from your hand to the GY; Special Summon 1 "Scarstech" monster from your hand',
        "Destroy 2 DARK monsters you control; Special Summon this card from your GY",
        "Destroy 1 opponent monster with lower ATK",
    ],
    "scarstechkaiser": [
        'Give all "Scarstech" monsters 200 ATK, then optionally destroy 1 opponent card',
        'Add up to 2 "Scarstech" cards from your GY or banishment to your hand',
        "Destroy 1 opponent card",
    ],
    "scarstechinvasion": [
        'Tribute 1 non-Link monster; Special Summon "Scarstech" monsters whose total Levels equal its Level',
    ],
    "scarstechcircuit": [
        'Destroy 1 "Scarstech" monster you control; add 1 "Scarstech" monster from your Deck to your hand',
        "Choose which stat to reduce",
        "Reduce the targeted monster's ATK",
        "Reduce the targeted monster's DEF",
    ],
    "scarstechdeployment": [
        "Negate face-up opponent cards up to the current Chain Link",
    ],
    "scarstechblaster": [
        "Destroy 1 Spell/Trap, then apply the duel restriction if successful",
    ],
    "gravinityorbit": [
        "Place this card face-up in your Spell & Trap Zone",
        'Add 1 "Gravinity" monster from your Deck to your hand',
        "Move this card to another Spell & Trap Zone",
    ],
    "nifalthescarstechwarmachine": [
        "Lose 3000 ATK; destroy cards in the selected zone and adjacent zones",
    ],
    "gravinityplasma": [
        "Place this card face-up in your Spell & Trap Zone",
        'Place 1 "Gravinity" monster from your Deck in your Spell & Trap Zone',
        "Move this card to another Spell & Trap Zone",
    ],
    "ratsachthescarstechcruiser": [
        'Lose 3000 ATK; add 1 "Scarstech" Trap from your Deck to your hand',
    ],
    "gravinitypulse": [
        "Place this card face-up in your Spell & Trap Zone",
        'Add 1 "Gravinity" Spell/Trap from your Deck to your hand',
        "Move this card to another Spell & Trap Zone",
    ],
    "scarstechcrawler": [
        "Discard 1 card; Special Summon this card from your hand",
        "Special Summon this card from your GY at Chain Link 5 or higher",
    ],
    "chaoshonest": [
        "Send this card from your hand to the GY; apply its LIGHT or DARK battle effect",
    ],
    "gravinitystar": [
        "Place this card face-up in your Spell & Trap Zone",
        'Set 1 "Gravinity" Spell/Trap from your Deck',
        "Move this card to another Spell & Trap Zone",
    ],
    "gravinitylapsix": [
        'Recover 1 Level 6 or lower "Gravinity" monster, then Special Summon or place it',
        "Draw 1 card, then optionally Special Summon this card",
        "Special Summon the selected monster",
        "Place the selected monster in your Spell & Trap Zone",
        "Special Summon this card",
    ],
    "gravinitygalaxix": [
        'Set 1 "Gravinity" Spell/Trap from your GY or banishment',
        "Draw 1 card, then optionally Special Summon this card",
        "Special Summon this card",
    ],
    "gravinitynebulix": [
        'Shuffle up to 3 "Gravinity" cards into the Deck, then draw 1 card',
        'Apply 1 additional "Gravinity" monster effect',
        "Special Summon the selected monster",
        "Place the selected monster in your Spell & Trap Zone",
    ],
    "gravinityspherix": [
        "Remove 2 counters; shuffle an opponent monster and 1 same-column card into the Deck",
        "Special Summon this card from the Spell & Trap Zone, then attach 2 materials from your GY",
    ],
    "gravinitytransfercall": [
        'Place 1 "Gravinity" monster from your Deck in your Spell & Trap Zone and protect it this turn',
    ],
    "gravinitygravityprotection": [
        "Choose which effect to apply",
        'Place up to 2 "Gravinity" monsters in your Spell & Trap Zone',
        "Immediately Synchro Summon using a monster from your Spell & Trap Zone",
        "Shuffle cards in the same columns into the Deck",
    ],
    "gravinityaxismatter": [
        "Reveal 1 Level 11 Synchro Monster; copy one of its non-activated effects",
    ],
    "gravinitysonicscream": [
        "Negate the activation",
        'Copy the activated effect of a "Gravinity" Synchro Monster',
        "Destroy the negated card",
        "Place the negated monster in its owner's Spell & Trap Zone",
    ],
    "unbindingthesoul": [
        "Shuffle up to 2 monsters from either GY into the Deck",
    ],
    "eclipsesummoning": [
        "Special Summon 1 Level 7 DARK Spellcaster from your Deck if your opponent controls a Link-3 monster",
    ],
    "flowercardianmoonflare": [
        "Shuffle 5 cards from your GY into the Deck, then draw 1 card",
        "Negate and destroy a monster effect activation",
    ],
    "stardustcomet": [
        'Tribute 1 "Stardust" monster from your Deck; Special Summon this card',
        "Immediately Synchro Summon after this card is Special Summoned",
        "Change the Summoned Synchro Monster's Level",
        "Increase its Level by 1",
        "Decrease its Level by 1",
    ],
    "interwiredimensquid": [
        "Special Summon this card when one of your cards is banished",
        "Reveal 1 Synchro Monster and immediately Synchro Summon",
        "Treat this card as a non-Tuner for that Synchro Summon",
    ],
    "oracleoftheherald": [
        "Add 1 Level 4 Fairy monster from your Deck to your hand",
        "Discard 1 card; Special Summon this card from your GY",
    ],
    "galacticarina": [
        "Special Summon this card at the start of the Battle Phase",
        'Shuffle 1 banished "Galactica" Spell/Trap into the Deck; banish this card and Special Summon another Level 2 monster',
    ],
    "galacticassiopeia": [
        "Special Summon this card at the start of the Battle Phase",
        'Shuffle 1 banished "Galactica" Spell/Trap into the Deck; banish this card and Special Summon another Level 2 monster',
    ],
    "galacticanesvenatici": [
        'Special Summon 1 "Galactican Machinator Token"',
        'Banish 1 "Galactica" card from your Deck after inflicting battle damage or destroying a monster by battle',
    ],
    "galataxianbattletactics": [
        'Optionally send 1 "Galactica" Spell/Trap from your Deck to the GY, then alter all opponent monsters\' ATK/DEF',
        'Banish up to 2 "Galactica" Spells/Traps from your Deck',
        'Send 1 "Galactica" Spell/Trap from your Deck to the GY',
        "Make all opponent monsters lose all ATK and DEF",
        "Double all opponent monsters' current ATK and DEF",
    ],
    "galataxianbattleformation": [
        'Add 1 "Galactica" monster from your Deck or GY to your hand',
        "Banish this card from your GY; immediately Link Summon",
        'Banish this card and 1 other "Galactica" Spell/Trap from your GY',
        'Special Summon 1 "Galactica" Link Monster during the next Battle Phase',
    ],
    "galataxianbattlepreparation": [
        'Set up to 3 banished "Galactica" Spells/Traps',
        'Banish this card and another Spell/Trap; choose a "Galactica" Spell/Trap from your Deck',
        "Add the selected card to your hand",
        "Send the selected card to the GY",
    ],
    "galacticanbattlestation": [
        "After a monster effect Special Summons, optionally destroy 1 card on the field",
        "Destroy 1 card on the field",
    ],
    "galacticanbattlegrounds": [
        'Activate 1 "Galactican Battle Station" from your hand, Deck, or GY',
        "Banish this card; make the battle damage you would take 0",
    ],
    "fusionintergalactica": [
        'Fusion Summon 1 "Galactica" monster by shuffling banished materials into the Deck',
        "Return this banished card to the hand",
        'Banish 1 "Galactica" monster you control as an optional cost',
    ],
    "attackongravity": [
        "Negate an attack or activation and destroy the attacking or activating card",
        "Special Summon 1 monster from your hand, then return it to the hand at the end of the Battle Phase",
    ],
    "galacticanjetdasher": [
        'Set 1 banished "Galactica" Spell/Trap',
        'After battle, return or banish this card and Special Summon another Level 2 "Galactica" monster',
        "Shuffle this card into the Extra Deck",
        "Banish this card",
    ],
    "galacticanjetdrifter": [
        'Set 1 banished "Galactica" Spell/Trap and allow it to be activated this turn',
        'After battle, return or banish this card and Special Summon 1 Level 2 "Galactica" monster',
        "Shuffle this card into the Extra Deck",
        "Banish this card",
    ],
    "carinaforgottenofeldora": [
        'Tribute this card; Special Summon 1 "Galacticarina" from your Deck',
    ],
    "cassiopeiaforgottenofeldora": [
        'Tribute this card; Special Summon 1 "Galacticassiopeia" from your Deck',
    ],
    "aeloriaindepraevity": [
        'Activate "Eldora" from your Deck, then Special Summon this card as a Trap Monster copying the targeted monster',
        'Tribute this card; activate 1 "Galactican Battle Station" from your hand, Deck, or GY',
    ],
    "galacticanmachinenog2x38": [
        'Add 1 "Fusion Intergalactica" from your Deck or GY to your hand',
        'After battle, return or banish this card, then banish 1 "Galactica" card from your Deck',
        "Shuffle this card into the Extra Deck",
        "Banish this card",
    ],
    "intergalacticanmachinenor2d30": [
        'Add 1 "Fusion Intergalactica" from your Deck or GY to your hand',
        'After battle, return or banish this card, then Special Summon 1 Link-2 "Galactica" monster',
        "Shuffle this card into the Extra Deck",
        "Banish this card",
    ],
    "intergalacticanesmajoris": [
        "Banish 1 card your opponent controls after this card inflicts battle damage or destroys a monster by battle",
    ],
    "toprotogenisintergalataxiakos": [
        "Make this card unaffected by your opponent's effects until the next Battle Phase",
        "Banish 1 card on the field when this face-up card is banished",
        "Special Summon this banished card during your next Standby Phase",
    ],
    "prayforyourlife": [
        'Add "Bob" and "Umi", or add 1 card that mentions "Bob", from your Deck to your hand',
        'Add 1 "Bob" and 1 "Umi" from your Deck to your hand',
        'Add 1 card that mentions "Bob" from your Deck to your hand',
    ],
    # Legacy message backlog audited against every current aux.Stringid use.
    "windborneswiftsurfer": [
        'Reveal up to 2 "Windborne" Spells',
        "Shuffle additional cards from your hand",
        "Shuffle cards into the Deck; Special Summon this card from your hand",
        "Immediately Synchro Summon 1 WIND Synchro Monster",
    ],
    "windbornecloudwing": [
        'Reveal up to 2 "Windborne" Spells',
        "Shuffle additional cards from your hand",
        "Shuffle cards into the Deck; Special Summon this card from your hand",
        "Immediately Synchro Summon 1 WIND Synchro Monster",
    ],
    "aworldofcryingchaos": [
        'Add 1 "Crying Chaos" monster from your Deck',
        "Special Summon the targeted Zombie monster",
    ],
    "windbornecartographer": [
        "Special Summon this card",
        'Add or Set 1 "Windborne" Spell from your Deck',
        'Reveal up to 2 "Windborne" Spells',
    ],
    "jannawindbornegoddessofthetemple": [
        "Special Summon this card",
        'Send 1 "Windborne" card, then optionally recycle another "Windborne" card',
        'Reveal up to 2 "Windborne" Spells',
        'Shuffle or Set another "Windborne" card from your GY',
    ],
    "jannawindbornegoddessofclementwinds": [
        "Return up to 2 opponent cards to the hand, then shuffle cards from your hand",
        'Target 1 "Windborne" Spell in your GY to add during your next Standby Phase',
    ],
    "maryamwindbornecaretakerofthetemple": [
        "Special Summon this card",
        'Add 1 "Windborne" card from your GY',
        'Reveal up to 2 "Windborne" Spells',
    ],
    "sunkentempleofthewindborne": [
        'Add 1 "Windborne" card from your Deck',
        "Draw 1 card",
    ],
    "windbornehowlinggale": [
        'Special Summon 1 "Windborne" monster from your hand',
        'Do not Special Summon non-"Windborne" monsters with that Level',
    ],
    "windborneeyeofthestorm": [
        'Synchro Summon a different "Windborne" monster',
    ],
    "windbornegalesongflock": [
        "Treat the Token as a Tuner",
        "Increase the Token's ATK/DEF",
    ],
    "windbornedivinewhirlwind": [
        'Special Summon a non-Synchro "Windborne" monster',
    ],
    "shiningbrigadeheartbeatdivision": [
        'Special Summon 1 "Shining Brigade" monster from your hand',
        'Do not Special Summon, except "Shining Brigade" monsters',
        "Detach 1 material; banish the opponent's Effect Monster",
    ],
    "shiningbrigadejoyousdivision": [
        "Special Summon this card",
        "Roll a die and banish cards",
    ],
    "shiningbrigademelodydivision": [
        'Normal Summon/Set 1 additional "Shining Brigade" monster',
        'Attach 1 "Shining Brigade" monster from your Deck or GY',
    ],
    "shiningbrigaderevengedivision": [
        "Special Summon this card",
        'Attach 1 "Shining Brigade" card from your Deck',
        "Double ATK/DEF",
    ],
    "shiningbrigadearmada": [
        "Draw 1 card",
        'Special Summon "Shining Brigade" monsters from your GY or banishment',
    ],
    "shiningbrigadeorigins": [
        "",
        "Attach material",
        "Destroy and banish",
        "Place this card in the Pendulum Zone",
    ],
    "shiningbrigadecompanionteam": [
        "Special Summon on attack declaration",
    ],
    "shiningbrigadeabsolutesupremacy": [
        "Negate and banish",
    ],
    "letsgoshiningbrigade": [
        'Special Summon 1 "Shining Brigade" monster',
        'Add 1 "Shining Brigade" Spell/Trap from your Deck',
        "Do not Special Summon, except LIGHT monsters",
    ],
    "shiningbrigadestandtogether": [
        "Detach and attach Xyz Material",
        "Draw 1 card",
    ],
    "weretheshiningbrigade": [
        'Add 1 "Shining Brigade" monster from your Deck',
        "Discard, then Xyz Summon",
        "Optionally attach materials from the GY or banishment",
    ],
    "pixiebot": [
        "Special Summon this card from your hand",
        "Banish 1 Link Monster from your GY; Special Summon Normal Monsters from your GY",
    ],
    "shiningbrigadelaststand": [
        "Negate the effect",
        "Shuffle cards into the Deck during the End Phase",
    ],
    "chronosaurbrachio": [
        "Special Summon this card from your hand",
        'Add 1 "Chrono-Saur" Spell/Trap',
        'Special Summon another "Chrono-Saur" monster when destroyed',
    ],
    "chronosaurdactylus": [
        "Special Summon this card from your hand",
        "Destroy cards",
        'Special Summon another "Chrono-Saur" monster when destroyed',
    ],
    "chronosaurtricera": [
        "Special Summon this card from your hand or GY",
        "Negate an effect that targets a card",
        "Negate an attack",
    ],
    "chronosaurstegian": [
        "Discard, then draw",
        "Special Summon this card from your hand",
        'Special Summon another "Chrono-Saur" monster when destroyed',
        "Destroy 1 card in your hand or field",
    ],
    "chronosaurrex": [
        "Destroy a card, then Special Summon",
        "Special Summon this card when an attack is declared",
    ],
    "chronosaurlaplaceplesio": [
        'Add 1 "Chrono-Saur" card from your Deck',
        "Gain ATK/DEF when a card is destroyed",
        "Destroy 1 card you control after damage calculation",
        "Apply the Special Summon restriction",
    ],
    "chronosaurforce": [
        "Destroy a card after negating the activation",
        "Draw when this card is destroyed",
    ],
    "chronosaurcounter": [
        "Destroy a card after negating the effect",
        "Draw when this card is destroyed",
    ],
    "aquawhirlpool": [
        "Your opponent cannot Special Summon non-WATER monsters from the hand",
    ],
    "aquilazephorionspredictor": [
        "Special Summon this card from your hand",
        'Set "Eldora" and/or "Verse IX" "Chapter II" Spell/Trap',
        'Add a monster that lists "Eldora" from your GY, or add "Eldora" from your Deck',
        "Add from your GY",
        "Add from your Deck",
    ],
    "aurigaoftheeldoranempire": [
        "Special Summon this card from your hand",
        "Draw, then place a card on the bottom of the Deck",
        'Add 1 "Eldora" Spell/Trap from your GY, or add "Eldora" from your Deck',
        "Add from your GY",
        "Add from your Deck",
    ],
    "eridanisquireofzephorionprime": [
        "Special Summon this card from your hand",
        "Protect a declared card name when this card is destroyed",
    ],
    "thespiresofzephorionprime": [
        'Activate "Eldora, the Intergalactic Empire"',
        'Add a monster that lists "Eldora"',
    ],
    "chapteriiverseiv": [
        "Rewrite the activated effect",
    ],
    "aquadroplet": [
        "Special Summon this card from the GY",
        "Draw when this card is banished",
    ],
    "aquamarinemoonaurelia": [
        "Special Summon this card from your hand",
        'Add 1 "Aquamarine" Spell/Trap',
        "Fusion Summon by banishing materials from your field and/or GY",
    ],
    "aquamarineplatemontipora": [
        'Add 1 "Aquamarine" monster when Summoned',
        "Fusion Summon using materials from your hand or field",
        "Apply the Special Summon restriction",
    ],
    "aquamarinepisastergiga": [
        "Special Summon this card from your hand",
        "Tribute this card to Special Summon from the Deck",
        "Add a banished card to your hand",
    ],
    "aquamarineasthenosoma": [
        "Special Summon this card from the GY",
        "Discard this card to send a card to the GY",
        "Return a banished card to the GY",
    ],
    "aquamarinecalling": [
        "Apply the Special Summon restriction",
    ],
    "treasureofthecosmicocean": [
        "Apply the Special Summon restriction",
    ],
    "aquafusion": [
        "",
        "Fusion Summon by shuffling field, GY, and/or banished materials into the Deck",
        "Apply the Special Summon restriction",
    ],
    "aquamarinebubblesurge": [
        "Destroy Spells/Traps or return monsters to the hand",
        "Destroy Spells/Traps",
        "Return monsters to the hand",
    ],
    "aquamarineplanktonites": [
        'Special Summon 1 "Aquamarine" monster from your GY or banishment',
        "Fusion Summon during the Main Phase",
    ],
    "aquamarinenautilus": [
        "Send a card to the GY when Summoned",
        "Protect a card from targeting",
        "Special Summon from the GY",
    ],
    "aquamarineactinia": [
        "Special Summon this card from the GY",
        "Negate with this Quick Effect",
    ],
    "aquamarinephysalia": [
        "Banish a card, then destroy a card",
    ],
    "aquamarineglaucus": [
        "Banish a card from the GY when Summoned",
        "Reduce ATK with this Quick Effect",
    ],
    "aquamarinereefhapalochlaena": [
        "Inflict damage with this Quick Effect",
    ],
    "hidingc": [
        "Special Summon this card",
        "Add 1 EARTH Insect monster with 1500 or less ATK",
    ],
    "faradthepurpleohmen": [
        "Move this card, place Current Counters, then Special Summon from the GY",
    ],
    "voltthegreenohmen": [
        "Move this card, place Current Counters, then Special Summon from the hand",
    ],
    "amperetheyellowohmen": [
        "Move this card and place Current Counters",
        'Add "Ohmen" monsters whose total Levels equal the Current Counters',
        "Apply the Special Summon restriction",
    ],
    "siemenstheblueohmen": [
        'Move this card, place Current Counters, then add 1 "Ohmen" Spell/Trap',
    ],
    "coulombthewhiteohmen": [
        "Move this card and place Current Counters",
        "Special Summon from the Extra Deck",
    ],
    "carcelthedarkohmen": [
        "Special Summon this card",
        "Apply the Special Summon restriction",
        'Place Current Counters on 1 "Ohmenchanic" monster when this card is used as Link Material',
    ],
    "ohmensurge": [
        "Take control of an opponent's monster when a Spell is activated",
    ],
    "siemenstheohmenchanicconductor": [
        "Special Summon from the GY (1+ Current Counters)",
        "Move a monster (2+ Current Counters)",
        "Take control of a monster (3+ Current Counters)",
    ],
    "faradtheohmenchaniccapacitor": [
        "Banish a card (1+ Current Counters)",
        "Recycle a card from the GY or banishment (2+ Current Counters)",
        "Banish up to 3 cards from your opponent's GY (3+ Current Counters)",
    ],
    "volttheohmenchanicchocker": [
        "Inflict damage (1+ Current Counters)",
        "Destroy a monster (3+ Current Counters)",
    ],
    "coulombtheohmenchaniccharger": [
        "Move a monster (1+ Current Counters)",
        'Add 1 "Ohmen" Spell/Trap (2+ Current Counters)',
        "Link Summon (3+ Current Counters)",
    ],
    "amperetheohmenchanicintensity": [
        "Add a card, then discard (1+ Current Counters)",
        "Place 1 Current Counter on each co-linked monster (2+ Current Counters)",
    ],
    "carceltheohmenchaniclight": [
        "Special Summon from the GY",
        "Destroy your opponent's monsters",
    ],
    "ohmenpowerload": [
        "Negate an opponent's Effect Monster",
        'Special Summon an "Ohmen" monster from your Deck',
        "Remove 2 Current Counters and destroy 1 card",
        "Apply the Special Summon restriction",
    ],
    "ohmenbeacon": [
        "Special Summon a Thunder monster",
        "Special Summon from your hand",
        'Special Summon an "Ohmen" monster from your GY',
        "Move a monster and place a Current Counter",
    ],
    "altergeistpipesiren": [
        "Special Summon this card",
        'Add 1 "Altergeist" Trap',
    ],
    # August 2026 VEIL-125--138: carrier-safe effect descriptions and choices.
    "aerocatlightningshot": [
        "Negate the opponent's activation",
        'Detach 1 material from an "Aerocat" Xyz Monster and shuffle the negated card into the Deck?',
    ],
    "aerocatrecon": [
        'Add 1 "Aerocat" monster from your Deck or GY to your hand',
        'Banish this card; shuffle up to 3 other "Aerocat" cards into the Deck',
        "Draw 1 card?",
    ],
    "dinomorphiaankylos": [
        "Pay half your LP; Special Summon this card",
        'Set 1 "Dinomorphia" Trap from your GY or banishment',
        'Banish 1 Trap; Special Summon 1 Level 4 "Dinomorphia" monster',
    ],
    "dinomorphiatriceron": [
        'Pay half your LP; destroy 1 other "Dinomorphia" monster and 1 opponent card',
        'Special Summon 1 Level 6 or lower "Dinomorphia" monster from your GY',
        'Shuffle up to 3 "Dinomorphia" Traps into the Deck?',
    ],
    "dinomorphiaprovocation": [
        'Pay half your LP; Set 1 "Dinomorphia" Trap from your Deck',
        'Banish this card and pay half your LP; send 1 "Dinomorphia" card from Deck to GY',
        'Fusion Summon 1 "Dinomorphia" monster?',
    ],
    "dinomorphiahideout": [
        'Send 1 "Dinomorphia" Normal Trap from Deck to GY and copy its activated effect',
    ],
    "krawlerastrocyte": [
        'Special Summon 1 Level 2 "Krawler" from your Deck face-down',
        'Discard 1 "Krawler" or "World Legacy" card; Special Summon this card face-down',
        'Special Summon 2 differently named "Krawler" monsters from your Deck face-down',
        "Change 1 face-down monster you control to face-up Defense Position?",
    ],
    "krawlerlamina": [
        "Return 1 card from each field to the hand",
        'Discard this card; Special Summon 1 "Krawler" monster',
        'Banish this card; place or Set 1 "World Legacy" Continuous Spell/Trap',
        "Place the selected card face-up",
        "Set the selected card",
    ],
    "krawleroftheworldlegacy": [
        "Tribute 1 face-down card on the field; Special Summon this card",
        'Special Summon 1 "Krawler" monster from your hand or GY face-down',
        "Change 1 monster on the field to face-up or face-down Defense Position",
    ],
    "krawlerplexus": [
        'Special Summon 1 "Krawler" monster from your GY or banishment face-down',
        'Shuffle this card and 2 other "Krawler" monsters into the Deck; all "Krawlers" gain 300 ATK/DEF',
        "Discard 1 card when activating this effect?",
        "Change 1 face-down monster you control to face-up Defense Position?",
    ],
    "worldlegacysurfacing": [
        'Reveal 1 Level 2 or lower "Krawler" and apply its FLIP effect',
        'Banish this card; add a "Krawler" monster and/or "World Legacy" Spell/Trap',
        "Add 1 card from the other category too?",
    ],
    "worldlegacycalamities": [
        'Add or send 1 "World Legacy" Spell/Trap from your Deck',
        "Change 1 face-down monster you control to face-up Defense Position",
    ],
    "machinaxkrawler": [
        "Change the opponent's Spell/Trap effect so you send 1 monster you control to the GY",
        'Special Summon 2 differently named "Krawler" Link Monsters from your Extra Deck',
    ],
    "aerocatblastfist": [
        "Detach Xyz Materials; destroy that many opponent monsters",
        "Shuffle cards from your opponent's GY into the Deck?",
    ],
}

# The July 2026 custom batch uses these aux.Stringid slots. Explicit legacy
# overrides above remain authoritative; for this batch, concise messages are
# derived from the source-of-truth card text so every registered slot is
# populated even while individual wording remains synchronized to cards.json.
BATCH_CARD_STRING_COUNTS = {
	256462992: 2, 228169392: 2, 226950506: 2, 254215159: 5, 225358630: 2,
	223366685: 2, 259072745: 2, 233957828: 2, 259471193: 2, 212822164: 1,
	235352857: 4, 240575550: 2, 255283389: 2, 244816828: 3, 211699737: 2,
	259308265: 1, 239028111: 2, 230749983: 2, 250262550: 2, 231331942: 2,
	224800873: 2, 255977900: 1, 215621622: 1, 221672256: 2, 258576611: 4,
	252496004: 3, 234592047: 3, 217632789: 2, 254375894: 3, 237269434: 2,
	215730767: 3, 250792632: 2, 210628767: 2, 222654570: 4, 210366076: 2,
	217645912: 2, 219783132: 2, 252249599: 3, 234599395: 3, 227531376: 2,
	212052682: 4, 257677549: 3, 241540236: 3, 235687149: 2, 228472690: 3,
	239335848: 2, 259851064: 3, 259815138: 2, 259524916: 2, 259552732: 1,
	259479818: 3, 259144144: 2, 232104829: 3, 240768497: 3, 248884592: 2,
	233502817: 2, 245837578: 2, 210175845: 2, 253934904: 3, 239179363: 3,
	244009988: 1, 248891593: 4, 224235021: 1, 243488958: 1, 249680945: 3,
	254894701: 1, 235538173: 3, 242838495: 1, 256172827: 3, 213611313: 2,
	248638801: 1, 215768254: 3, 212345347: 5, 249454272: 3, 212429024: 4,
	231088629: 2, 223505382: 1, 247919552: 4, 256831125: 1, 238184015: 4,
	246900181: 1, 251331463: 1, 248940511: 2, 231523659: 5, 253128790: 3,
	247298564: 2, 234179728: 2, 227335484: 2, 229021849: 2, 226902471: 5,
	239127930: 4, 210696007: 4, 258934904: 2, 250829750: 2, 245395343: 3,
	259307285: 2, 256005703: 4, 212837324: 4, 259482393: 1, 250917339: 1,
	259230000: 2, 253520299: 4, 236473882: 4, 219002796: 1, 221827483: 3,
	259924331: 3,
}


def derive_batch_card_strings(card: dict[str, Any], count: int) -> list[str]:
    text = str(card.get("text") or "").replace("â—", "\n").replace("●", "\n")
    parts = [
        re.sub(r"\s+", " ", part).strip(" -\t\r\n")
        for part in re.split(r"\n+|(?<=[.;!?])\s+", text)
    ]
    parts = [part for part in parts if part and not re.fullmatch(r"\d.*(?:monster|monsters)", part, re.IGNORECASE)]
    name = canonical_display_name(card.get("name"))
    while len(parts) < count:
        parts.append(f'Resolve "{name}" effect {len(parts) + 1}')
    return [part[:240] for part in parts[:count]]


def normalize_name(value: str | None) -> str:
    text = unicodedata.normalize("NFKD", value or "")
    text = text.lower()
    text = (
        text.replace("’", "'")
        .replace("“", '"')
        .replace("”", '"')
        .replace("—", "-")
        .replace("–", "-")
    )
    return re.sub(r"[^a-z0-9]+", "", text)


def canonical_display_name(value: str | None) -> str:
    return str(value or "").strip()


def parse_card_number(card_id: str) -> int | None:
    match = re.fullmatch(r"CARD-(\d+)", card_id)
    if not match:
        return None
    return int(match.group(1))


def decode_setcodes(blob: bytes | None) -> list[int]:
    if not blob:
        return []
    if len(blob) % 2 != 0:
        return []
    codes: list[int] = []
    for i in range(0, len(blob), 2):
        codes.append(int.from_bytes(blob[i : i + 2], "little"))
    return [code for code in codes if code]


def load_database_setcodes(db_path: Path | None) -> set[int]:
    """Return every setcode already claimed by an Omega database."""
    if db_path is None or not db_path.exists():
        return set()
    conn = sqlite3.connect(f"{db_path.resolve().as_uri()}?mode=ro", uri=True)
    try:
        claimed: set[int] = set()
        for (blob,) in conn.execute("select setcode from datas where setcode is not null"):
            claimed.update(decode_setcodes(blob))
        return claimed
    finally:
        conn.close()


def encode_setcodes(codes: list[int]) -> bytes:
    unique: list[int] = []
    seen: set[int] = set()
    for code in codes:
        if code and code not in seen:
            seen.add(code)
            unique.append(code)
    return b"".join(code.to_bytes(2, "little", signed=False) for code in unique)


def infer_spell_trap_icon(card: dict[str, Any]) -> str | None:
    icon = card.get("icon")
    if icon:
        return str(icon)
    card_types = card.get("cardTypes") or []
    if card_types:
        return str(card_types[0])
    return None


def build_type(card: dict[str, Any]) -> int:
    category = str(card.get("category") or "")
    if category == "Monster":
        value = TYPE_BITS["Monster"]
        card_types = {str(x) for x in (card.get("cardTypes") or [])}
        if "Normal" in card_types and "Effect" not in card_types:
            value |= TYPE_BITS["Normal"]
        for bit_name in (
            "Effect",
            "Fusion",
            "Ritual",
            "Spirit",
            "Union",
            "Gemini",
            "Tuner",
            "Synchro",
            "Token",
            "Flip",
            "Toon",
            "Xyz",
            "Pendulum",
            "Special Summon",
            "Link",
        ):
            if bit_name in card_types:
                value |= TYPE_BITS[bit_name]
        return value
    if category == "Spell":
        value = TYPE_BITS["Spell"]
        icon = infer_spell_trap_icon(card)
        if icon and icon != "Normal" and icon in TYPE_BITS:
            value |= TYPE_BITS[icon]
        return value
    if category == "Trap":
        value = TYPE_BITS["Trap"]
        icon = infer_spell_trap_icon(card)
        if icon and icon != "Normal" and icon in TYPE_BITS:
            value |= TYPE_BITS[icon]
        return value
    raise ValueError(f"Unsupported category for {card.get('id')}: {category}")


def build_attribute(card: dict[str, Any]) -> int:
    category = str(card.get("category") or "")
    if category != "Monster":
        return 0
    attr = str(card.get("attribute") or "").strip().upper()
    return ATTRIBUTE_BITS.get(attr, 0)


def build_race(card: dict[str, Any]) -> int:
    category = str(card.get("category") or "")
    if category != "Monster":
        return 0
    monster_types = card.get("monsterType") or []
    if not monster_types:
        return 0
    race_name = str(monster_types[0]).strip()
    if race_name not in RACE_BITS:
        raise ValueError(f"Unsupported monster type for {card.get('id')}: {race_name}")
    return RACE_BITS[race_name]


def build_level(card: dict[str, Any]) -> int:
    category = str(card.get("category") or "")
    if category != "Monster":
        return 0
    card_types = {str(x) for x in (card.get("cardTypes") or [])}
    base = 0
    if "Link" in card_types:
        base = int(card.get("linkRating") or 0)
    elif "Xyz" in card_types:
        base = int(card.get("rank") or 0)
    else:
        base = int(card.get("level") or 0)
    if "Pendulum" in card_types:
        scale = int(card.get("scale") or 0)
        base |= scale << 16
        base |= scale << 24
    return base


def build_def(card: dict[str, Any]) -> int:
    category = str(card.get("category") or "")
    if category != "Monster":
        return 0
    card_types = {str(x) for x in (card.get("cardTypes") or [])}
    if "Link" not in card_types:
        defense = card.get("def")
        return -2 if defense is None else int(defense)
    arrows = 0
    for arrow in card.get("linkArrows") or []:
        if str(arrow) not in LINK_ARROW_BITS:
            raise ValueError(f"Unknown Link Arrow {arrow!r} for {card.get('name')!r}")
        arrows |= LINK_ARROW_BITS[str(arrow)]
    return arrows


def infer_primary_ot(_existing_ot: int | None) -> int:
    # Keep CCG cards visible under the CCG deck/card-pool workflow in Omega.
    return 0


def extract_treated_as_names(text: str | None) -> list[str]:
    if not text:
        return []
    seen: set[str] = set()
    names: list[str] = []
    for match in TREATED_AS_RE.finditer(text):
        name = canonical_display_name(match.group(1))
        key = normalize_name(name)
        if key and key not in seen:
            seen.add(key)
            names.append(name)
    return names


def extract_name_based_archetype_names(name: str | None) -> list[str]:
    card_name = canonical_display_name(name)
    return [
        key
        for key, pattern in NAME_BASED_ARCHETYPE_PATTERNS
        if re.search(pattern, card_name, re.IGNORECASE)
    ]


def allocate_setcode(name: str, used_codes: set[int]) -> int:
    base = (zlib.crc32(name.encode("utf-8")) % 0xFFFE) + 1
    code = base
    while code in used_codes:
        code += 1
        if code > 0xFFFF:
            code = 1
        if code == base:
            raise RuntimeError("No free setcodes remain")
    used_codes.add(code)
    return code


def allocate_passcode(source_id: str, used_ids: set[int]) -> int:
    base = 259000000 + (zlib.crc32(source_id.encode("utf-8")) % 1000000)
    value = base
    while value in used_ids:
        value += 1
        if value > 259999999:
            value = 259000000
        if value == base:
            raise RuntimeError("No free passcodes remain in the custom range")
    used_ids.add(value)
    return value


def load_cards(cards_path: Path) -> list[dict[str, Any]]:
    return json.loads(cards_path.read_text(encoding="utf-8"))


def load_existing_rows(conn: sqlite3.Connection) -> list[sqlite3.Row]:
    conn.row_factory = sqlite3.Row
    return conn.execute(
        """
        select
            d.id,
            d.ot,
            d.alias,
            d.setcode,
            d.type,
            d.atk,
            d.def,
            d.level,
            d.race,
            d.attribute,
            d.category,
            d.genre,
            d.script,
            d.support,
            t.name,
            t.desc,
            t.str1,
            t.str2,
            t.str3,
            t.str4,
            t.str5,
            t.str6,
            t.str7,
            t.str8,
            t.str9,
            t.str10,
            t.str11,
            t.str12,
            t.str13,
            t.str14,
            t.str15,
            t.str16
        from datas d
        join texts t using(id)
        """
    ).fetchall()


def prune_release_excluded_rows(conn: sqlite3.Connection) -> int:
    ids = tuple(RELEASE_EXCLUDED_LEGACY_IDS)
    placeholders = ", ".join("?" for _ in ids)
    existing_count = conn.execute(
        f"select count(*) from datas where id in ({placeholders})",
        ids,
    ).fetchone()[0]
    conn.execute(f"delete from texts where id in ({placeholders})", ids)
    conn.execute(f"delete from datas where id in ({placeholders})", ids)
    return int(existing_count)


def prune_helper_rows(conn: sqlite3.Connection) -> int:
    ids = tuple(
        int(row[0])
        for row in conn.execute(
            """
            select id
            from texts
            where name like 'CCG %Helper%'
               or name like 'CCG Strings Placeholder %'
            """
        )
    )
    if not ids:
        return 0

    placeholders = ", ".join("?" for _ in ids)
    conn.execute(f"delete from texts where id in ({placeholders})", ids)
    conn.execute(f"delete from datas where id in ({placeholders})", ids)
    return len(ids)


def prune_non_release_rows(
    conn: sqlite3.Connection,
    cards: list[dict[str, Any]],
    message_carrier_map: dict[int, int],
) -> int:
    """Remove rows that are not active cards or required CCG support records.

    Full syncs historically upserted the current card list but retained arbitrary
    rows already present in the seed database.  A distributable CCG database must
    instead have a closed membership: active cards, supported alternate passcodes,
    the explicit CCG Tokens, and the hidden prompt carriers required by Omega's
    signed string-ID transport.
    """
    allowed_ids = {
        int(card["passcode"])
        for card in cards
        if card.get("passcode") is not None
    }
    allowed_ids.update(int(token["id"]) for token in EXTRA_TOKEN_CARDS)
    allowed_ids.update(COMPATIBILITY_CARD_ALIASES)
    allowed_ids.update(message_carrier_map.values())

    stale_ids = [
        int(row[0])
        for row in conn.execute("select id from datas")
        if int(row[0]) not in allowed_ids
    ]
    if not stale_ids:
        return 0

    conn.executemany("delete from texts where id=?", ((card_id,) for card_id in stale_ids))
    conn.executemany("delete from datas where id=?", ((card_id,) for card_id in stale_ids))
    return len(stale_ids)


def build_existing_setcode_map(cards: list[dict[str, Any]], rows: list[sqlite3.Row]) -> tuple[dict[str, int], set[int]]:
    source_by_norm = {normalize_name(canonical_display_name(card.get("name"))): card for card in cards}
    candidates: dict[str, Counter[int]] = defaultdict(Counter)
    used_codes: set[int] = set()
    for row in rows:
        codes = decode_setcodes(row["setcode"])
        used_codes.update(codes)
        card = source_by_norm.get(normalize_name(row["name"]))
        if not card or not codes:
            continue
        tags: list[str] = []
        if card.get("archetype") and normalize_name(card["archetype"]) not in {"existing", "new"}:
            tags.append(canonical_display_name(card["archetype"]))
        tags.extend(extract_treated_as_names(card.get("text")))
        if not tags:
            continue
        first_tag_key = normalize_name(tags[0])
        candidates[first_tag_key][codes[0]] += 1
        if len(tags) == len(codes):
            for tag, code in zip(tags, codes, strict=False):
                candidates[normalize_name(tag)][code] += 1
    setcode_map: dict[str, int] = dict(OMEGA_SET_CODES)
    for key, counter in candidates.items():
        code, _count = counter.most_common(1)[0]
        setcode_map.setdefault(key, code)
    used_codes.update(OMEGA_SET_CODES.values())
    return setcode_map, used_codes


def omega_description(card: dict[str, Any]) -> str:
    text = str(card.get("text") or "").replace("\\n", "\n")
    if "Pendulum" not in (card.get("cardTypes") or []):
        return text
    # CardLocalization reads exact DBTextHeader enum names on separate lines:
    # P switches to PendulumDescription; E switches to the monster effect.
    if text.startswith("P\n") and "\nE\n" in text:
        return text
    parts = re.fullmatch(r"\s*Pendulum Effect:\s*(.*?)\s*Monster Effect:\s*(.+?)\s*", text, re.S)
    if not parts or not parts[1].strip():
        raise ValueError(f"Missing separate Pendulum/monster text: {card.get('name')}")
    return f"P\n{parts[1].strip()}\nE\n{parts[2].strip()}"


def build_text_row(card_id: int, card: dict[str, Any]) -> dict[str, Any]:
    row = {
        "id": card_id,
        "name": canonical_display_name(card.get("name")),
        # Omega stores real line feeds in card descriptions. Older imports
        # accidentally persisted the two visible characters ``\n``.
        "desc": omega_description(card),
    }
    for idx in range(1, 17):
        row[f"str{idx}"] = None
    values = CARD_STRING_OVERRIDES.get(normalize_name(row["name"]), [])
    if not values and card_id in BATCH_CARD_STRING_COUNTS:
        values = derive_batch_card_strings(card, BATCH_CARD_STRING_COUNTS[card_id])
    for idx, value in enumerate(values, start=1):
        row[f"str{idx}"] = value
    return row


def message_carrier_id(card_id: int) -> int:
    return MESSAGE_CARRIER_BASE + (card_id % MESSAGE_CARRIER_MODULUS)


def build_message_carrier_map(cards: list[dict[str, Any]]) -> dict[int, int]:
    mapping: dict[int, int] = {}
    owners: dict[int, int] = {}
    source_ids = {
        int(card["passcode"])
        for card in cards
        if card.get("passcode") is not None
    }
    for card_id in sorted(source_ids):
        carrier_id = message_carrier_id(card_id)
        if carrier_id > MAX_SIGNED_STRING_CARD_ID:
            raise RuntimeError(
                f"Message carrier {carrier_id} for {card_id} exceeds the signed-safe limit"
            )
        if carrier_id in source_ids:
            raise RuntimeError(
                f"Message carrier {carrier_id} for {card_id} collides with a real CCG card"
            )
        previous_owner = owners.get(carrier_id)
        if previous_owner is not None:
            raise RuntimeError(
                f"Message carrier collision: {previous_owner} and {card_id} both map to {carrier_id}"
            )
        owners[carrier_id] = card_id
        mapping[card_id] = carrier_id
    return mapping


def upsert_message_carriers(
    conn: sqlite3.Connection,
    cards: list[dict[str, Any]],
) -> dict[int, int]:
    mapping = build_message_carrier_map(cards)
    cards_by_id = {int(card["passcode"]): card for card in cards}
    expected_rows = {
        carrier_id: (
            canonical_display_name(cards_by_id[card_id].get("name")),
            f"CCG prompt carrier for {card_id}.",
        )
        for card_id, carrier_id in mapping.items()
    }
    for carrier_id, (expected_name, expected_desc) in expected_rows.items():
        existing = conn.execute(
            """
            select d.id, d.type, t.name, t.desc
            from datas d
            left join texts t using(id)
            where d.id=?
            """,
            (carrier_id,),
        ).fetchone()
        if existing is not None and (
            existing["name"] != expected_name
            or existing["desc"] != expected_desc
            or int(existing["type"]) != MESSAGE_CARRIER_TYPE
        ):
            raise RuntimeError(
                f"Message carrier {carrier_id} is already occupied by "
                f"{existing['name'] or '<unnamed card>'!r}"
            )
    for card in cards:
        passcode = card.get("passcode")
        if passcode is None:
            continue
        card_id = int(passcode)
        carrier_id = mapping[card_id]
        source_text = build_text_row(card_id, card)
        carrier_text = {
            **source_text,
            "id": carrier_id,
            "name": source_text["name"],
            "desc": f"CCG prompt carrier for {card_id}.",
        }
        conn.execute(
            """
            insert into datas (
                id, ot, alias, setcode, type, atk, def, level, race, attribute,
                category, genre, script, support
            ) values (
                :id, :ot, 0, x'', :type, 0, 0, 0, 0, 0,
                0, 0, x'', x'00'
            )
            on conflict(id) do update set
                ot=excluded.ot,
                alias=excluded.alias,
                setcode=excluded.setcode,
                type=excluded.type,
                atk=excluded.atk,
                def=excluded.def,
                level=excluded.level,
                race=excluded.race,
                attribute=excluded.attribute,
                category=excluded.category,
                genre=excluded.genre,
                script=excluded.script,
                support=excluded.support
            """,
            {
                "id": carrier_id,
                "ot": MESSAGE_CARRIER_OT,
                "type": MESSAGE_CARRIER_TYPE,
            },
        )
        conn.execute(
            """
            insert into texts (
                id, name, desc,
                str1, str2, str3, str4, str5, str6, str7, str8,
                str9, str10, str11, str12, str13, str14, str15, str16
            ) values (
                :id, :name, :desc,
                :str1, :str2, :str3, :str4, :str5, :str6, :str7, :str8,
                :str9, :str10, :str11, :str12, :str13, :str14, :str15, :str16
            )
            on conflict(id) do update set
                name=excluded.name,
                desc=excluded.desc,
                str1=excluded.str1,
                str2=excluded.str2,
                str3=excluded.str3,
                str4=excluded.str4,
                str5=excluded.str5,
                str6=excluded.str6,
                str7=excluded.str7,
                str8=excluded.str8,
                str9=excluded.str9,
                str10=excluded.str10,
                str11=excluded.str11,
                str12=excluded.str12,
                str13=excluded.str13,
                str14=excluded.str14,
                str15=excluded.str15,
                str16=excluded.str16
            """,
            carrier_text,
        )
    return mapping


def _resolve_genre(card: dict[str, Any], existing_row: sqlite3.Row | None) -> int:
    # cards.json is the source of truth when the field is present (even if 0).
    # When absent (e.g. a card added by import_upcoming_set.py before backfill),
    # carry over whatever Omega has so we don't clobber tags set in-app.
    if "genre" in card and card.get("genre") is not None:
        return int(card["genre"])
    if existing_row is not None and existing_row["genre"] is not None:
        return int(existing_row["genre"])
    return 0


def build_data_row(
    card_id: int,
    card: dict[str, Any],
    setcode_map: dict[str, int],
    used_setcodes: set[int],
    existing_row: sqlite3.Row | None,
) -> dict[str, Any]:
    tags: list[str] = []
    archetype = canonical_display_name(card.get("archetype"))
    if archetype and normalize_name(archetype) not in {"existing", "new"}:
        tags.append(archetype)
    tags.extend(extract_treated_as_names(card.get("text")))
    tags.extend(extract_name_based_archetype_names(card.get("name")))
    if "Ohmenchanic" in (card.get("name") or ""):
        tags.append("Ohmenchanic")
    setcodes: list[int] = []
    seen_codes: set[int] = set()
    for tag in tags:
        key = normalize_name(tag)
        if not key:
            continue
        if key not in setcode_map:
            setcode_map[key] = allocate_setcode(tag, used_setcodes)
        code = setcode_map[key]
        if code not in seen_codes:
            seen_codes.add(code)
            setcodes.append(code)
    for code in ADDITIONAL_CARD_SET_CODES.get(card_id, ()):
        if code not in seen_codes:
            seen_codes.add(code)
            setcodes.append(code)
    row = {
        "id": card_id,
        "ot": infer_primary_ot(existing_row["ot"] if existing_row else None),
        "alias": int(existing_row["alias"]) if existing_row else 0,
        "setcode": encode_setcodes(setcodes),
        "type": build_type(card),
        "atk": (
            -2
            if str(card.get("category") or "") == "Monster" and card.get("atk") is None
            else int(card.get("atk") or 0)
        ),
        "def": build_def(card),
        "level": build_level(card),
        "race": build_race(card),
        "attribute": build_attribute(card),
        "category": int(existing_row["category"]) if existing_row else 0,
        "genre": _resolve_genre(card, existing_row),
        "script": bytes(existing_row["script"]) if existing_row and existing_row["script"] is not None else b"",
        "support": bytes(existing_row["support"]) if existing_row and existing_row["support"] is not None else b"\x00",
    }
    row.update(TRAP_MONSTER_DATA_OVERRIDES.get(card_id, {}))
    return row


def upsert_card_rows(
    conn: sqlite3.Connection,
    data_row: dict[str, Any],
    text_row: dict[str, Any],
) -> None:
    conn.execute(
        """
        insert into datas (
            id, ot, alias, setcode, type, atk, def, level, race, attribute,
            category, genre, script, support
        ) values (
            :id, :ot, :alias, :setcode, :type, :atk, :def, :level, :race, :attribute,
            :category, :genre, :script, :support
        )
        on conflict(id) do update set
            ot=excluded.ot,
            alias=excluded.alias,
            setcode=excluded.setcode,
            type=excluded.type,
            atk=excluded.atk,
            def=excluded.def,
            level=excluded.level,
            race=excluded.race,
            attribute=excluded.attribute,
            category=excluded.category,
            genre=excluded.genre,
            script=excluded.script,
            support=excluded.support
        """,
        data_row,
    )
    conn.execute(
        """
        insert into texts (
            id, name, desc,
            str1, str2, str3, str4, str5, str6, str7, str8,
            str9, str10, str11, str12, str13, str14, str15, str16
        ) values (
            :id, :name, :desc,
            :str1, :str2, :str3, :str4, :str5, :str6, :str7, :str8,
            :str9, :str10, :str11, :str12, :str13, :str14, :str15, :str16
        )
        on conflict(id) do update set
            name=excluded.name,
            desc=excluded.desc,
            str1=excluded.str1,
            str2=excluded.str2,
            str3=excluded.str3,
            str4=excluded.str4,
            str5=excluded.str5,
            str6=excluded.str6,
            str7=excluded.str7,
            str8=excluded.str8,
            str9=excluded.str9,
            str10=excluded.str10,
            str11=excluded.str11,
            str12=excluded.str12,
            str13=excluded.str13,
            str14=excluded.str14,
            str15=excluded.str15,
            str16=excluded.str16
        """,
        text_row,
    )


def upsert_compatibility_cards(
    conn: sqlite3.Connection,
    cards: list[dict[str, Any]],
    setcode_map: dict[str, int],
    used_setcodes: set[int],
    existing_by_id: dict[int, sqlite3.Row],
) -> int:
    """Retain full metadata for alternate passcodes with compatibility scripts."""

    cards_by_id = {
        int(card["passcode"]): card
        for card in cards
        if card.get("passcode") is not None
    }
    for compatibility_id, canonical_id in COMPATIBILITY_CARD_ALIASES.items():
        card = cards_by_id.get(canonical_id)
        if card is None:
            raise RuntimeError(
                f"Compatibility passcode {compatibility_id} targets missing card {canonical_id}"
            )
        canonical_existing_row = existing_by_id.get(canonical_id)
        data_row = build_data_row(
            canonical_id,
            card,
            setcode_map,
            used_setcodes,
            canonical_existing_row,
        )
        data_row["id"] = compatibility_id
        data_row["alias"] = canonical_id
        text_row = build_text_row(canonical_id, card)
        text_row["id"] = compatibility_id
        upsert_card_rows(conn, data_row, text_row)
    return len(COMPATIBILITY_CARD_ALIASES)


def ensure_omega_auxiliary_tables(conn: sqlite3.Connection) -> None:
    """Create the empty custom-banlist schema expected by current Omega builds."""
    conn.execute(
        """
        create table if not exists banlists (
            id integer not null unique,
            name text not null,
            primary key (id)
        )
        """
    )
    conn.execute(
        """
        create table if not exists bandatas (
            id integer default 1 primary key,
            flag integer not null default 0,
            banlistid integer not null default 0,
            flagtype integer not null default 0,
            limits integer not null default 0,
            mode integer not null default 0,
            location integer not null default 0,
            foreign key (banlistid) references banlists (id)
                on delete cascade on update cascade
        )
        """
    )


def backup_db(db_path: Path, backup_dir: Path) -> Path:
    timestamp = dt.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir.mkdir(parents=True, exist_ok=True)
    backup_path = backup_dir / f"{db_path.stem}.bak_{timestamp}{db_path.suffix}"
    shutil.copy2(db_path, backup_path)
    return backup_path


def sync_db(
    cards_path: Path,
    db_path: Path,
    map_path: Path,
    insert_only: bool,
    official_db_path: Path | None = DEFAULT_OFFICIAL_DB_PATH,
) -> dict[str, Any]:
    cards = load_cards(cards_path)
    conn = sqlite3.connect(db_path)
    try:
        ensure_omega_auxiliary_tables(conn)
        rows = load_existing_rows(conn)
        existing_by_id = {int(row["id"]): row for row in rows}
        setcode_map, used_setcodes = build_existing_setcode_map(cards, rows)
        official_setcodes = load_database_setcodes(official_db_path)
        used_setcodes.update(official_setcodes)

        inserted = 0
        updated = 0
        preserved = 0
        unresolved_type_counts: Counter[str] = Counter()
        mapping_output: list[dict[str, Any]] = []
        missing_passcodes: list[str] = []

        for card in cards:
            name = canonical_display_name(card.get("name"))
            passcode_value = card.get("passcode")
            if passcode_value is None:
                missing_passcodes.append(f"{card.get('id') or '?'} ({name})")
                continue
            card_id = int(passcode_value)
            existing_row = existing_by_id.get(card_id)
            if existing_row is not None:
                action = "preserved"
                if not insert_only:
                    updated += 1
                    action = "updated"
                else:
                    preserved += 1
            else:
                inserted += 1
                action = "inserted"

            try:
                data_row = build_data_row(card_id, card, setcode_map, used_setcodes, existing_row)
            except ValueError as exc:
                unresolved_type_counts[str(exc)] += 1
                raise

            text_row = build_text_row(card_id, card)
            mapping_output.append(
                {
                    "source_id": str(card.get("id")),
                    "omega_id": card_id,
                    "name": name,
                    "status": action,
                    "set": str(card.get("set") or ""),
                    "archetype": str(card.get("archetype") or ""),
                }
            )

            if existing_row is not None and insert_only:
                continue

            upsert_card_rows(conn, data_row, text_row)

        if missing_passcodes:
            preview = ", ".join(missing_passcodes[:5])
            extra = "" if len(missing_passcodes) <= 5 else f", ... (+{len(missing_passcodes) - 5} more)"
            raise SystemExit(
                f"cards.json has {len(missing_passcodes)} cards without a passcode field: {preview}{extra}\n"
                "Add a 'passcode' integer to each new card before syncing."
            )

        compatibility_rows = upsert_compatibility_cards(
            conn,
            cards,
            setcode_map,
            used_setcodes,
            existing_by_id,
        )

        for token in EXTRA_TOKEN_CARDS:
            conn.execute(
                """
                insert into datas (
                    id, ot, alias, setcode, type, atk, def, level, race, attribute,
                    category, genre, script, support
                ) values (
                    :id, 0, 0, :setcode, :type, :atk, :def, :level, :race, :attribute,
                    0, 0, null, x'00'
                )
                on conflict(id) do update set
                    ot=excluded.ot,
                    alias=excluded.alias,
                    setcode=excluded.setcode,
                    type=excluded.type,
                    atk=excluded.atk,
                    def=excluded.def,
                    level=excluded.level,
                    race=excluded.race,
                    attribute=excluded.attribute,
                    category=excluded.category,
                    genre=excluded.genre,
                    script=excluded.script,
                    support=excluded.support
                """,
                {
                    **token,
                    "setcode": encode_setcodes([int(token["setcode"])]),
                },
            )
            conn.execute(
                """
                insert into texts (
                    id, name, desc,
                    str1, str2, str3, str4, str5, str6, str7, str8,
                    str9, str10, str11, str12, str13, str14, str15, str16
                ) values (
                    :id, :name, :desc,
                    null, null, null, null, null, null, null, null,
                    null, null, null, null, null, null, null, null
                )
                on conflict(id) do update set
                    name=excluded.name,
                    desc=excluded.desc,
                    str1=excluded.str1,
                    str2=excluded.str2,
                    str3=excluded.str3,
                    str4=excluded.str4,
                    str5=excluded.str5,
                    str6=excluded.str6,
                    str7=excluded.str7,
                    str8=excluded.str8,
                    str9=excluded.str9,
                    str10=excluded.str10,
                    str11=excluded.str11,
                    str12=excluded.str12,
                    str13=excluded.str13,
                    str14=excluded.str14,
                    str15=excluded.str15,
                    str16=excluded.str16
                """,
                token,
            )

        pruned_legacy_rows = prune_release_excluded_rows(conn)
        pruned_helper_rows = prune_helper_rows(conn)
        # The CCG database uses one Omega card-pool behavior for all of its rows,
        # including retained legacy rows that are not in the current card source.
        conn.execute("update datas set ot=0 where ot<>0")
        message_carrier_map = upsert_message_carriers(conn, cards)
        pruned_non_release_row_count = prune_non_release_rows(conn, cards, message_carrier_map)
        conn.commit()
        if pruned_legacy_rows or pruned_helper_rows or pruned_non_release_row_count:
            conn.execute("vacuum")
        map_path.parent.mkdir(parents=True, exist_ok=True)
        map_path.write_text(json.dumps(mapping_output, indent=2), encoding="utf-8")

        final_counts = conn.execute(
            "select (select count(*) from datas), (select count(*) from texts)"
        ).fetchone()
        return {
            "cards_in_source": len(cards),
            "inserted": inserted,
            "updated": updated,
            "preserved": preserved,
            "pruned_legacy_rows": pruned_legacy_rows,
            "pruned_helper_rows": pruned_helper_rows,
            "pruned_non_release_rows": pruned_non_release_row_count,
            "compatibility_rows": compatibility_rows,
            "message_carriers": len(message_carrier_map),
            "datas_count": final_counts[0],
            "texts_count": final_counts[1],
            "setcode_map_size": len(setcode_map),
            "reserved_official_setcodes": len(official_setcodes),
            "mapping_path": str(map_path),
        }
    finally:
        conn.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync cards.json into the Omega CCG_v1 database.")
    parser.add_argument("--cards", type=Path, default=DEFAULT_CARDS_PATH)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB_PATH)
    parser.add_argument(
        "--official-db",
        type=Path,
        default=DEFAULT_OFFICIAL_DB_PATH,
        help="Official Omega database whose setcodes must be preserved for TCG/OCG interoperability.",
    )
    parser.add_argument("--map-out", type=Path, default=DEFAULT_MAP_PATH)
    parser.add_argument(
        "--backup-dir",
        type=Path,
        default=DEFAULT_BACKUP_DIR,
        help="Directory for timestamped DB backups (kept outside Omega's live Databases folder)",
    )
    parser.add_argument("--no-backup", action="store_true")
    parser.add_argument("--full-sync", action="store_true", help="Update existing matched rows as well as insert missing cards.")
    args = parser.parse_args()

    if not args.cards.exists():
        raise SystemExit(f"cards.json not found: {args.cards}")
    if not args.db.exists():
        raise SystemExit(f"Omega DB not found: {args.db}")

    backup_path = None
    if not args.no_backup:
        backup_path = backup_db(args.db, args.backup_dir)

    result = sync_db(
        cards_path=args.cards,
        db_path=args.db,
        map_path=args.map_out,
        insert_only=not args.full_sync,
        official_db_path=args.official_db,
    )

    if backup_path is not None:
        print(f"backup={backup_path}")
    for key, value in result.items():
        print(f"{key}={value}")


if __name__ == "__main__":
    main()
