"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { withArt } from "@/lib/deck/art";
import { blockers, fillGap, findGaps, missingPrices, rupiah } from "@/lib/deck/gaps";
import { PORTFOLIO } from "@/lib/deck/portfolio";
import { DECK_LAYOUT_LABEL } from "@/lib/labels";
import { PANEL_KINDS, type Deck, type DeckLayout, type DeckPanel, type DeckSlide, type PanelKind } from "@/lib/schemas";
import type { DeckRow } from "@/lib/types";
import { ArtPicker } from "./ArtPicker";
import { DeckPreview } from "./DeckPreview";
import { IconButton, ReviseBox, type DeckAct } from "./DeckRoom";
import { Button, ErrorNote, Section } from "./ui";

type Item = DeckSlide["items"][number];

/** Which fields each layout actually shows in the PDF. */
const FIELDS: Record<DeckLayout, { key: "judul" | "isi" | "durasi"; label: string }[]> = {
  cover: [],
  karya: [],
  kartu: [{ key: "judul", label: "Nama" }, { key: "isi", label: "Isi" }],
  lingkup: [{ key: "judul", label: "Nama" }, { key: "isi", label: "Isi" }],
  timeline: [{ key: "judul", label: "Tahap" }, { key: "durasi", label: "Durasi" }, { key: "isi", label: "Hasil" }],
  poin: [{ key: "isi", label: "Isi" }],
  penutup: [{ key: "isi", label: "Isi" }],
  harga: [{ key: "judul", label: "Nama" }],
};

export function DeckEditor({ row, deck: stored, act, busy }: { row: DeckRow; deck: Deck; act: DeckAct; busy: string | null }) {
  const [saved] = useState(() => withArt(stored));
  const [deck, setDeck] = useState(saved);
  const [file, setFile] = useState<File | null>(null);
  const [making, setMaking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const dirty = deck !== saved;

  // From the saved deck, so the slide doesn't fold up while a price is being typed.
  const openPrices = missingPrices(saved) > 0;

  const open = blockers(deck);
  const gaps = findGaps(deck);
  const change = (next: Deck) => {
    setDeck(next);
    setFile(null);
  };
  const editSlide = (i: number, p: Partial<DeckSlide>) =>
    change({ ...deck, slides: deck.slides.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const editItem = (i: number, n: number, p: Partial<Item>) =>
    editSlide(i, { items: deck.slides[i].items.map((it, j) => (j === n ? { ...it, ...p } : it)) });

  const save = async () => !dirty || act("save", { deck });

  /** On phones the PDF goes through the share sheet, elsewhere it downloads. */
  async function deliver(f: File) {
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f] });
      } catch (e) {
        // The browser wants a fresh tap after a slow request; the button stays ready.
        if ((e as Error).name === "NotAllowedError") setFile(f);
        else if ((e as Error).name !== "AbortError") throw e;
      }
      return;
    }
    const url = URL.createObjectURL(f);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function download() {
    setErr(null);
    setMaking(true);
    try {
      if (file) return await deliver(file);
      const res = await fetch(`/api/deck/${row.id}/pdf`);
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "PDF gagal dibuat");
      const name = deck.judul.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "deck";
      await deliver(new File([await res.blob()], `${name}.pdf`, { type: "application/pdf" }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setMaking(false);
    }
  }

  return (
    <fieldset disabled={busy !== null} className="min-w-0">
      <Section title="Pratinjau">
        <DeckPreview id={row.id} version={row.updated_at} count={saved.slides.length} />
      </Section>

      {open.length > 0 && (
        <Section title={`Lengkapi dulu (${open.length})`}>
          <div className="card space-y-3 p-4">
            {gaps.map((g) => (
              <GapInput key={g.label} label={g.label} count={g.count} onFill={(v) => change(fillGap(deck, g.label, v))} />
            ))}
            {missingPrices(deck) > 0 && <p className="text-sm text-ink-2">Isi harga di slide Harga di bawah.</p>}
          </div>
        </Section>
      )}

      <Section title="Isi slide">
        <div className="card mb-2 space-y-3 p-4">
          <Field label="Nama deck dan file PDF" value={deck.judul} onChange={(judul) => change({ ...deck, judul })} />
          <Field label="Klien" value={deck.klien} onChange={(klien) => change({ ...deck, klien })} />
          <Field label="Tanggal" value={deck.tanggal} onChange={(tanggal) => change({ ...deck, tanggal })} />
        </div>
        <ol className="space-y-2">
          {deck.slides.map((s, i) => {
            const todo = blockers({ ...deck, klien: "", tanggal: "", judul: "", slides: [s] }).length;
            return (
              <li key={i}>
                <details className="card" open={openPrices && s.layout === "harga" ? true : undefined}>
                  <summary className="flex cursor-pointer items-center gap-3 px-4 py-3.5">
                    <span className="font-mono text-xs text-mute">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{s.judul}</span>
                    {todo > 0 && <span className="rounded-full bg-sun/30 px-2 py-0.5 text-xs">{todo} kosong</span>}
                    <span className="text-xs text-mute">{DECK_LAYOUT_LABEL[s.layout]}</span>
                  </summary>
                  <div className="space-y-3 border-t border-line p-4">
                    <Field label="Judul" value={s.judul} onChange={(judul) => editSlide(i, { judul })} />
                    {s.layout !== "kartu" && (
                      <ArtPicker value={s.ilustrasi ?? "kosong"} onChange={(ilustrasi) => editSlide(i, { ilustrasi })} />
                    )}
                    {s.layout === "poin" && <PanelEditor value={s.panel} onChange={(panel) => editSlide(i, { panel })} />}
                    {s.layout === "karya" && (
                      <div className="space-y-1">
                        {Object.entries(PORTFOLIO).map(([id, p]) => (
                          <label key={id} className="flex items-center gap-3 py-1.5 text-sm">
                            <input
                              type="checkbox"
                              className="size-5 accent-ink"
                              checked={s.karya.includes(id)}
                              onChange={(e) => editSlide(i, { karya: e.target.checked ? [...s.karya, id] : s.karya.filter((k) => k !== id) })}
                            />
                            {p.name}
                          </label>
                        ))}
                      </div>
                    )}
                    {s.items.map((it, n) => (
                      <div key={n} className="flex items-start gap-1 rounded-xl bg-paper p-3">
                        <div className="min-w-0 flex-1 space-y-2">
                          {FIELDS[s.layout].map((f) => (
                            <Field key={f.key} label={f.label} value={it[f.key]} onChange={(v) => editItem(i, n, { [f.key]: v })} />
                          ))}
                          {s.layout === "kartu" && (
                            <ArtPicker value={it.ilustrasi ?? "kosong"} onChange={(ilustrasi) => editItem(i, n, { ilustrasi })} />
                          )}
                          {s.layout === "harga" && <PriceField value={it.harga} onChange={(harga) => editItem(i, n, { harga })} />}
                        </div>
                        {s.items.length > 1 && (
                          <IconButton label={`Hapus baris ${n + 1}`} onClick={() => editSlide(i, { items: s.items.filter((_, j) => j !== n) })}>
                            <Trash2 size={16} />
                          </IconButton>
                        )}
                      </div>
                    ))}
                    {FIELDS[s.layout].length > 0 && s.items.length < 6 && (
                      <Button
                        variant="ghost"
                        className="w-full"
                        onClick={() => editSlide(i, { items: [...s.items, { judul: "", isi: "", durasi: "", harga: null }] })}
                      >
                        <Plus size={16} /> Tambah baris
                      </Button>
                    )}
                    {(s.layout === "cover" || s.layout === "harga") && (
                      <Field label={s.layout === "cover" ? "Penjelasan" : "Catatan"} value={s.sub} onChange={(sub) => editSlide(i, { sub })} />
                    )}
                    {deck.slides.length > 1 && (
                      <Button variant="danger" className="w-full" onClick={() => change({ ...deck, slides: deck.slides.filter((_, j) => j !== i) })}>
                        Hapus slide
                      </Button>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </Section>

      <ReviseBox
        act={act}
        busy={busy}
        before={save}
        placeholder="Mis. buat slide solusi lebih fokus ke reservasi."
        hint="Perubahanmu disimpan dulu, lalu Deka mengubah bagian yang kamu minta."
      />

      <div className="sticky bottom-20 z-30 mt-6 md:bottom-4">
        <div className="card p-3 shadow-xl">
          {err && (
            <div className="mb-2" role="alert">
              <ErrorNote>{err}</ErrorNote>
            </div>
          )}
          {dirty ? (
            <Button className="w-full" onClick={save} loading={busy === "save"}>
              Simpan perubahan
            </Button>
          ) : (
            <Button className="w-full" onClick={download} loading={making} disabled={open.length > 0}>
              <Download size={16} />
              {open.length > 0 ? `${open.length} data belum lengkap` : file ? "Ketuk lagi untuk menyimpan" : "Unduh PDF"}
            </Button>
          )}
        </div>
      </div>
    </fieldset>
  );
}

const INPUT = "w-full rounded-lg border border-line bg-white px-3 py-2 text-base outline-none focus:border-ink/40 md:text-sm";

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-xs text-mute">
      {label}
      <textarea
        value={value}
        rows={value.length > 30 ? 2 : 1}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
        className={`${INPUT} mt-1 block text-ink`}
      />
    </label>
  );
}

const PANEL: Record<PanelKind, { label: string; hint: string; start: DeckPanel }> = {
  kosong: { label: "Tanpa panel", hint: "Hanya objek 3D yang ditampilkan.", start: { jenis: "kosong", judul: "", baris: [] } },
  pesan: {
    label: "Pesan masuk",
    hint: "Tulis dengan format Sumber: isi pesan.",
    start: { jenis: "pesan", judul: "", baris: ["WhatsApp: Masih tersedia?", "Email: Minta daftar harga", "Instagram: Bisa pesan online?"] },
  },
  katalog: { label: "Katalog", hint: "Nama produk atau layanan.", start: { jenis: "katalog", judul: "Katalog", baris: ["Produk 1", "Produk 2", "Produk 3"] } },
  tugas: {
    label: "Daftar tugas",
    hint: "Tulis dengan format Tugas: status.",
    start: { jenis: "tugas", judul: "Permintaan", baris: ["Balas permintaan harga: Baru", "Kirim penawaran: Diproses", "Konfirmasi pesanan: Selesai"] },
  },
};

function PanelEditor({ value = PANEL.kosong.start, onChange }: { value?: DeckPanel; onChange: (p: DeckPanel) => void }) {
  return (
    <div className="space-y-2 rounded-xl bg-paper p-3">
      <label className="block text-xs text-mute">
        Panel contoh aplikasi
        <select value={value.jenis} onChange={(e) => onChange(PANEL[e.target.value as PanelKind].start)} className={`${INPUT} mt-1 text-ink`}>
          {PANEL_KINDS.map((k) => (
            <option key={k} value={k}>
              {PANEL[k].label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-mute">{PANEL[value.jenis].hint}</p>
      {(value.jenis === "katalog" || value.jenis === "tugas") && (
        <Field label="Judul panel" value={value.judul} onChange={(judul) => onChange({ ...value, judul })} />
      )}
      {value.jenis !== "kosong" &&
        value.baris.slice(0, 3).map((b, n) => (
          <Field key={n} label={`Baris ${n + 1}`} value={b} onChange={(v) => onChange({ ...value, baris: value.baris.map((x, j) => (j === n ? v : x)) })} />
        ))}
    </div>
  );
}

function PriceField({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <label className="block text-xs text-mute">
      Harga
      <input
        inputMode="numeric"
        value={value === null ? "" : rupiah(value)}
        placeholder="Rp"
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 12);
          onChange(digits ? Number(digits) : null);
        }}
        className={`${INPUT} mt-1 text-ink`}
      />
    </label>
  );
}

/** Applied on "Isi" rather than while typing, because filling a gap removes it from the list. */
function GapInput({ label, count, onFill }: { label: string; count: number; onFill: (v: string) => void }) {
  const [v, setV] = useState("");
  const name = label.slice(1, -1);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onFill(v);
      }}
    >
      <label className="block text-sm">
        <span className="font-medium first-letter:uppercase">{name}</span>
        {count > 1 && <span className="text-mute"> (dipakai di {count} tempat)</span>}
        <span className="mt-1 flex gap-2">
          <input value={v} onChange={(e) => setV(e.target.value)} className={INPUT} />
          <Button type="submit" variant="ghost" disabled={!v.trim()}>
            Isi
          </Button>
        </span>
      </label>
    </form>
  );
}
