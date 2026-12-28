import type { DeckLayout } from "./schemas";
import type { BrainstormRow, ContentStatus, DeckStatus, EventRow } from "./types";

export const CONTENT_STATUS: Record<ContentStatus, { label: string; tone: "work" | "you" | "done" | "bad" }> = {
  researching: { label: "Riset tren", tone: "work" },
  awaiting_pick: { label: "Pilih ide", tone: "you" },
  scripting: { label: "Menulis script", tone: "work" },
  awaiting_script: { label: "Review script", tone: "you" },
  rendering: { label: "Produksi video", tone: "work" },
  awaiting_final: { label: "Review video", tone: "you" },
  ready: { label: "Siap posting", tone: "done" },
  published: { label: "Sudah diposting", tone: "done" },
  rejected: { label: "Dibatalkan", tone: "bad" },
  failed: { label: "Gagal", tone: "bad" },
};

export const BRAINSTORM_STATUS: Record<BrainstormRow["status"], { label: string; tone: "work" | "you" | "done" | "bad" }> = {
  running: { label: "Tim berdiskusi", tone: "work" },
  awaiting_user: { label: "Brief siap", tone: "you" },
  done: { label: "Selesai", tone: "done" },
  failed: { label: "Gagal", tone: "bad" },
};

export const DECK_STATUS: Record<DeckStatus, { label: string; tone: "work" | "you" | "done" | "bad" }> = {
  outlining: { label: "Menyusun outline", tone: "work" },
  awaiting_outline: { label: "Cek outline", tone: "you" },
  writing: { label: "Menulis slide", tone: "work" },
  ready: { label: "Siap", tone: "done" },
  failed: { label: "Gagal", tone: "bad" },
};

/** Page an event or notification points to. */
export const refHref = (type: EventRow["ref_type"], id: string) => `/${type ?? "content"}/${id}`;

export const TONE_CLASS = {
  work: "bg-violet/15 text-violet",
  you: "bg-sun/20 text-sun",
  done: "bg-dew/15 text-dew",
  bad: "bg-danger/12 text-danger",
} as const;

export const STEPS: { key: string; label: string; statuses: ContentStatus[] }[] = [
  { key: "riset", label: "Riset", statuses: ["researching"] },
  { key: "ide", label: "Ide", statuses: ["awaiting_pick"] },
  { key: "script", label: "Script", statuses: ["scripting", "awaiting_script"] },
  { key: "video", label: "Video", statuses: ["rendering", "awaiting_final"] },
  { key: "posting", label: "Posting", statuses: ["ready", "published"] },
];

export const DECK_LAYOUT_LABEL: Record<DeckLayout, string> = {
  cover: "Cover",
  kartu: "Kartu",
  poin: "Poin",
  lingkup: "Lingkup kerja",
  karya: "Karya",
  timeline: "Tahap kerja",
  harga: "Harga",
  penutup: "Penutup",
};
