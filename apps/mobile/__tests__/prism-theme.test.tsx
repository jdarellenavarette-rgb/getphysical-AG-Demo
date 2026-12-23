/** Prism: a third theme with silver text and liquid-metal accents, chosen in Settings. */
import React from "react";
import { Text } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import * as SecureStore from "../src/lib/secureStorage";
import { pearlTheme, prismTheme, useThemeStore } from "../src/theme/theme";
import { restartForTheme } from "../src/theme/savedTheme";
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

it("choosing Prism saves it and restarts the app so every screen takes it", async () => {
  await act(async () => useThemeStore.getState().setPreference("prism"));
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("sodia.theme", "prism");
  expect(restartForTheme).toHaveBeenCalledTimes(1);
});

it("choosing Pearl, Prism's light twin, also saves it and restarts", async () => {
  await act(async () => useThemeStore.getState().setPreference("pearl"));
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("sodia.theme", "pearl");
  expect(restartForTheme).toHaveBeenCalledTimes(1);
  expect(pearlTheme).toEqual(expect.objectContaining({ mode: "light", pearl: true, textPrimary: "#1C1D24" }));
});

it("switching between Light and Dark needs no restart", async () => {
  await act(async () => useThemeStore.getState().setPreference("light"));
  expect(useThemeStore.getState().colors.mode).toBe("light");
  expect(restartForTheme).not.toHaveBeenCalled();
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
