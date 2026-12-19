import { describe, expect, it } from "vitest";
import { attachmentKindOf, fileSizeLabel, safeFileName, splitLinks } from "../src/chat";

describe("chat helpers", () => {
  it("finds links in text, without trailing punctuation", () => {
    expect(splitLinks("Route: https://maps.app/x?id=1. See www.getphysical.fitness!")).toEqual([
      { text: "Route: " },
      { text: "https://maps.app/x?id=1", url: "https://maps.app/x?id=1" },
      { text: ". See " },
      { text: "www.getphysical.fitness", url: "https://www.getphysical.fitness" },
      { text: "!" },
    ]);
    expect(splitLinks("no links here")).toEqual([{ text: "no links here" }]);
  });

  it("names files safely and sizes them", () => {
    expect(safeFileName("My Résumé (final).pdf")).toBe("My_Resume_final_.pdf");
    expect(fileSizeLabel(2_500_000)).toBe("2.4 MB");
    expect(fileSizeLabel(900)).toBe("1 KB");
    expect(attachmentKindOf("image/heic")).toBe("PHOTO");
    expect(attachmentKindOf("video/mp4")).toBe("VIDEO");
    expect(attachmentKindOf("application/pdf")).toBe("FILE");
  });
});
