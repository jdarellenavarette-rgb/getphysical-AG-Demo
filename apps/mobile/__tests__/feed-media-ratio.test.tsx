/** Feed photos show at their own shape, within Instagram's 4:5 (tall) to 1.91:1 (wide) limits. */
import React from "react";
import { Image, StyleSheet } from "react-native";
import { render, screen, waitFor } from "@testing-library/react-native";
import { PhotoCarousel } from "../src/components/sodia/PhotoCarousel";

const sizes: Record<string, [number, number]> = {
  "https://x/portrait.jpg": [1080, 1350],
  "https://x/tall.jpg": [1000, 2400],
  "https://x/panorama.jpg": [4000, 1000],
  "https://x/landscape.jpg": [1600, 1000],
};
beforeAll(() => {
  jest.spyOn(Image, "getSize").mockImplementation((url, ok) => {
    const s = sizes[url];
    if (s) ok(s[0], s[1]);
  });
});

const ratioOf = (url: string) => {
  render(<PhotoCarousel urls={[url]} onIndexChange={jest.fn()} />);
  const photo = screen.UNSAFE_getByType(Image);
  return StyleSheet.flatten(photo.props.style).aspectRatio as number;
};

it.each([
  ["a 4:5 portrait keeps its shape", "https://x/portrait.jpg", 0.8],
  ["a 16:10 landscape keeps its shape", "https://x/landscape.jpg", 1.6],
  ["a very tall photo is trimmed to 4:5", "https://x/tall.jpg", 0.8],
  ["a panorama is trimmed to 1.91:1", "https://x/panorama.jpg", 1.91],
])("%s", async (_name, url, expected) => {
  await waitFor(() => expect(ratioOf(url)).toBeCloseTo(expected, 2));
});

it("shows a photo square until its size is known", () => {
  expect(ratioOf("https://x/unknown.jpg")).toBe(1);
});
