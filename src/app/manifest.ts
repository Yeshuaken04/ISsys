import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IS SYSTEM Attendance",
    short_name: "IS SYSTEM",
    description:
      "AVEN Baybayin Cove Resort — offline-first worker attendance with 150m cove geofence and fair shifts.",
    start_url: "/m",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#EFE3CC",
    theme_color: "#0B2A3A",
    categories: ["productivity", "business"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
