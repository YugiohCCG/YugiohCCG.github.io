export type DeckSection = "main" | "extra" | "side";
export type DeckState = Record<DeckSection, number[]>;

// Legacy passcodes can still occur in saved decks and imports.
const legacyDeckNames = new Map<number, string>([
  [210678856, "aquamarine reef hapalochlaena"],
  [259920959, "aquamarine reef hapalochlaena"],
  [259740209, "kuriboh"],
  [40640057, "kuriboh"],
  [259679619, "umi"],
  [22702055, "umi"],
]);

type DeckCardIdentity = { name: string; text?: string | null };

export function deckCopyKey(passcode: number, resolve: (id: number) => DeckCardIdentity | undefined) {
  const known = legacyDeckNames.get(passcode);
  if (known) return known;
  const card = resolve(passcode);
  if (!card) return passcode;
  const alwaysName = card.text?.match(/^\s*\(This card(?:'s name)? is always treated as ["“]([^"”]+)["”]\.?\)/i)?.[1];
  return (alwaysName ?? card.name).trim().toLowerCase();
}

export function countDeckCopies(deck: DeckState, passcode: number, resolve: (id: number) => DeckCardIdentity | undefined) {
  const key = deckCopyKey(passcode, resolve);
  return [...deck.main, ...deck.extra, ...deck.side].filter(id => deckCopyKey(id, resolve) === key).length;
}

export function serializeOmegaDeck(deck: DeckState): string {
  return [
    "#created by Yu-Gi-Oh! CCG Deck Builder",
    "#main",
    ...deck.main,
    "#extra",
    ...deck.extra,
    "!side",
    ...deck.side,
    "",
  ].join("\n");
}

export type DuelingbookCard = { id: number; passcode: number; name: string };
export type DuelingbookCatalog = Record<number, [id: number, name: string]>;

export function serializeXmlDeck(deck: DeckState, resolve: (passcode: number) => DuelingbookCard | undefined) {
  const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  const sections: DeckSection[] = ["main", "side", "extra"];
  const missing = new Set<number>();
  let exportedCopies = 0;
  const xml = [
    '<?xml version="1.0" encoding="utf-8" ?>',
    '<deck name="CCG Deck">',
    ...sections.flatMap(section => [
      ` <${section}>`,
      ...deck[section].flatMap(passcode => {
        const card = resolve(passcode);
        if (!card) {
          missing.add(passcode);
          return [];
        }
        exportedCopies++;
        return [`  <card id="${card.id}" passcode="${card.passcode}">${escape(card.name)}</card>`];
      }),
      ` </${section}>`,
    ]),
    "</deck>",
  ].join("\n");
  return { xml, missing: [...missing], exportedCopies };
}

export function duelingbookNameKey(name: string): string {
  return name.trim().toLowerCase();
}

export function readDuelingbookReference(xml: string): Map<string, DuelingbookCard> {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.documentElement.tagName !== "deck" || document.doctype || document.querySelector("parsererror")) {
    throw new Error("Choose an XML deck exported by Duelingbook.");
  }
  const cards = new Map<string, DuelingbookCard>();
  for (const node of document.querySelectorAll("deck > main > card, deck > side > card, deck > extra > card")) {
    const id = Number(node.getAttribute("id"));
    const serial = node.getAttribute("passcode");
    const name = node.textContent?.trim();
    if (!name || !Number.isSafeInteger(id) || id <= 0 || serial === null) continue;
    // Custom cards can have no serial number. Duelingbook imports them by ID.
    const passcode = /^\d+$/.test(serial) ? Number(serial) : 0;
    const key = duelingbookNameKey(name);
    if (!cards.has(key) && Number.isSafeInteger(passcode)) cards.set(key, { id, passcode, name });
  }
  if (!cards.size) throw new Error("This file has no Duelingbook card IDs.");
  return cards;
}
