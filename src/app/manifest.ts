import type { MetadataRoute } from "next";

/** מאפשר להוסיף את האתר למסך הבית ולפתוח אותו כמו אפליקציה */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "מרכז המשחקים של הליגה", short_name: "הליגה", lang: "he", dir: "rtl", start_url: "/", display: "standalone",
    background_color: "#dff1ff", theme_color: "#ffd02e", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/apple-icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
