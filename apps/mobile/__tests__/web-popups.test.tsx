/**
 * On the web build, pop-ups are the app's own dialog with the real buttons ("Delete", "Cancel"),
 * not the browser's box (which can only say OK and Cancel), and notes are a short banner.
 */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { showAlert } from "../src/lib/alerts.web";
import { PopupHost } from "../src/components/common/PopupHost";
import { usePopupStore } from "../src/store/popupStore";

const confirm = jest.fn<boolean, [string]>();
const alert = jest.fn<void, [string]>();

beforeEach(() => {
  confirm.mockReset();
  alert.mockReset();
  Object.assign(window, { confirm, alert });
  usePopupStore.setState({ dialogs: [], toast: null });
});

describe("pop-ups on the web", () => {
  it("asks a question with its own buttons, and runs the action", () => {
    const discard = jest.fn();
    render(<PopupHost />);
    act(() =>
      showAlert("Discard this workout?", "Nothing from this session will be saved.", [
        { text: "Cancel", style: "cancel" },
        { text: "Discard", style: "destructive", onPress: discard },
      ]),
    );
    expect(screen.getByText("Discard this workout?")).toBeTruthy();
    expect(screen.getByText("Nothing from this session will be saved.")).toBeTruthy();
    expect(screen.queryByText(/OK:/)).toBeNull();
    fireEvent.press(screen.getByText("Discard"));
    expect(discard).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Discard this workout?")).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("runs the cancel button, and not the action, on Cancel", () => {
    const discard = jest.fn();
    const keep = jest.fn();
    render(<PopupHost />);
    act(() =>
      showAlert("Discard?", undefined, [
        { text: "Cancel", style: "cancel", onPress: keep },
        { text: "Discard", style: "destructive", onPress: discard },
      ]),
    );
    fireEvent.press(screen.getByText("Cancel"));
    expect(discard).not.toHaveBeenCalled();
    expect(keep).toHaveBeenCalledTimes(1);
  });

  it("shows a notice with OK only, and a second waits for the first", () => {
    render(<PopupHost />);
    act(() => {
      showAlert("Couldn't estimate that meal", "Check your connection and try again.");
      showAlert("Not saved");
    });
    expect(screen.getByText("Couldn't estimate that meal")).toBeTruthy();
    fireEvent.press(screen.getByText("OK"));
    expect(screen.getByText("Not saved")).toBeTruthy();
    expect(alert).not.toHaveBeenCalled();
  });

  it("a toast shows briefly, with an action such as Undo", () => {
    jest.useFakeTimers();
    const undo = jest.fn();
    render(<PopupHost />);
    act(() => usePopupStore.getState().showToast({ text: "Post hidden", action: { text: "Undo", onPress: undo } }));
    fireEvent.press(screen.getByText("Undo"));
    expect(undo).toHaveBeenCalledTimes(1);
    act(() => usePopupStore.getState().showToast({ text: "Link copied" }));
    expect(screen.getByText("Link copied")).toBeTruthy();
    act(() => jest.advanceTimersByTime(3000));
    expect(screen.queryByText("Link copied")).toBeNull();
    jest.useRealTimers();
  });
});
