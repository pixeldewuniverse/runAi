import type { Deck, DeckLayout, DeckSlide } from "../schemas";

/**
 * 3D illustrations for decks, pre-rendered to public/deck-art (see scripts/deck-art).
 * `words` picks an illustration from the text when none was chosen.
 */
const ART_DEF = {
  website: {
    label: "Website",
    words: "website|halaman|online|beranda|landing",
  },
  hp: {
    label: "HP",
    words: "hp|ponsel|mobile|aplikasi|responsif",
  },
  toko: {
    label: "Toko",
    words: "toko|kedai|cabang|penjualan|menjual|jual|belanja|stan|pameran",
  },
  chat: {
    label: "Percakapan",
    words: "chat|dm|whatsapp|pesan|balasan|membalas|diskusi|konsultasi|tanya|bertanya|komunikasi",
  },
  email: {
    label: "Email",
    words: "email|notifikasi|kirim|kabari|permintaan|formulir|form",
  },
  kalender: {
    label: "Kalender",
    words: "jadwal|tanggal|reservasi|minggu|tahap|timeline|agenda|booking",
  },
  jam: {
    label: "Waktu",
    words: "waktu|cepat|terlambat|lambat|durasi|menunggu|tunggu|pengingat|jam",
  },
  grafik: {
    label: "Grafik",
    words: "laporan|ringkasan|data|statistik|hasil|naik|meningkat|pertumbuhan|dampak|analisis",
  },
  uang: {
    label: "Biaya",
    words: "biaya|investasi|termin|pembayaran|bayar",
  },
  orang: {
    label: "Tim",
    words: "tim|pelanggan|pembeli|pengguna|sales|admin|klien|pelatihan|orang",
  },
  papan: {
    label: "Papan kerja",
    words: "crm|dashboard|kelola|mengelola|mengatur|status|tercatat|dicatat|manual|spreadsheet|tugas",
  },
  target: {
    label: "Tujuan",
    words: "tujuan|target|dicapai|sasaran|fokus",
  },
  roket: {
    label: "Rilis",
    words: "rilis|mulai|peluncuran|berikutnya|langkah|siap",
  },
  palet: {
    label: "Brand",
    words: "brand|branding|warna|logo|identitas|desain|tampilan|visual|panduan",
  },
  cari: {
    label: "Pencarian",
    words: "cari|mencari|filter|riset|temukan|ditemukan|katalog",
  },
  lokasi: {
    label: "Lokasi",
    words: "lokasi|alamat|peta|dekat",
  },
  produk: {
    label: "Produk",
    words: "produk|barang|paket|stok|pengiriman",
  },
  dokumen: {
    label: "Dokumen",
    words: "kontrak|dokumen|lingkup|menerima|terima|proposal|brief|dibutuhkan|pdf|menu",
  },
  centang: {
    label: "Selesai",
    words: "solusi|setuju|disetujui|persetujuan|revisi|selesai|beres",
  },
  keamanan: {
    label: "Keamanan",
    words: "aman|keamanan|akses|privasi|akun",
  },
  dunia: {
    label: "Dunia",
    words: "ekspor|bahasa|inggris|internasional|global|domain",
  },
  kopi: {
    label: "Kopi",
    words: "kopi|kafe|cafe|restoran|kuliner|minuman",
  },
  furnitur: {
    label: "Furnitur",
    words: "furnitur|kayu|interior|kursi|meja|mebel",
  },
  rumah: {
    label: "Rumah",
    words: "rumah|properti|villa|hotel|penginapan|bangunan",
  },
  kilau: {
    label: "Kilau",
    words: "motion|animasi|ide|konsep|baru",
  },
} as const;

type Drawn = keyof typeof ART_DEF;
export type ArtId = Drawn | "kosong";
const DRAWN = Object.keys(ART_DEF) as Drawn[];
export const ART_IDS = ["kosong", ...DRAWN] as [ArtId, ...ArtId[]];
export const artLabel = (id: ArtId) => (id === "kosong" ? "Tanpa ilustrasi" : ART_DEF[id].label);

/** File under public/: full size (720px) or small (240px). */
export const artFile = (id: ArtId, size: "large" | "small") => `/deck-art/${id}${size === "small" ? "-s" : ""}.png`;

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
