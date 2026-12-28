/** Official PixelDew Monogram P (brand guideline v1.1). Don't redraw; the shape comes from the brand SVG. */
export function Logo({ size = 32, color = "#1ddd78" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="2 5 120 120" role="img" aria-label="PixelDew">
      <path
        fill={color}
        fillRule="evenodd"
        d="M24 14 H68 A32 32 0 0 1 68 78 H46 V94 H24 Z M66 26 C66 26 74.4 36.4 77.6 44.4 A12 12 0 1 1 54.4 44.4 C57.6 36.4 66 26 66 26 Z"
      />
      <rect x="28" y="100" width="14" height="14" fill={color} />
    </svg>
  );
}
