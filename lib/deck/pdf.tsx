import "server-only";
import path from "node:path";
import { Circle, Defs, Document, Font, Image, Page, RadialGradient, renderToBuffer, Stop, Svg, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { Deck, DeckPanel, DeckSlide } from "../schemas";
import { artFile, withArt, type ArtId } from "./art";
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

const PLUM = "#6a35a8";

/** Soft light behind illustrations. Centers are in slide coordinates. */
function Glow({ lights }: { lights: { x: number; y: number; r: number; color: string; a?: number }[] }) {
  return (
    <Svg fixed width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", top: 0, left: 0 }}>
      <Defs>
        {lights.map((l, i) => (
          <RadialGradient key={i} id={`glow${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={l.color} stopOpacity={l.a ?? 0.4} />
            <Stop offset="45%" stopColor={l.color} stopOpacity={(l.a ?? 0.4) * 0.4} />
            <Stop offset="100%" stopColor={l.color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {lights.map((l, i) => (
        <Circle key={i} cx={l.x} cy={l.y} r={l.r} fill={`url(#glow${i})`} />
      ))}
    </Svg>
  );
}

function Art({ id, size, style }: { id: ArtId | undefined; size: number; style?: Style }) {
  if (!id || id === "kosong") return null;
  // react-pdf's Image has no alt text; the picture only repeats what the slide says.
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image src={path.join(process.cwd(), "public", artFile(id, size > 110 ? "large" : "small"))} style={{ width: size, height: size, ...style }} />;
}

const GLASS: Style = { backgroundColor: "#ffffff17", border: "1 solid #ffffff30" };
const TINTS = [b.mint, b.cyan, b.magenta];

/** Example app screen for "poin" slides, with the 3D object resting on its corner. */
function Panel({ panel, art }: { panel: DeckPanel; art: ArtId | undefined }) {
  const rows = panel.baris.filter((r) => r.trim()).slice(0, 3);
  const pair = (r: string) => {
    const at = r.indexOf(":");
    return at < 0 ? [r, ""] : [r.slice(0, at).trim(), r.slice(at + 1).trim()];
  };
  const small: Style = { fontSize: 13, color: "#c9c0d6" };
  const corner = <Art id={art} size={104} style={{ position: "absolute", right: -34, top: -46 }} />;

  if (panel.jenis === "pesan") {
    return (
      <View style={{ height: 210, width: 330 }}>
        {rows.map((r, i) => (
          <View key={i} style={{ ...GLASS, position: "absolute", top: i * 72, left: i * 22, width: 270, height: 62, borderRadius: 20, flexDirection: "row", alignItems: "center", paddingHorizontal: 13, gap: 12 }}>
            <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: TINTS[i] }} />
            <View style={{ flex: 1 }}>
              <T style={{ fontSize: 16, fontWeight: 600, marginBottom: 2 }}>{pair(r)[0]}</T>
              <T style={{ ...small, maxLines: 1, textOverflow: "ellipsis" }}>{pair(r)[1]}</T>
            </View>
          </View>
        ))}
        <Art id={art} size={104} style={{ position: "absolute", right: -30, top: -44 }} />
      </View>
    );
  }
  return (
    <View style={{ ...GLASS, width: 330, height: 206, borderRadius: 24, padding: 18 }}>
      <T style={{ fontSize: 18, fontWeight: 700, marginBottom: 14, maxLines: 1 }}>{panel.judul}</T>
      {panel.jenis === "katalog" ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          {rows.map((r, i) => (
            <View key={i} style={{ width: 91 }}>
              <View style={{ height: 88, borderRadius: 14, backgroundColor: "#ffffff14", border: `1 solid ${TINTS[i]}`, alignItems: "center", justifyContent: "center" }}>
                <Art id={art} size={66} />
              </View>
              <T style={{ fontSize: 13, fontWeight: 600, marginTop: 8, maxLines: 2 }}>{r}</T>
            </View>
          ))}
        </View>
      ) : (
        <>
          {rows.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", height: 44, borderTop: "1 solid #ffffff22" }}>
              <T style={{ fontSize: 14, flex: 1, paddingRight: 8, maxLines: 2 }}>{pair(r)[0]}</T>
              {pair(r)[1] ? (
                <View style={{ backgroundColor: TINTS[(i + 2) % 3], borderRadius: 10, paddingHorizontal: 9, paddingTop: 5, paddingBottom: 3 }}>
                  <Text style={{ fontSize: 12, fontWeight: 600, color: (i + 2) % 3 === 2 ? b.text : b.bg }}>{pair(r)[1]}</Text>
                </View>
              ) : null}
            </View>
          ))}
          {corner}
        </>
      )}
    </View>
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
      {/* On full slides it floats beside the title, so it doesn't push the text smaller. */}
      <Art id={s.ilustrasi} size={rows <= 3 ? 170 : rows === 4 ? 104 : 84} style={rows > 4 ? { position: "absolute", right: 0, top: -8 } : {}} />
    </View>
  );

  switch (s.layout) {
    case "cover":
      return (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <Text style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.6 }}>{b.name}</Text>
          <View>
            <T style={{ fontSize: 66 * k, fontWeight: 700, lineHeight: 1, letterSpacing: -2, width: 545 }}>{s.judul}</T>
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
                  minHeight: compact ? 128 * k : 230 * k,
                  padding: 22 * k,
                  ...GLASS,
                  borderRadius: 24,
                  flexDirection: compact ? "row" : "column",
                  alignItems: compact ? "center" : "stretch",
                  gap: compact ? 18 : 14 * k,
                }}
              >
                <Art id={it.ilustrasi} size={(compact ? 72 : 92) * k} />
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
            {s.panel && s.panel.jenis !== "kosong" && s.panel.baris.length ? (
              <Panel panel={s.panel} art={s.ilustrasi} />
            ) : (
              <Art id={s.ilustrasi} size={250} />
            )}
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
          {header(4)}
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

const corner = [{ x: 830, y: 110, r: 230, color: PLUM, a: 0.55 }];
const LIGHTS: Record<DeckSlide["layout"], Parameters<typeof Glow>[0]["lights"]> = {
  cover: [
    { x: 740, y: 270, r: 330, color: PLUM, a: 0.7 },
    { x: 930, y: 470, r: 210, color: b.magenta, a: 0.3 },
    { x: 600, y: 90, r: 190, color: b.cyan, a: 0.2 },
  ],
  penutup: [
    { x: 740, y: 270, r: 330, color: PLUM, a: 0.7 },
    { x: 930, y: 90, r: 210, color: b.cyan, a: 0.25 },
  ],
  poin: [
    { x: 130, y: 330, r: 220, color: b.cyan, a: 0.3 },
    { x: 330, y: 430, r: 210, color: b.magenta, a: 0.3 },
  ],
  kartu: [
    { x: 240, y: 340, r: 300, color: PLUM, a: 0.6 },
    { x: 760, y: 420, r: 280, color: b.cyan, a: 0.22 },
  ],
  lingkup: corner,
  karya: corner,
  timeline: corner,
  harga: corner,
};

type Numbered = { s: DeckSlide; n: number; k: number };

async function render(deck: Deck, slides: Numbered[], draft: boolean) {
  const pdf = await renderToBuffer(
    <Document title={deck.judul} author="Pixeldew" language="id">
      {slides.map(({ s, n, k }) => {
        const bookend = s.layout === "cover" || s.layout === "penutup";
        const hasArt = s.layout === "kartu" || s.ilustrasi !== "kosong";
        return (
          <Page
            key={n}
            size={[W, H]}
            style={{ backgroundColor: b.bg, color: b.text, fontFamily: "Spartan", padding: M, paddingBottom: bookend ? M : 76 }}
          >
            {hasArt && <Glow lights={LIGHTS[s.layout]} />}
            {bookend && <Art id={s.ilustrasi} size={330} style={{ position: "absolute", right: 24, top: 110 }} />}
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
