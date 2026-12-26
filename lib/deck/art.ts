import type { Deck, DeckLayout, DeckSlide } from "../schemas";
import { DECK_BRAND as b } from "./portfolio";

/**
 * Pixel illustrations for decks, drawn on a 16x16 grid in brand colors.
 * Each shape is "color x y width height", painted in order.
 * `words` picks an illustration from the text when none was chosen.
 */
const COLOR: Record<string, string> = {
  w: b.text,
  l: "#4b3d60",
  d: "#1d1430",
  m: b.mint,
  c: b.cyan,
  p: b.magenta,
};

const disc = (c: string) => `${c} 5 1 6 14, ${c} 3 2 10 12, ${c} 2 3 12 10, ${c} 1 5 14 6`;

const ART_DEF = {
  website: {
    label: "Website",
    words: "website|halaman|online|beranda|landing",
    shapes: "l 1 2 14 12, d 2 5 12 8, p 2 3 1 1, c 4 3 1 1, m 6 3 1 1, m 3 6 6 3, w 3 10 5 1, c 10 6 3 3, w 10 10 3 1",
  },
  hp: {
    label: "HP",
    words: "hp|ponsel|mobile|aplikasi|responsif",
    shapes: "l 4 0 8 16, d 5 2 6 11, m 6 3 4 3, w 6 7 4 1, w 6 9 3 1, c 6 11 4 1, w 7 14 2 1",
  },
  toko: {
    label: "Toko",
    words: "toko|kedai|cabang|penjualan|menjual|jual|belanja|stan|pameran",
    shapes:
      "l 2 5 12 9, p 1 1 2 4, w 3 1 2 4, p 5 1 2 4, w 7 1 2 4, p 9 1 2 4, w 11 1 2 4, p 13 1 2 4, c 3 7 5 4, m 10 7 3 7, l 1 14 14 1",
  },
  chat: {
    label: "Percakapan",
    words: "chat|dm|whatsapp|pesan|balasan|membalas|diskusi|konsultasi|tanya|bertanya|komunikasi",
    shapes: "m 1 1 11 7, m 3 8 2 2, d 3 4 1 1, d 6 4 1 1, d 9 4 1 1, c 6 9 9 5, c 11 14 2 1, d 8 11 5 1",
  },
  email: {
    label: "Email",
    words: "email|notifikasi|kirim|kabari|permintaan|formulir|form",
    shapes:
      "w 1 3 14 10, l 1 4 2 1, l 3 5 2 1, l 5 6 2 1, l 7 7 2 1, l 9 6 2 1, l 11 5 2 1, l 13 4 2 1, p 12 1 3 3",
  },
  kalender: {
    label: "Kalender",
    words: "jadwal|tanggal|reservasi|minggu|tahap|timeline|agenda|booking",
    shapes:
      "l 1 2 14 13, m 1 2 14 3, w 4 1 1 3, w 11 1 1 3, d 2 6 12 8, w 3 7 2 2, w 7 7 2 2, w 11 7 2 2, w 3 11 2 2, p 7 11 2 2",
  },
  jam: {
    label: "Waktu",
    words: "waktu|cepat|terlambat|lambat|durasi|menunggu|tunggu|pengingat|jam",
    shapes: `${disc("l")}, d 5 3 6 10, d 4 4 8 8, d 3 5 10 6, w 7 4 2 5, m 7 7 5 2`,
  },
  grafik: {
    label: "Grafik",
    words: "laporan|ringkasan|data|statistik|hasil|naik|meningkat|pertumbuhan|dampak|analisis",
    shapes: "l 1 14 14 1, l 1 1 1 14, c 3 10 2 4, c 6 7 2 7, m 9 5 2 9, m 12 2 2 12",
  },
  uang: {
    label: "Biaya",
    words: "biaya|harga|investasi|termin|pembayaran|bayar",
    shapes: `${disc("m")}, d 7 4 2 8, w 4 4 1 3, w 5 3 1 1`,
  },
  orang: {
    label: "Tim",
    words: "tim|pelanggan|pembeli|pengguna|sales|admin|klien|pelatihan|orang",
    shapes: "c 3 2 4 5, c 1 8 8 6, m 10 4 4 4, m 10 9 5 5",
  },
  papan: {
    label: "Papan kerja",
    words: "crm|dashboard|kelola|mengelola|mengatur|status|tercatat|dicatat|manual|spreadsheet|tugas",
    shapes:
      "l 1 1 14 14, d 2 2 3 12, d 6 2 4 12, d 11 2 3 12, m 2 3 3 3, w 2 7 3 3, c 6 3 4 3, p 11 3 3 3, w 11 7 3 3, c 11 11 3 2",
  },
  target: {
    label: "Tujuan",
    words: "tujuan|target|dicapai|sasaran|fokus",
    shapes: `${disc("l")}, m 4 3 8 10, m 3 4 10 8, d 6 5 4 6, d 5 6 6 4, w 7 7 2 2`,
  },
  roket: {
    label: "Rilis",
    words: "rilis|mulai|peluncuran|berikutnya|langkah|siap",
    shapes: "w 7 1 2 1, w 6 2 4 9, c 7 4 2 2, m 4 8 2 4, m 10 8 2 4, l 6 11 4 1, p 6 12 4 1, p 7 13 2 2",
  },
  palet: {
    label: "Brand",
    words: "brand|branding|warna|logo|identitas|desain|tampilan|visual|panduan",
    shapes: "m 1 1 6 6, c 9 1 6 6, p 1 9 6 6, w 9 9 6 6",
  },
  cari: {
    label: "Pencarian",
    words: "cari|mencari|filter|riset|temukan|ditemukan|katalog",
    shapes:
      "w 3 1 6 10, w 2 2 8 8, w 1 3 10 6, c 4 3 4 6, c 3 4 6 4, w 4 4 2 1, m 10 10 2 2, m 11 11 3 3, m 13 13 2 2",
  },
  lokasi: {
    label: "Lokasi",
    words: "lokasi|alamat|peta|dekat",
    shapes: "p 5 1 6 1, p 3 2 10 6, p 4 8 8 1, p 5 9 6 1, p 6 10 4 2, p 7 12 2 2, d 6 4 4 3, l 4 15 8 1",
  },
  produk: {
    label: "Produk",
    words: "produk|barang|paket|stok|pengiriman",
    shapes: "m 2 5 12 9, w 1 3 14 3, p 7 3 2 11, d 10 11 3 1",
  },
  dokumen: {
    label: "Dokumen",
    words: "kontrak|dokumen|lingkup|menerima|terima|proposal|brief|dibutuhkan|pdf|menu",
    shapes: "w 3 1 10 14, l 10 1 3 3, m 5 3 3 1, l 5 6 6 1, l 5 8 6 1, l 5 10 6 1, l 5 12 4 1",
  },
  centang: {
    label: "Selesai",
    words: "solusi|setuju|disetujui|persetujuan|revisi|selesai|beres",
    shapes: "l 1 1 14 14, d 2 2 12 12, m 4 8 2 2, m 5 9 2 2, m 6 10 2 2, m 7 9 2 2, m 8 8 2 2, m 9 7 2 2, m 10 6 2 2, m 11 5 2 2",
  },
  keamanan: {
    label: "Keamanan",
    words: "aman|keamanan|akses|privasi|akun",
    shapes: "w 5 1 6 2, w 4 2 2 5, w 10 2 2 5, m 2 7 12 8, d 7 9 2 4",
  },
  dunia: {
    label: "Dunia",
    words: "ekspor|bahasa|inggris|internasional|global|domain",
    shapes: `${disc("c")}, m 3 4 4 3, m 5 7 2 4, m 9 3 3 2, m 9 8 4 4`,
  },
  kopi: {
    label: "Kopi",
    words: "kopi|kafe|cafe|restoran|kuliner|minuman",
    shapes: "w 2 6 9 7, w 3 13 7 1, w 11 7 3 1, w 13 8 1 2, w 11 10 3 1, p 3 7 7 1, l 4 1 1 3, l 6 2 1 3, l 8 1 1 3, m 1 15 12 1",
  },
  furnitur: {
    label: "Furnitur",
    words: "furnitur|kayu|interior|kursi|meja|mebel",
    shapes: "m 3 1 10 6, d 5 3 6 2, l 4 7 1 1, l 11 7 1 1, c 2 8 12 2, l 3 10 1 5, l 12 10 1 5",
  },
  rumah: {
    label: "Rumah",
    words: "rumah|properti|villa|hotel|penginapan|bangunan",
    shapes: "p 7 1 2 1, p 5 2 6 1, p 3 3 10 1, p 1 4 14 2, w 3 6 10 8, c 4 8 2 2, l 8 9 3 5, l 1 14 14 1",
  },
  kilau: {
    label: "Kilau",
    words: "motion|animasi|ide|konsep|baru",
    shapes: "m 7 1 2 14, m 1 7 14 2, m 5 5 6 6, c 2 2 2 2, p 12 12 2 2",
  },
} as const;

type Drawn = keyof typeof ART_DEF;
export type ArtId = Drawn | "kosong";
const DRAWN = Object.keys(ART_DEF) as Drawn[];
export const ART_IDS = ["kosong", ...DRAWN] as [ArtId, ...ArtId[]];
export const ART_GRID = 16;
export const artLabel = (id: ArtId) => (id === "kosong" ? "Tanpa ilustrasi" : ART_DEF[id].label);

/** The illustration as separate pixels, ready for any SVG renderer. */
export function artPixels(id: ArtId): { x: number; y: number; fill: string }[] {
  if (id === "kosong") return [];
  const grid = new Map<number, string>();
  for (const shape of ART_DEF[id].shapes.split(", ")) {
    const [c, ...n] = shape.split(" ");
    const [x0, y0, w, h] = n.map(Number);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) grid.set(y * ART_GRID + x, COLOR[c]);
  }
  return [...grid].map(([i, fill]) => ({ x: i % ART_GRID, y: Math.floor(i / ART_GRID), fill }));
}

const MATCH = DRAWN.map((id) => ({ id, re: new RegExp(`\\b(?:${ART_DEF[id].words})\\b`, "gi") }));

const FALLBACK: Record<DeckLayout, ArtId> = {
  cover: "website",
  kartu: "kosong", // cards carry their own illustrations
  poin: "target",
  lingkup: "dokumen",
  karya: "website",
  timeline: "kalender",
  harga: "uang",
  penutup: "roket",
};

/** Best match by keywords; `used` keeps neighbours from getting the same picture. */
function guess(title: string, text: string, used: Set<ArtId>, fallback: ArtId): ArtId {
  let best: ArtId = fallback;
  let top = 0;
  for (const { id, re } of MATCH) {
    const score = (title.match(re)?.length ?? 0) * 3 + (text.match(re)?.length ?? 0);
    if (score > top && !used.has(id)) {
      top = score;
      best = id;
    }
  }
  return best;
}

/** Fill in every illustration that hasn't been chosen yet, including on decks made before illustrations existed. */
export function withArt(deck: Deck): Deck {
  const used = new Set<ArtId>(deck.slides.flatMap((s) => s.ilustrasi ?? []));
  const pick = (s: DeckSlide): ArtId => {
    if (s.layout === "kartu") return "kosong";
    if (s.ilustrasi) return s.ilustrasi;
    // These layouts always mean the same thing, so the picture doesn't need guessing.
    if (s.layout === "harga" || s.layout === "timeline" || s.layout === "penutup") return FALLBACK[s.layout];
    const id = guess(s.judul, [s.sub, ...s.items.map((i) => `${i.judul} ${i.isi}`)].join(" "), used, FALLBACK[s.layout]);
    used.add(id);
    return id;
  };
  return {
    ...deck,
    slides: deck.slides.map((s) => {
      const inCards = new Set<ArtId>(s.items.flatMap((i) => i.ilustrasi ?? []));
      return {
        ...s,
        ilustrasi: pick(s),
        items:
          s.layout !== "kartu"
            ? s.items
            : s.items.map((it) => {
                const ilustrasi = it.ilustrasi ?? guess(it.judul, it.isi, inCards, "kilau");
                inCards.add(ilustrasi);
                return { ...it, ilustrasi };
              }),
      };
    }),
  };
}
