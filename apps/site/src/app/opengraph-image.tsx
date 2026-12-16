import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** The picture shown when a link to the site is shared. */
export const alt = "GetPhysical: run your venue, find your people.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const emblem = await readFile(join(process.cwd(), "public/brand/getphysical-emblem.png"));
  const emblemSrc = `data:image/png;base64,${emblem.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        backgroundColor: "#0c0c0f",
        backgroundImage: "radial-gradient(circle at 85% 15%, rgba(252,1,205,0.45), rgba(12,12,15,0) 55%)",
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <img src={emblemSrc} width={150} height={83} alt="" />
        <div style={{ fontSize: 40, fontWeight: 700 }}>GetPhysical</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 92, fontWeight: 800, letterSpacing: -3, lineHeight: 1.02 }}>Run your venue.</div>
        <div
          style={{
            fontSize: 92,
            fontWeight: 800,
            letterSpacing: -3,
            lineHeight: 1.02,
            backgroundImage: "linear-gradient(100deg, #fc8364, #fb437f 45%, #fc01cd)",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          Find your people.
        </div>
        <div style={{ marginTop: 28, fontSize: 30, color: "#a9adb8" }}>
          Software for the places people train, and the app that gets their members through the door.
        </div>
      </div>
    </div>,
    size,
  );
}
