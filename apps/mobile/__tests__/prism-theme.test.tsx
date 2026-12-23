/** Prism: a third theme with silver text and liquid-metal accents, chosen in Settings. */
import React from "react";
import { Text } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import * as SecureStore from "../src/lib/secureStorage";
import { pearlTheme, prismTheme, useThemeStore } from "../src/theme/theme";
import { metalFor, restartForTheme, savedChoice } from "../src/theme/savedTheme";
import { LiquidMetalFrame, type CanvasRenderer } from "../src/components/prism/LiquidMetalFrame";
import { MetalText } from "../src/components/prism/MetalText";

jest.mock("../src/theme/savedTheme", () => ({
  ...jest.requireActual("../src/theme/savedTheme"),
  restartForTheme: jest.fn(),
}));
jest.mock("../src/lib/secureStorage", () => ({
  getItem: jest.fn(() => null),
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

beforeEach(() => jest.clearAllMocks());

it("Dark with the Liquid finish is Prism: it saves both and restarts the app", async () => {
  useThemeStore.setState({ preference: "dark", finish: "classic" });
  await act(async () => useThemeStore.getState().setFinish("liquid"));
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("sodia.theme", "dark");
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("sodia.finish", "liquid");
  expect(restartForTheme).toHaveBeenCalledTimes(1);
  expect(metalFor("dark", "liquid")).toBe("prism");
});

it("Light with the Liquid finish is Pearl, Prism's light twin", async () => {
  useThemeStore.setState({ preference: "light", finish: "classic" });
  await act(async () => useThemeStore.getState().setFinish("liquid"));
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("sodia.theme", "light");
  expect(restartForTheme).toHaveBeenCalledTimes(1);
  expect(metalFor("light", "liquid")).toBe("pearl");
  expect(pearlTheme).toEqual(expect.objectContaining({ mode: "light", pearl: true, textPrimary: "#1C1D24" }));
});

it("switching between Light and Dark with the Classic finish needs no restart", async () => {
  useThemeStore.setState({ preference: "dark", finish: "classic" });
  await act(async () => useThemeStore.getState().setPreference("light"));
  expect(useThemeStore.getState().colors.mode).toBe("light");
  expect(restartForTheme).not.toHaveBeenCalled();
  expect(metalFor("light", "classic")).toBeNull();
});

it("a Prism or Pearl choice saved before becomes Dark or Light with Liquid", () => {
  jest.mocked(SecureStore.getItem).mockReturnValueOnce("prism");
  expect(savedChoice()).toEqual({ preference: "dark", finish: "liquid" });
  jest.mocked(SecureStore.getItem).mockReturnValueOnce("pearl");
  expect(savedChoice()).toEqual({ preference: "light", finish: "liquid" });
});

it("Prism has no coral or pink: silver for links and figures, near-black behind", () => {
  expect(prismTheme.prism).toBe(true);
  expect(prismTheme.accent).toBe("#C9CED6");
  expect(prismTheme.energy).toBe("#C9CED6");
  expect(prismTheme.bgScreen).toBe("#0B0B0F");
});

it("liquid metal stays still when off-screen, and gives way to the still look on a slow phone", () => {
  const renderCanvas = jest.fn<React.ReactNode, Parameters<CanvasRenderer>>(() => <Text>metal</Text>);
  render(
    <LiquidMetalFrame renderCanvas={renderCanvas} active={false} style={{ width: 100, height: 60 }}>
      <Text>Card</Text>
    </LiquidMetalFrame>,
  );
  expect(screen.getByText("Card")).toBeTruthy();
  const frame = screen.getByText("Card").parent?.parent;
  act(() => frame?.props.onLayout?.({ nativeEvent: { layout: { width: 100, height: 60 } } }));
  expect(renderCanvas).toHaveBeenLastCalledWith(expect.objectContaining({ width: 100, height: 60, still: true }));
  expect(screen.getByText("metal")).toBeTruthy();
  const { onSlow } = renderCanvas.mock.calls[renderCanvas.mock.calls.length - 1]![0];
  act(() => onSlow());
  expect(screen.queryByText("metal")).toBeNull();
});

it("metal lettering keeps the plain words for screen readers", () => {
  render(<MetalText fontSize={40}>1,840</MetalText>);
  expect(screen.getByText("1,840")).toBeTruthy();
});
