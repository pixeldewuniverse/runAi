import "server-only";
import path from "node:path";
import { Document, Font, Page, Rect, renderToBuffer, Svg, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { ReactNode } from "react";
import type { Deck, DeckSlide } from "../schemas";
import { ART_GRID, artPixels, withArt, type ArtId } from "./art";
import { GAP, rupiah } from "./gaps";
import { DECK_BRAND as b, PORTFOLIO } from "./portfolio";

const font = (name: string) => path.join(process.cwd(), "assets/fonts", `${name}.woff`);
Font.register({
  family: "Spartan",
  fonts: ([400, 600, 700] as const).map((w) => ({ src: font(`league-spartan-latin-${w}-normal`), fontWeight: w })),
});
Font.register({ family: "Pixel", src: font("press-start-2p-latin-400-normal") });
Font.registerHyphenationCallback((word) => [word]);

const W = 960;
const H = 540;
const M = 56;

/** Text with unfilled [gaps] in cyan. */
function T({ children, style }: { children: string; style?: Style }) {
  const parts = children.split(new RegExp(`(${GAP.source})`));
  return (
    <Text style={style}>
      {parts.map((p, i) => (i % 2 ? <Text key={i} style={{ color: b.cyan }}>{p}</Text> : p))}
    </Text>
  );
}

const COLS = 12;
const ROWS = 17;
const CELL = 24;

/** Falling pixels: dense at the top, thinning out. Same seed = same picture. */
function pixelCells(seed: number, rows: number) {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cells: ReactNode[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const on = next();
      const c = next();
      if (on > Math.pow(1 - y / rows, 1.7) * (0.35 + (0.65 * x) / COLS)) continue;
      const fill = c < 0.62 ? b.line : c < 0.84 ? b.mint : c < 0.94 ? b.cyan : b.magenta;
      cells.push(<Rect key={`${x}-${y}`} x={x * CELL} y={y * CELL} width={CELL - 2} height={CELL - 2} fill={fill} />);
    }
  }
  return cells;
}

function Pixels({ seed, rows }: { seed: number; rows: number }) {
  return (
    <Svg width={COLS * CELL} height={rows * CELL} style={{ position: "absolute", top: 0, right: 0 }}>
      {pixelCells(seed, rows)}
    </Svg>
  );
}

function Art({ id, size, style }: { id: ArtId | undefined; size: number; style?: Style }) {
  if (!id || id === "kosong") return null;
  const cell = size / ART_GRID;
  // Visible pixels at large sizes; solid shapes (slightly overlapping, so no seams) at small ones.
  const dot = cell * (size >= 200 ? 0.92 : 1.04);
  return (
    <Svg width={size} height={size} style={style}>
      {artPixels(id).map((p) => (
        <Rect key={`${p.x}-${p.y}`} x={p.x * cell} y={p.y * cell} width={dot} height={dot} fill={p.fill} />
      ))}
    </Svg>
  );
}

/** `k` scales the text down when a slide has more content than fits. */
function Body({ s, deck, k }: { s: DeckSlide; deck: Deck; k: number }) {
  const body: Style = { fontSize: 18 * k, lineHeight: 1.35, color: b.mute };
  const line = `1 solid ${b.line}`;
  const title = (width: number) => (
    <T style={{ fontSize: 38 * k, fontWeight: 600, lineHeight: 1.08, letterSpacing: -0.8, width }}>{s.judul}</T>
  );

  /** Title with the illustration at the top right; bigger when the slide has room for it. */
  const header = (rows: number) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {title(700)}
      <Art id={s.ilustrasi} size={rows <= 3 ? 136 : rows === 4 ? 84 : 60} />
    </View>
  );

  switch (s.layout) {
    case "cover":
      return (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <Text style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.6 }}>{b.name}</Text>
          <View>
            <T style={{ fontSize: 66 * k, fontWeight: 700, lineHeight: 1, letterSpacing: -2, width: 570 }}>{s.judul}</T>
            <T style={{ ...body, fontSize: 20 * k, width: 500, marginTop: 20 }}>{s.sub}</T>
          </View>
          <View style={{ flexDirection: "row", gap: 48 }}>
            <T style={{ fontSize: 16 }}>{`Untuk ${deck.klien}`}</T>
            <T style={{ fontSize: 16, color: b.mute }}>{deck.tanggal}</T>
          </View>
        </View>
      );
    case "kartu": {
      const compact = s.items.length > 3;
      return (
        <>
          {title(800)}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: "auto", paddingTop: 16 }}>
            {s.items.map((it, i) => (
              <View
                key={i}
                wrap={false}
                style={{
                  width: s.items.length === 3 ? 272 : 416,
                  minHeight: compact ? 128 * k : 200 * k,
                  padding: 24 * k,
                  backgroundColor: b.card,
                  border: line,
                  borderRadius: 24,
                  flexDirection: compact ? "row" : "column",
                  gap: compact ? 20 : 18 * k,
                }}
              >
                <Art id={it.ilustrasi} size={(compact ? 48 : 64) * k} />
                <View style={compact ? { flex: 1 } : {}}>
                  <T style={{ fontSize: 23 * k, fontWeight: 600, marginBottom: 8 }}>{it.judul}</T>
                  <T style={body}>{it.isi}</T>
                </View>
              </View>
            ))}
          </View>
        </>
      );
    }
    case "poin":
      return (
        <View style={{ flexDirection: "row", flex: 1, gap: 56 }}>
          <View style={{ width: 340, justifyContent: "space-between" }}>
            {title(340)}
            <Art id={s.ilustrasi} size={208} />
          </View>
          <View style={{ flex: 1, gap: 30 * k, marginTop: 6 }}>
            {s.items.map((it, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 18 }}>
                <View style={{ width: 10, height: 10, marginTop: 9 * k, backgroundColor: b.mint }} />
                <T style={{ fontSize: 25 * k, lineHeight: 1.3, flex: 1 }}>{it.isi || it.judul}</T>
              </View>
            ))}
          </View>
        </View>
      );
    case "lingkup":
      return (
        <>
          {header(s.items.length)}
          <View style={{ marginTop: "auto", paddingTop: 16 }}>
            {s.items.map((it, i) => (
              <View key={i} style={{ flexDirection: "row", paddingVertical: 14 * k, borderTop: line }}>
                <T style={{ fontSize: 19 * k, fontWeight: 600, width: 260, paddingRight: 16 }}>{it.judul}</T>
                <T style={{ ...body, flex: 1 }}>{it.isi}</T>
              </View>
            ))}
          </View>
        </>
      );
    case "karya":
      return (
        <>
          {header(s.karya.length)}
          <View style={{ marginTop: "auto", borderTop: line }}>
            {s.karya
              .filter((id) => id in PORTFOLIO)
              .map((id) => (
                <View key={id} style={{ flexDirection: "row", alignItems: "center", height: 72 * k, borderBottom: line }}>
                  <Text style={{ fontSize: 30 * k, fontWeight: 600, letterSpacing: -0.6, width: 440 }}>{PORTFOLIO[id].name}</Text>
                  <Text style={body}>{PORTFOLIO[id].kind}</Text>
                </View>
              ))}
          </View>
        </>
      );
    case "timeline":
      return (
        <>
          {header(2)}
          <View style={{ flexDirection: "row", marginTop: "auto", marginBottom: 70 * k, paddingTop: 16 }}>
            {s.items.map((it, i) => (
              <View key={i} style={{ flex: 1 }}>
                <T style={{ fontSize: 16 * k, color: b.mute, marginBottom: 14, paddingRight: 12 }}>{it.durasi || " "}</T>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}>
                  <View style={{ width: 14, height: 14, backgroundColor: b.mint }} />
                  <View style={{ flex: 1, height: 1, backgroundColor: i < s.items.length - 1 ? b.line : b.bg }} />
                </View>
                <T style={{ fontSize: (s.items.length > 4 ? 19 : 23) * k, fontWeight: 600, marginBottom: 8, paddingRight: 12 }}>{it.judul}</T>
                <T style={{ ...body, fontSize: 16 * k, paddingRight: 20 }}>{it.isi}</T>
              </View>
            ))}
          </View>
        </>
      );
    case "harga": {
      const complete = s.items.every((i) => i.harga !== null);
      const total = s.items.reduce((n, i) => n + (i.harga ?? 0), 0);
      return (
        <>
          {header(s.items.length + 1)}
          <View style={{ marginTop: "auto", paddingTop: 16 }}>
            {s.items.map((it, i) => (
              <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 13 * k, borderTop: line }}>
                <T style={{ fontSize: 19 * k, width: 600 }}>{it.judul}</T>
                <T style={{ fontSize: 19 * k }}>{it.harga === null ? "[harga]" : rupiah(it.harga)}</T>
              </View>
            ))}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 18 * k, borderTop: `2 solid ${b.mint}` }}>
              <Text style={{ fontSize: 24 * k, fontWeight: 600 }}>Total</Text>
              <T style={{ fontSize: 34 * k, fontWeight: 700, letterSpacing: -0.8 }}>{complete ? rupiah(total) : "[total]"}</T>
            </View>
            {s.sub ? <T style={{ ...body, fontSize: 16 * k, marginTop: 14 }}>{s.sub}</T> : null}
          </View>
        </>
      );
    }
    case "penutup":
      return (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <T style={{ fontSize: 54 * k, fontWeight: 700, lineHeight: 1.02, letterSpacing: -1.6, width: 540 }}>{s.judul}</T>
          <View style={{ gap: 14 * k }}>
            {s.items.map((it, i) => (
              <View key={i} style={{ flexDirection: "row" }}>
                <Text style={{ fontFamily: "Pixel", fontSize: 12, color: b.mint, width: 36, paddingTop: 4 }}>{i + 1}</Text>
                <T style={{ fontSize: 20 * k, lineHeight: 1.25, width: 520 }}>{it.isi || it.judul}</T>
              </View>
            ))}
          </View>
          <Text style={{ fontSize: 20 }}>{`${b.email}   ${b.site}`}</Text>
        </View>
      );
  }
}

type Numbered = { s: DeckSlide; n: number; k: number };

async function render(deck: Deck, slides: Numbered[], draft: boolean) {
  const pdf = await renderToBuffer(
    <Document title={deck.judul} author="Pixeldew" language="id">
      {slides.map(({ s, n, k }) => {
        const bookend = s.layout === "cover" || s.layout === "penutup";
        const hasArt = s.ilustrasi && s.ilustrasi !== "kosong";
        return (
          <Page
            key={n}
            size={[W, H]}
            style={{ backgroundColor: b.bg, color: b.text, fontFamily: "Spartan", padding: M, paddingBottom: bookend ? M : 76 }}
          >
            {bookend && <Pixels seed={s.layout === "cover" ? 20 : 77} rows={hasArt ? 6 : ROWS} />}
            {bookend && <Art id={s.ilustrasi} size={272} style={{ position: "absolute", right: M, bottom: M }} />}
            <Body s={s} deck={deck} k={k} />
            {!bookend && (
              <View style={{ position: "absolute", left: M, right: M, bottom: 28, flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 14, fontWeight: 600, color: b.mute }}>{draft ? `${b.name} (draf)` : b.name}</Text>
                <Text style={{ fontFamily: "Pixel", fontSize: 9, color: b.mute }}>{String(n)}</Text>
              </View>
            )}
          </Page>
        );
      })}
    </Document>,
  );
  return { pdf, pages: pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0 };
}

/** One slide = one page. Slides that spill over get smaller text; if that isn't enough, say which one. */
export async function renderDeck(input: Deck, draft: boolean): Promise<Buffer> {
  const deck = withArt(input);
  const slides: Numbered[] = deck.slides.map((s, i) => ({ s, n: i + 1, k: 1 }));
  const first = await render(deck, slides, draft);
  if (first.pages === slides.length) return first.pdf;

  for (const slide of slides) {
    for (const k of [1, 0.9, 0.8, 0.7]) {
      slide.k = k;
      if ((await render(deck, [slide], draft)).pages === 1) break;
      if (k === 0.7) throw new Error(`Slide ${slide.n} terlalu penuh. Pendekkan teks atau kurangi isinya.`);
    }
  }
  return (await render(deck, slides, draft)).pdf;
}
