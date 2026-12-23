/** Profile photos have no ring; only someone with a story up gets one. */
import React from "react";
import { act, render, screen } from "@testing-library/react-native";
import { useStoriesStore, type Story } from "../src/store/storiesStore";
import { StoryAvatar } from "../src/components/sodia/StoryAvatar";

const story = (userId: string, hoursLeft: number): Story => ({
  id: `s-${userId}`,
  userId,
  name: "Ana Cruz",
  avatar: "",
  mediaUrl: "https://example.com/s.jpg",
  caption: "",
  captionStyle: "BOTTOM",
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + hoursLeft * 3600_000).toISOString(),
});
const hasRing = () => screen.toJSON() !== null && JSON.stringify(screen.toJSON()).includes('"borderWidth":2');

it("a photo gets a ring only while that person has a story up", () => {
  act(() => useStoriesStore.setState({ stories: [story("ana", 5), story("ben", -1)] }));
  render(<StoryAvatar userId="ana" uri={null} name="Ana Cruz" size={36} />);
  expect(hasRing()).toBe(true);
  screen.unmount();
  // Ben's story has expired, and Cara never posted one: plain photos.
  render(<StoryAvatar userId="ben" uri={null} name="Ben Lim" size={36} />);
  expect(hasRing()).toBe(false);
  screen.unmount();
  render(<StoryAvatar userId="cara" uri={null} name="Cara Uy" size={36} />);
  expect(hasRing()).toBe(false);
});
