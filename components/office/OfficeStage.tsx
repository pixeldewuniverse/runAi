"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AGENT_MAP, AGENTS, ROOMS, type AgentId, type RoomId } from "@/lib/agents";
import type { AgentState, AgentStatusRow } from "@/lib/types";
import { OfficeFloor } from "../OfficeFloor";
import type { OfficeScene, ScreenPoint } from "./scene";

const STATE: Record<AgentState, string> = { idle: "Santai", working: "Bekerja", waiting: "Menunggumu", error: "Bermasalah" };

/** Puts each tag above its agent, front to back, nudging it up when it would cover another tag. */
function placeTags(tags: Map<AgentId, HTMLElement>, at: (id: AgentId) => ScreenPoint) {
  const items = [...tags].map(([id, el]) => ({ el, shown: el.dataset.show === "true", w: el.offsetWidth, h: el.offsetHeight, ...at(id) }));
  const placed: { left: number; right: number; top: number }[] = [];
  const width = items[0]?.el.parentElement?.clientWidth ?? 0;
  items.sort((a, b) => b.y - a.y);
  for (const { el, shown, w, h, x, y, visible } of items) {
    const left = Math.min(Math.max(x - w / 2, 6), width - w - 6);
    let top = y - h;
    if (shown && visible) {
      for (const p of placed) if (left < p.right + 4 && left + w > p.left - 4 && top + h > p.top - 4) top = Math.min(top, p.top - h - 4);
      // A little overlap beats a tag that floats away from its agent.
      if (y - h - top > 70) top = y - h;
      top = Math.max(top, 6);
      placed.push({ left, right: left + w, top });
    }
    el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    el.style.visibility = visible ? "visible" : "hidden";
  }
}

/** 3D office with name tags on top. Falls back to the flat floor plan without WebGL. */
export function OfficeStage({ agents, follow = null }: { agents: AgentStatusRow[]; follow?: AgentId | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef(new Map<AgentId, HTMLElement>());
  const scene = useRef<OfficeScene | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "flat">("loading");
  const [room, setRoom] = useState<RoomId | null>(null);
  const [picked, setPicked] = useState<AgentId | null>(null);

  // Move the camera whenever the followed agent changes; between changes the user can look elsewhere.
  const [followed, setFollowed] = useState(follow);
  if (follow !== followed) {
    setFollowed(follow);
    setPicked(follow);
    if (follow) setRoom(null);
  }

  useEffect(() => {
    let gone = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./scene")
      .then(({ OfficeScene }) => {
        if (gone || !canvas.current) return;
        scene.current = new OfficeScene(
          canvas.current,
          {
            onPick: (id) => {
              setPicked(id);
              if (id) setRoom(null);
            },
            onFrame: (at) => placeTags(tags.current, at),
          },
          still,
        );
        setStatus("ready");
      })
      .catch(() => !gone && setStatus("flat"));
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.setAgents(agents), [agents, status]);
  useEffect(() => scene.current?.setFocus(picked ?? room), [picked, room, status]);

  if (status === "flat") return <OfficeFloor agents={agents} />;

  const info = picked && agents.find((a) => a.id === picked);
  const count = (id: RoomId) => agents.filter((a) => a.room === id).length;

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-[24px] border border-line bg-[radial-gradient(80%_60%_at_50%_45%,#2a1552_0%,#12082a_55%,#080012_100%)] sm:aspect-[16/11]">
        <canvas
          ref={canvas}
          className={`absolute inset-0 size-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing ${status === "ready" ? "" : "opacity-0"}`}
          role="img"
          aria-label="Kantor 3D. Status setiap agent juga tersedia di daftar tim di bawah."
        />
        {status === "loading" && <p className="absolute inset-0 grid place-items-center text-sm text-mute">Membuka kantor</p>}

        {/* Name tags follow the bots; hidden from screen readers because the team list repeats them. */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {agents.map((a) => {
            const active = a.state !== "idle";
            const show = active || picked === a.id || (room !== null && a.room === room);
            return (
              <span
                key={a.id}
                data-show={show}
                ref={(el) => {
                  if (el) tags.current.set(a.id, el);
                  else tags.current.delete(a.id);
                }}
                className={`absolute left-0 top-0 w-max max-w-[150px] rounded-xl border px-2.5 py-1.5 text-xs leading-tight transition-opacity ${show && status === "ready" ? "" : "opacity-0"} ${
                  a.state === "error"
                    ? "z-20 border-danger/60 bg-[#2b0f22]/90"
                    : a.state === "waiting"
                      ? "z-20 border-sun/70 bg-[#2b0a33]/90"
                      : active
                        ? "z-10 border-white/20 bg-[#140b2a]/85"
                        : "border-white/10 bg-[#140b2a]/70"
                }`}
              >
                <b className="font-semibold">{AGENT_MAP[a.id].name}</b>
                {active && a.task && <span className={`line-clamp-2 text-ink-2 ${room || picked === a.id ? "" : "max-sm:hidden"}`}>{a.task}</span>}
              </span>
            );
          })}
        </div>

        {info && (
          <div className="absolute inset-x-3 bottom-3 flex items-start gap-3 rounded-2xl border border-white/15 bg-[#140b2a]/90 p-3.5 backdrop-blur-md sm:left-auto sm:w-80">
            <span className="mt-1 size-3 shrink-0" style={{ background: AGENT_MAP[info.id].color }} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {AGENT_MAP[info.id].name} <span className="font-normal text-mute">{AGENT_MAP[info.id].role}</span>
              </p>
              <p className="mt-0.5 text-sm text-ink-2">{info.task ?? STATE[info.state]}</p>
            </div>
            <button type="button" onClick={() => setPicked(null)} aria-label="Tutup" className="-m-1.5 grid size-9 shrink-0 place-items-center rounded-full hover:bg-white/10">
              <X size={18} />
            </button>
          </div>
        )}
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Lihat ruangan">
        {[{ id: null, label: "Semua" }, ...ROOMS].map((r) => {
          const on = !picked && room === r.id;
          return (
            <button
              key={r.label}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setRoom(r.id);
                setPicked(null);
              }}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-medium transition ${on ? "border-ink bg-ink text-paper" : "border-line bg-paper-2 text-ink-2 hover:text-ink"}`}
            >
              {r.label}
              {r.id && <span className="ml-1.5 opacity-60">{count(r.id)}</span>}
            </button>
          );
        })}
      </div>

      <details className="mt-1 text-sm">
        <summary className="cursor-pointer py-2.5 text-mute">Daftar tim ({AGENTS.length})</summary>
        <ul className="card grid sm:grid-cols-2">
          {agents.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setPicked(a.id)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-paper"
              >
                <span className="size-2.5 shrink-0" style={{ background: AGENT_MAP[a.id].color }} />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{AGENT_MAP[a.id].name}</span> <span className="text-mute">{AGENT_MAP[a.id].role}</span>
                </span>
                <span className={a.state === "idle" ? "text-mute" : a.state === "working" ? "text-dew" : a.state === "waiting" ? "text-sun" : "text-danger"}>
                  {STATE[a.state]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
