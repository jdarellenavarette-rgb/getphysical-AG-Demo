import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GetPhysical",
    short_name: "GetPhysical",
    description: "Software for the places people train, and the app that gets their members through the door.",
    start_url: "/",
    display: "browser",
    background_color: "#0c0c0f",
    theme_color: "#0c0c0f",
    icons: [
      { src: "/icon.png", sizes: "256x256", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
