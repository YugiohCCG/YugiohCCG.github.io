import { describe, expect, it } from "vitest";
import type { Card } from "../types/card";
import cardsData from "../data/cards.json";
import { cardMatches } from "./filters";
import { countDeckCopies, serializeOmegaDeck, serializeXmlDeck } from "./deck";
import duelingbookCards from "../../public/data/duelingbook-cards.json";
import { cardMemberships, consolidatedArchetypes, isExtraDeckCard } from "./memberships";

const card = (overrides: Partial<Card> = {}): Card => ({
  id: "CARD-TEST", passcode: 123, name: "Test Card", image: "", set: null,
  archetype: "Primary", text: "", keywords: [], category: "Monster", icon: null,
  cardTypes: ["Effect"], monsterType: ["Dragon"], attribute: "DARK", level: 4,
  rank: null, linkRating: null, linkArrows: null, scale: null, atk: 1000, def: 1000,
  ...overrides,
});

describe("website card tools", () => {
  it("exposes named families, including single cards and Spell/Trap series", () => {
    const cardsById = new Map((cardsData as Card[]).map((item) => [item.passcode, item]));
    expect(consolidatedArchetypes.length).toBeGreaterThan(0);
    for (const group of consolidatedArchetypes) {
      expect(group.cardIds.length).toBeGreaterThanOrEqual(1);
      expect(group.cardIds).toContain(group.iconCardId);
      expect(cardsById.get(group.iconCardId)).toBeTruthy();
      expect(group.iconImage).toBeTruthy();
    }
  });

  it("joins printed-effect support into the associated archetype", () => {
    const byName = new Map((cardsData as Card[]).map((item) => [item.name, item]));
    expect(cardMemberships(byName.get("Bauy Magician")!)).toContain("Bau");
    expect(cardMemberships(byName.get("Magical Girl Explosion!")!)).toContain("Charmelia");
    expect(cardMemberships(byName.get("Phlogiston's Roar!")!)).toContain("Phlogiston Dragon");
  });

  it("files placeholders and newly added families consistently in filters", () => {
    const byName = new Map((cardsData as Card[]).map((item) => [item.name, item]));
    expect((cardsData as Card[]).some((item) => ["Existing", "New"].includes(item.archetype ?? ""))).toBe(false);
    for (const [name, family] of [
      ["Machina Megaframe", "Machina"], ["Scion of Nephthys", "Nephthys"],
      ["Symphonic Warrior DDJ", "Symphonic Warrior"], ["Heart of the Hydra", "Dark Swamp"],
      ["Vylon Chevron", "Vylon"], ["Sylvan Flamushroomo", "Sylvan"],
      ["Killamity Goldenrod", "Killamity"], ["Kali Yuga - Vritra", "Kali Yuga"],
      ["Terrarumian Cushion Moss", "Terrarumian"], ["Pride of the Stellaers", "Stellaer"],
      ["Striking Mirror Force", "Mirror Force"],
    ]) {
      const item = byName.get(name)!;
      expect(item, name).toBeTruthy();
      expect(cardMemberships(item), name).toContain(family);
      expect(cardMatches(item, { archetype: family }), name).toBe(true);
    }
    for (const [name, family] of [["Reactor Shocker", "Reactor"], ["Lance — Luminar Justiciar", "Aurelion — Divine Illumination"]]) {
      const item = byName.get(name)!;
      expect(item, name).toBeTruthy();
      expect(cardMemberships(item), name).not.toContain(family);
      expect(consolidatedArchetypes.some((group) => group.name === family), name).toBe(false);
    }
  });

  it("recognizes every Extra Deck card family", () => {
    for (const type of ["Fusion", "Synchro", "Xyz", "Link"]) expect(isExtraDeckCard(card({ cardTypes: [type] }))).toBe(true);
    expect(isExtraDeckCard(card({ cardTypes: ["Effect"] }))).toBe(false);
  });

  it("serializes Main, Extra, and Side sections in Omega YDK format", () => {
    expect(serializeOmegaDeck({ main: [1, 2], extra: [3], side: [4] }))
      .toBe("#created by Yu-Gi-Oh! CCG Deck Builder\n#main\n1\n2\n#extra\n3\n!side\n4\n");
  });

  it("exports every Duelingbook copy with its internal ID and reports unmapped cards", () => {
    const [id, name] = duelingbookCards[14558127]!;
    const result = serializeXmlDeck({
      main: [14558127, 259766646, 14558127],
      extra: [],
      side: [14558127],
    }, passcode => passcode === 14558127 ? { id: Number(id), name: String(name), passcode } : undefined);

    const ash = '<card id="8504" passcode="14558127">Ash Blossom &amp; Joyous Spring</card>';
    expect(result.xml).toContain(`<main>\n  ${ash}\n  ${ash}\n </main>\n <side>\n  ${ash}\n </side>\n <extra>`);
    expect(result.exportedCopies).toBe(3);
    expect(result.missing).toEqual([259766646]);
    expect(result.xml).not.toContain("259766646");
  });
});

it("counts shared names across deck sections without rewriting exported passcodes", () => {
  const deck = { main: [259740209, 40640057], extra: [], side: [40640057, 259740209] };
  const unavailable = () => undefined;
  expect(countDeckCopies(deck, 40640057, unavailable)).toBe(4);
  expect(countDeckCopies({ ...deck, side: [40640057] }, 259740209, unavailable)).toBe(3);
  expect(serializeOmegaDeck(deck)).toContain("259740209\n40640057");
  expect(countDeckCopies({ main: [259679619, 22702055], extra: [], side: [1, 2] }, 22702055, id =>
    id === 1 ? { name: "Umi variant", text: '(This card is always treated as "Umi".)' } :
    id === 2 ? { name: "Series card", text: '(This card is always treated as an "Umi" card.)' } : undefined,
  )).toBe(3);
  expect(countDeckCopies({ main: [], extra: [259920959], side: [210678856] }, 259920959, unavailable)).toBe(2);
});
