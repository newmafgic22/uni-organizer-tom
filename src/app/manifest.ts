import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Uni-Organizer Tom",
    short_name: "Uni",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f9",
    theme_color: "#6366f1",
    lang: "de",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
