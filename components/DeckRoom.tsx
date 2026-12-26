"use client";

import { ArrowDown, ArrowLeft, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AGENT_MAP } from "@/lib/agents";
import { api, usePoll } from "@/lib/client";
import { DECK_LAYOUT_LABEL, DECK_STATUS } from "@/lib/labels";
import { DECK_LAYOUTS, type DeckLayout, type DeckOutline } from "@/lib/schemas";
import type { DeckRow } from "@/lib/types";
import { DeckEditor } from "./DeckEditor";
import { Robot } from "./Robot";
import { Button, Chip, ErrorNote, Section } from "./ui";

export type DeckAct = (action: string, extra?: Record<string, unknown>) => Promise<boolean>;

export function DeckRoom({ id }: { id: string }) {
  const { data: row, error, refresh } = usePoll<DeckRow>(`/api/deck/${id}`, 2500);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const act: DeckAct = async (action, extra = {}) => {
    setBusy(action);
    setErr(null);
    try {
      await api(`/api/deck/${id}`, { method: "POST", json: { action, ...extra } });
      await refresh();
      return true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (error && !row) return <ErrorNote>{error}</ErrorNote>;
  if (!row) return <div className="card shimmer h-64" />;
  const working = row.status === "outlining" || row.status === "writing";

  return (
    <div>
      <Link href="/deck" className="mb-3 inline-flex items-center gap-1 py-1 text-sm text-mute hover:text-ink">
        <ArrowLeft size={16} /> Semua deck
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label">{row.kind}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{row.title}</h1>
        </div>
        <Chip tone={DECK_STATUS[row.status].tone}>{DECK_STATUS[row.status].label}</Chip>
      </header>

      {err && (
        <div className="mt-4" role="alert">
          <ErrorNote>{err}</ErrorNote>
        </div>
      )}

      {working && (
        <div className="card mt-5 flex items-center gap-4 p-5" role="status">
          <span className="bot-working">
            <Robot color={AGENT_MAP.deckmaker.color} mood="working" size={44} />
          </span>
          <div>
            <p className="font-medium">Deka sedang {row.status === "outlining" ? "menyusun outline" : "menulis isi slide"}</p>
            <p className="text-sm text-mute">Halaman ini diperbarui sendiri. Kamu boleh menutupnya dulu.</p>
          </div>
        </div>
      )}

      {row.status === "failed" && (
        <div className="mt-5 space-y-3">
          <ErrorNote>{row.error}</ErrorNote>
          <Button onClick={() => act("retry")} loading={busy === "retry"}>
            <RotateCcw size={16} /> Coba lagi
          </Button>
        </div>
      )}

      {row.status === "awaiting_outline" && row.outline && (
        <OutlineEditor key={row.updated_at} initial={row.outline} act={act} busy={busy} />
      )}
      {row.status === "ready" && row.deck && <DeckEditor key={row.updated_at} row={row} deck={row.deck} act={act} busy={busy} />}

      <details className="mt-6 text-sm">
        <summary className="cursor-pointer py-2 text-mute">Lihat brief</summary>
        <p className="card mt-1 whitespace-pre-wrap p-4">{row.brief}</p>
      </details>
    </div>
  );
}

function OutlineEditor({ initial, act, busy }: { initial: DeckOutline; act: DeckAct; busy: string | null }) {
  const [slides, setSlides] = useState(() => initial.slides.map((s, i) => ({ ...s, key: i })));
  const [nextKey, setNextKey] = useState(initial.slides.length);

  const edit = (i: number, p: Partial<DeckOutline["slides"][number]>) =>
    setSlides((all) => all.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const move = (i: number, by: number) =>
    setSlides((all) => {
      const next = [...all];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  function add() {
    // New slides go before the closing slide.
    const at = slides.at(-1)?.layout === "penutup" ? slides.length - 1 : slides.length;
    setSlides(slides.toSpliced(at, 0, { layout: "poin", pesan: "", key: nextKey }));
    setNextKey(nextKey + 1);
  }

  return (
    <fieldset disabled={busy !== null} className="min-w-0">
      <p className="mt-4 text-sm text-ink-2">Cek alur ceritanya dulu. Isi slide baru ditulis setelah kamu setuju.</p>
      {initial.pertanyaan.length > 0 && (
        <div className="mt-4 rounded-2xl bg-sun/20 px-4 py-3 text-sm">
          <p className="font-medium">Belum ada di brief</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {initial.pertanyaan.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
          <p className="mt-1.5 text-ink-2">Jawab lewat kolom revisi di bawah, atau isi nanti di slide.</p>
        </div>
      )}

      <Section title={`Outline, ${slides.length} slide`}>
        <ol className="space-y-2">
          {slides.map((s, i) => (
            <li key={s.key} className="card p-3">
              <div className="flex items-center gap-1">
                <span className="w-6 text-center font-mono text-xs text-mute">{i + 1}</span>
                <select
                  aria-label={`Layout slide ${i + 1}`}
                  value={s.layout}
                  onChange={(e) => edit(i, { layout: e.target.value as DeckLayout })}
                  className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-2 py-2 text-base md:text-sm"
                >
                  {DECK_LAYOUTS.map((l) => (
                    <option key={l} value={l}>
                      {DECK_LAYOUT_LABEL[l]}
                    </option>
                  ))}
                </select>
                <IconButton label={`Naikkan slide ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={17} />
                </IconButton>
                <IconButton label={`Turunkan slide ${i + 1}`} disabled={i === slides.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={17} />
                </IconButton>
                <IconButton label={`Hapus slide ${i + 1}`} disabled={slides.length <= 1} onClick={() => setSlides(slides.filter((_, j) => j !== i))}>
                  <Trash2 size={17} />
                </IconButton>
              </div>
              <textarea
                aria-label={`Pesan slide ${i + 1}`}
                value={s.pesan}
                onChange={(e) => edit(i, { pesan: e.target.value })}
                rows={2}
                className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2 text-base outline-none focus:border-ink/40 md:text-sm"
              />
            </li>
          ))}
        </ol>
        {slides.length < 15 && (
          <Button variant="ghost" className="mt-2 w-full" onClick={add}>
            <Plus size={16} /> Tambah slide
          </Button>
        )}
      </Section>

      <Button
        className="mt-4 w-full"
        loading={busy === "approve"}
        disabled={slides.some((s) => !s.pesan.trim())}
        onClick={() => act("approve", { outline: { ...initial, slides: slides.map(({ layout, pesan }) => ({ layout, pesan })) } })}
      >
        Setujui dan tulis slide
      </Button>
      <ReviseBox act={act} busy={busy} placeholder="Mis. gabungkan slide 3 dan 4. Durasi desain 1 minggu." hint="Outline disusun ulang oleh Deka. Perubahan manualmu di atas tidak ikut." />
    </fieldset>
  );
}

export function IconButton({ label, children, ...rest }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} type="button" aria-label={label} className="grid size-10 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-paper-2 disabled:opacity-25">
      {children}
    </button>
  );
}

export function ReviseBox({ act, busy, placeholder, hint, before }: { act: DeckAct; busy: string | null; placeholder: string; hint: string; before?: () => Promise<boolean> }) {
  const [note, setNote] = useState("");
  return (
    <Section title="Minta Deka merevisi">
      <div className="card p-3">
        <textarea
          aria-label="Catatan revisi"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder={placeholder}
          className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-base outline-none focus:border-ink/40 md:text-sm"
        />
        <p className="mt-1.5 text-xs text-mute">{hint}</p>
        <Button
          variant="ghost"
          className="mt-2 w-full"
          disabled={note.trim().length < 3}
          loading={busy === "revise"}
          onClick={async () => {
            if (before && !(await before())) return;
            await act("revise", { note });
          }}
        >
          Kirim revisi
        </Button>
      </div>
    </Section>
  );
}
