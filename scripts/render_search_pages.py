"""Generate direct-entry HTML and a sitemap for the public CCG routes."""

import json
import re
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://yugiohccg.github.io"
SOCIAL_IMAGE = "/assets/branding/ccg-tokyo-print.png"


def read_data(name):
    return json.loads((ROOT / "src/data" / f"{name}.json").read_text(encoding="utf-8"))


def route_url(path):
    return quote(path.rstrip("/"), safe="/-_.!~*'()") + "/"


def image_url(path):
    return SITE + quote(path, safe="/%:?=&")


def link_list(heading, items):
    links = "".join(
        f'<li><a href="{escape(route_url(path))}">{escape(label)}</a></li>'
        for path, label in items
    )
    return f"<section><h2>{escape(heading)}</h2><ul>{links}</ul></section>" if links else ""


def search_pages():
    pages = read_data("search-pages")
    cards = {
        card["passcode"]: card for card in read_data("cards")
        if card.get("passcode") and not card.get("hidden") and not (
            card["category"] == "Monster"
            and (card.get("attribute") or "").strip().upper() in {"ELECTRIC", "METAL", "NATURE"}
        )
    }
    standalone = {row["family"] for row in read_data("archetype-classification") if row["kind"] == "standalone"}
    groups = {
        row["name"]: [cards[code] for code in row["cardIds"] if code in cards]
        for row in read_data("archetype-catalog") if row["name"] not in standalone
    }
    assigned = {card["passcode"] for members in groups.values() for card in members}
    groups["Standalone & Generic"] = [card for code, card in cards.items() if code not in assigned]
    groups = {name: members for name, members in groups.items() if members}

    def card_links(members):
        return [(f'/cards/{card["passcode"]}', card["name"]) for card in sorted(members, key=lambda card: card["name"].casefold())]

    pages["/cards"]["body"] = link_list("Browse the custom card catalog", card_links(cards.values()))
    pages["/archetypes"]["body"] = link_list("Browse archetypes", [
        (f"/archetypes/{name}", name) for name in sorted(groups, key=str.casefold)
    ])
    pages["/downloads"]["body"] = (
        "<h2>How to play custom Yu-Gi-Oh! cards in YGO Omega</h2>"
        "<ol><li>Install YGO Omega on Windows.</li><li>Run the CCG add-on installer "
        "or install the database, scripts, and images using the manual package.</li>"
        '<li>Build or open a deck in the <a href="/deck-builder/">CCG deck builder</a>, '
        "export the YDK file, and import it in Omega.</li></ol>"
    )
    memberships = {}
    for name, members in groups.items():
        pages[f"/archetypes/{name}"] = {
            "heading": name,
            "title": f"{name} Custom Yu-Gi-Oh! Cards | CCG",
            "description": f"Browse {name} cards and their effects in the Yu-Gi-Oh! Custom Card Game.",
            "body": link_list("Cards", card_links(members)),
        }
        if name != "Standalone & Generic":
            for card in members:
                memberships.setdefault(card["passcode"], []).append(name)
    for code, card in cards.items():
        name = card["name"]
        pages[f"/cards/{code}"] = {
            "heading": name,
            "title": f"{name} | Custom Yu-Gi-Oh! Card",
            "description": f"View the effect, artwork, and passcode for {name}, a custom Yu-Gi-Oh! card.",
            "image": card.get("image"),
            "body": (
                (f'<p>{escape(card["set"])}</p>' if card.get("set") else "")
                + (f'<h2>Card text</h2><p>{escape(card["text"]).replace(chr(10), "<br>")}</p>' if card.get("text") else "")
                + f'<p>Omega passcode <strong>{code}</strong></p>'
                + link_list("Archetypes and memberships", [
                    (f"/archetypes/{group}", group) for group in memberships.get(code, [])
                ])
            ),
        }
    return pages


def write_sitemap(output, pages):
    urls = "".join(f"  <url><loc>{escape(SITE + route_url(path))}</loc></url>\n" for path in pages)
    (output / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}</urlset>\n", encoding="utf-8",
    )


def render_page(template, page, path=None):
    title, description = escape(page["title"]), escape(page["description"])
    canonical = SITE + route_url(path) if path is not None else None
    replacements = {
        r"<title>.*?</title>": f"<title>{title}</title>",
        r'<meta name="description"[^>]*>': f'<meta name="description" content="{description}" />',
        r'<meta property="og:title"[^>]*>': f'<meta property="og:title" content="{title}" />',
        r'<meta property="og:description"[^>]*>': f'<meta property="og:description" content="{description}" />',
        r'<meta property="og:image"[^>]*>': f'<meta property="og:image" content="{escape(image_url(page.get("image") or SOCIAL_IMAGE))}" />',
        r'<link rel="canonical"[^>]*>': f'<link rel="canonical" href="{escape(canonical)}" />' if canonical else '<meta name="robots" content="noindex" />',
        r'<meta property="og:url"[^>]*>': f'<meta property="og:url" content="{escape(canonical)}" />' if canonical else "",
    }
    if path != "/":
        replacements[r'<script type="application/ld\+json" data-site-name>.*?</script>'] = ""
    for pattern, replacement in replacements.items():
        template, count = re.subn(pattern, lambda _: replacement, template, count=1, flags=re.S)
        if count != 1:
            raise ValueError(f"Expected exactly one HTML template match for {pattern}")
    nav = (
        '<nav aria-label="Primary navigation"><a href="/">Home</a> · '
        '<a href="/cards/">Custom card database</a> · <a href="/archetypes/">Custom archetypes</a> · '
        '<a href="/deck-builder/">Deck builder</a> · <a href="/downloads/">Play in YGO Omega</a> · '
        '<a href="https://review-system-production.up.railway.app/">Interspace</a> · '
        '<a href="https://discord.gg/nvxyW4qFYE">Discord</a></nav>'
    )
    content = (
        '<main style="max-width:64rem;margin:2rem auto;padding:0 1rem">'
        f'{nav}<h1>{escape(page["heading"])}</h1><p>{description}</p>'
        f'{page.get("body", "")}</main>'
    )
    if '<div id="root"></div>' not in template:
        raise ValueError("Missing empty React root in the HTML template")
    return template.replace('<div id="root"></div>', f'<div id="root">{content}</div>', 1)


def render_search_pages(output):
    pages = search_pages()
    template = (output / "index.html").read_text(encoding="utf-8")
    for path, page in pages.items():
        parts = path.strip("/").split("/") if path != "/" else []
        if path.startswith("/archetypes/") and len(parts) != 2:
            raise ValueError(f"Archetype name is not a single route segment: {path}")
        target = output.joinpath(*parts, "index.html")
        if not target.resolve().is_relative_to(output.resolve()):
            raise ValueError(f"Route is outside the Pages build: {path}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(render_page(template, page, path), encoding="utf-8")
    (output / "404.html").write_text(render_page(template, {
        "heading": "Page not found",
        "title": "Page not found | Yu-Gi-Oh! CCG",
        "description": "That page could not be found. Visit the custom card database or return home.",
    }), encoding="utf-8")
    write_sitemap(output, pages)
    return len(pages)
