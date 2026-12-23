/**
 * No Supabase config: a guest gets an app with nothing invented in it. No venues,
 * an empty wallet, and a sign-in prompt where an account is needed.
 * Renders the app exactly as Expo Go starts it: app/index.tsx → AuthGate → App.
 */
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Page from "../app/index";

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

jest.setTimeout(30000);

it("shows a guest an empty app: no sample venues, empty wallet, sign-in prompts", async () => {
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <Page />
    </SafeAreaProvider>,
  );
  fireEvent.press(await screen.findByText("Continue as guest", {}, { timeout: 10000 }));
  await screen.findByText("Your feed is empty", {}, { timeout: 10000 });

  // Venues: none are bundled with the app.
  fireEvent.press(screen.getByLabelText("Venues"));
  expect(await screen.findByText("No venues yet")).toBeTruthy();
  expect(screen.queryByText(/Metro Core Arena/)).toBeNull();

  // Wallet: nothing invented, one way forward.
  fireEvent.press(screen.getByLabelText("Wallet"));
  expect(await screen.findByText("No passes yet")).toBeTruthy();

  // Your photo → Settings → My venues asks a guest to sign in.
  fireEvent.press(screen.getByLabelText("Open menu"));
  fireEvent.press(await screen.findByText("Settings"));
  expect(await screen.findByText("Membership")).toBeTruthy();
  expect(screen.queryByText("Give this to the front desk to be added as a member.")).toBeNull();
  fireEvent.press(screen.getByText("My venues"));
  expect(await screen.findByText("Sign in to see your venues")).toBeTruthy();
});
