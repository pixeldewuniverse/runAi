"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorNote } from "./ui";

/** Shows the real PDF pages (drawn with pdf.js), so the preview always matches the download. */
export function DeckPreview({ id, version, count }: { id: string; version: string; count: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "done" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    let close: (() => Promise<void>) | undefined;
    (async () => {
      const res = await fetch(`/api/deck/${id}/pdf?draf=1`, { signal: abort.signal });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Pratinjau gagal dimuat");
      const data = await res.arrayBuffer();
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = pdfjs.getDocument({ data });
      close = () => task.destroy();
      const pdf = await task.promise;
      const pages: HTMLCanvasElement[] = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        if (abort.signal.aborted) return;
        const page = await pdf.getPage(n);
        const viewport = page.getViewport({ scale: 1 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.className = "w-[85%] shrink-0 snap-center rounded-xl sm:w-[60%]";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `Slide ${n}`);
        await page.render({ canvas, viewport }).promise;
        pages.push(canvas);
      }
      if (abort.signal.aborted) return;
      box.current?.replaceChildren(...pages);
      setState("done");
    })().catch((e) => {
      if (abort.signal.aborted) return;
      setError(e instanceof Error ? e.message : String(e));
      setState("error");
    });
    return () => {
      abort.abort();
      void close?.();
    };
  }, [id, version]);

  return (
    <div>
      {state === "error" && <ErrorNote>{error}</ErrorNote>}
      {state === "loading" && <div className="card shimmer aspect-video w-[85%] sm:w-[60%]" aria-label={`Memuat ${count} slide`} role="status" />}
      <div
        ref={box}
        tabIndex={state === "done" ? 0 : -1}
        aria-label="Pratinjau slide"
        className={`-mx-4 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 ${state === "done" ? "flex" : "hidden"}`}
      />
    </div>
  );
}
