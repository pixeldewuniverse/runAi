import type { Deck } from "../schemas";

/** Anything the brief didn't mention is written as [nama data] and must be filled before the final PDF. */
export const GAP = /\[[^[\]]{2,60}\]/g;

export interface Gap {
  label: string;
  count: number;
}

function mapText(deck: Deck, fn: (s: string) => string): Deck {
  return {
    ...deck,
    judul: fn(deck.judul),
    klien: fn(deck.klien),
    tanggal: fn(deck.tanggal),
    slides: deck.slides.map((s) => ({
      ...s,
      judul: fn(s.judul),
      sub: fn(s.sub),
      panel: s.panel && { ...s.panel, judul: fn(s.panel.judul), baris: s.panel.baris.map(fn) },
      items: s.items.map((i) => ({ ...i, judul: fn(i.judul), isi: fn(i.isi), durasi: fn(i.durasi) })),
    })),
  };
}

export function findGaps(deck: Deck): Gap[] {
  const counts = new Map<string, number>();
  mapText(deck, (s) => {
    for (const m of s.match(GAP) ?? []) counts.set(m, (counts.get(m) ?? 0) + 1);
    return s;
  });
  return [...counts].map(([label, count]) => ({ label, count }));
}

export const fillGap = (deck: Deck, label: string, value: string) =>
  mapText(deck, (s) => s.split(label).join(value.trim()));

export const missingPrices = (deck: Deck) =>
  deck.slides.flatMap((s) => (s.layout === "harga" ? s.items.filter((i) => i.harga === null) : [])).length;

/** Human-readable list of what still blocks the final PDF. */
export function blockers(deck: Deck): string[] {
  const n = missingPrices(deck);
  return [...findGaps(deck).map((g) => g.label.slice(1, -1)), ...(n ? [`${n} harga`] : [])];
}

/** Amounts of money the text actually mentions: 3000000, 3.000.000, 3 juta, 1,5jt, 500rb. */
export function amountsIn(text: string): Set<number> {
  const out = new Set<number>();
  for (const m of text.matchAll(/(\d+(?:[.,]\d+)*)\s*(juta|jt|ribu|rb|k)?\b/gi)) {
    const unit = m[2]?.toLowerCase();
    if (!unit) {
      out.add(Number(m[1].replace(/[.,]/g, "")));
      continue;
    }
    // "1.500 ribu" uses dots for thousands; "1,5 juta" / "1.5 juta" is a decimal.
    const n = Number(/^\d{1,3}([.,]\d{3})+$/.test(m[1]) ? m[1].replace(/[.,]/g, "") : m[1].replace(",", "."));
    out.add(Math.round(n * (unit === "juta" || unit === "jt" ? 1_000_000 : 1000)));
  }
  return out;
}

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
