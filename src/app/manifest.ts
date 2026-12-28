import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TurfCraft Power Equipment",
    short_name: "TurfCraft",
    description:
      "Commercial & residential new and certified used lawn mowers, 14 engine brands, genuine OEM parts, and mower salvage yard.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F9F7",
    theme_color: "#1B4332",
    icons: [
      {
        src: "/images/turfcraft-favicon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
