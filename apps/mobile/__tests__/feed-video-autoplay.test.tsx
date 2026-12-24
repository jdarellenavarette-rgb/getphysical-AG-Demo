/** Feed videos play muted while on screen and pause when they scroll away, as in Instagram's feed. */
import type * as ReactNS from "react";
import type * as ReactNative from "react-native";
import { act, render } from "@testing-library/react-native";
import { PlayableVideoView } from "../src/components/sodia/PlayableVideoView";

const sent: string[] = [];
let deliver: ((data: string) => void) | null = null;
jest.mock("react-native-webview", () => {
  const React = jest.requireActual<typeof ReactNS>("react");
  const { View } = jest.requireActual<typeof ReactNative>("react-native");
  const WebView = React.forwardRef(
    (props: { onMessage?: (e: { nativeEvent: { data: string } }) => void }, ref: ReactNS.Ref<unknown>) => {
      React.useImperativeHandle(ref, () => ({ postMessage: (m: string) => sent.push(JSON.parse(m).type) }));
      deliver = (data) => props.onMessage?.({ nativeEvent: { data } });
      return <View />;
    },
  );
  return { __esModule: true, WebView, default: WebView };
});

beforeEach(() => {
  sent.length = 0;
});

it("waits until the video can play, then plays it while on screen and pauses it when it leaves", () => {
  const view = render(<PlayableVideoView videoUrl="https://x/v.mp4" active />);
  expect(sent).toEqual([]);
  act(() => deliver?.(JSON.stringify({ type: "READY" })));
  expect(sent).toEqual(["PLAY"]);
  view.rerender(<PlayableVideoView videoUrl="https://x/v.mp4" active={false} />);
  expect(sent).toEqual(["PLAY", "PAUSE"]);
});

it("a video outside a feed waits for its play button", () => {
  render(<PlayableVideoView videoUrl="https://x/v.mp4" />);
  act(() => deliver?.(JSON.stringify({ type: "READY" })));
  expect(sent).toEqual([]);
});
