/** On the web build, pop-ups use the browser's own boxes, because React Native's Alert does nothing there. */
import { showAlert } from "../src/lib/alerts.web";

const confirm = jest.fn<boolean, [string]>();
const alert = jest.fn<void, [string]>();

beforeEach(() => {
  confirm.mockReset();
  alert.mockReset();
  Object.assign(window, { confirm, alert });
});

describe("pop-ups on the web", () => {
  it("asks a question with OK and Cancel, and runs the action on OK", () => {
    const discard = jest.fn();
    confirm.mockReturnValue(true);
    showAlert("Discard this workout?", "Nothing from this session will be saved.", [
      { text: "Keep training", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: discard },
    ]);
    expect(confirm.mock.calls[0]?.[0]).toContain("Discard this workout?");
    expect(confirm.mock.calls[0]?.[0]).toContain("OK: Discard");
    expect(discard).toHaveBeenCalledTimes(1);
  });

  it("runs the cancel button, and not the action, on Cancel", () => {
    const discard = jest.fn();
    const keep = jest.fn();
    confirm.mockReturnValue(false);
    showAlert("Discard?", undefined, [
      { text: "Keep", style: "cancel", onPress: keep },
      { text: "Discard", style: "destructive", onPress: discard },
    ]);
    expect(discard).not.toHaveBeenCalled();
    expect(keep).toHaveBeenCalledTimes(1);
  });

  it("shows a notice with OK only", () => {
    showAlert("Workout saved", "Your session is in your training history.");
    expect(alert).toHaveBeenCalledWith("Workout saved\n\nYour session is in your training history.");
    expect(confirm).not.toHaveBeenCalled();
  });
});
