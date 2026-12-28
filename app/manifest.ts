import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pixeldew Office",
    short_name: "Pixeldew Office",
    description: "Kantor agent AI Pixeldew: konten harian dan brainstorming project.",
    start_url: "/",
    display: "standalone",
    background_color: "#080012",
    theme_color: "#080012",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
