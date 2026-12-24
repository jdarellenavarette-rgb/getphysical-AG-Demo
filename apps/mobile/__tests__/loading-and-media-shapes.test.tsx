/** Loading shows gray shapes of what's coming, and chat photos keep their own shape. */
import React from "react";
import { Image, StyleSheet, Text } from "react-native";
import { render, screen, waitFor } from "@testing-library/react-native";
import { createLoadingState, createSuccessState } from "sodia-core";
import { TenStateView } from "../src/components/common/TenStateView";
import { MessageAttachment } from "../src/components/sodia/MessageAttachment";

it("loading shows post-shaped placeholders in the feed and row-shaped ones elsewhere, not a spinner", () => {
  render(
    <TenStateView state={createLoadingState()} skeleton="posts">
      {() => null}
    </TenStateView>,
  );
  expect(screen.getAllByLabelText("Loading posts")).toHaveLength(2);
  expect(screen.queryByText("Loading…")).toBeNull();
  screen.unmount();
  render(<TenStateView state={createLoadingState()}>{() => null}</TenStateView>);
  expect(screen.getByLabelText("Loading")).toBeTruthy();
});

it("shows the content once loaded", () => {
  render(<TenStateView state={createSuccessState("hi")}>{(data) => <Text>{data}</Text>}</TenStateView>);
  expect(screen.getByText("hi")).toBeTruthy();
});

it("a chat photo keeps its own shape", async () => {
  jest.spyOn(Image, "getSize").mockImplementation((_uri, ok) => {
    ok?.(1600, 1000);
    return Promise.resolve({ width: 1600, height: 1000 });
  });
  render(
    <MessageAttachment
      attachment={{ kind: "PHOTO", path: "file:///wide.jpg", name: "wide.jpg", size: 10, mime: "image/jpeg" }}
      sending
      light={false}
    />,
  );
  await waitFor(() => {
    const photo = screen.UNSAFE_getByType(Image);
    expect(StyleSheet.flatten(photo.props.style).aspectRatio).toBeCloseTo(1.6, 2);
  });
});
