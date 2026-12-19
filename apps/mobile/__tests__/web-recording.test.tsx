/** In a browser, the screen is kept on while a route records, and let go when it stops. */
jest.mock("expo-location", () => ({
  Accuracy: { BestForNavigation: 6 },
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
}));

import { startRouteUpdates } from "../src/services/routeUpdates.web";

describe("recording in a browser", () => {
  it("keeps the screen on while recording and releases it after", async () => {
    const release = jest.fn(async () => undefined);
    const request = jest.fn(async () => ({ release }));
    Object.defineProperty(global.navigator, "wakeLock", { value: { request }, configurable: true });
    const doc = { visibilityState: "visible", addEventListener: jest.fn(), removeEventListener: jest.fn() };
    Object.defineProperty(global, "document", { value: doc, configurable: true });

    const updates = await startRouteUpdates(jest.fn());
    await Promise.resolve();
    expect(updates.background).toBe(false);
    expect(request).toHaveBeenCalledWith("screen");

    updates.stop();
    expect(release).toHaveBeenCalled();
    expect(doc.removeEventListener).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });
});
