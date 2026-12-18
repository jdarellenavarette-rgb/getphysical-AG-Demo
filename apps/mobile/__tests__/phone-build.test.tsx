/** Recording carries on with the screen locked, and phones register for message notifications. */
import { act, renderHook } from "@testing-library/react-native";
import type * as Location from "expo-location";
import type * as FakeSupabase from "./helpers/fakeSupabase";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const taskHandlers: Record<string, (body: { data?: unknown; error?: unknown }) => Promise<void>> = {};
jest.mock("expo-task-manager", () => ({
  defineTask: (name: string, handler: (body: { data?: unknown; error?: unknown }) => Promise<void>) => {
    taskHandlers[name] = handler;
  },
  isAvailableAsync: jest.fn(async () => true),
}));

const mockLocation = {
  backgroundGranted: true,
  started: false,
  watchers: [] as ((loc: Location.LocationObject) => void)[],
};
jest.mock("expo-location", () => ({
  Accuracy: { BestForNavigation: 6, Balanced: 3 },
  ActivityType: { Fitness: 3 },
  getBackgroundPermissionsAsync: jest.fn(async () => ({ granted: mockLocation.backgroundGranted, canAskAgain: false })),
  requestBackgroundPermissionsAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(async () => mockLocation.started),
  startLocationUpdatesAsync: jest.fn(async () => {
    mockLocation.started = true;
  }),
  stopLocationUpdatesAsync: jest.fn(async () => {
    mockLocation.started = false;
  }),
  watchPositionAsync: jest.fn(async (_opts: unknown, cb: (loc: Location.LocationObject) => void) => {
    mockLocation.watchers.push(cb);
    return { remove: () => mockLocation.watchers.splice(mockLocation.watchers.indexOf(cb), 1) };
  }),
}));

jest.mock("../src/services/locationService", () => ({
  DEFAULT_BGC_COORDS: { latitude: 14.5995, longitude: 120.9842, label: "Metro Manila" },
  requestAndFetchUserLocation: async () => ({ latitude: 14.5995, longitude: 120.9842, isSimulated: true }),
  haversineKm: jest.requireActual("../src/services/locationService").haversineKm,
}));

const mockNotifications = { granted: true, token: "ExponentPushToken[phone-1]", lastResponse: null as unknown };
jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: jest.fn(async () => ({ granted: mockNotifications.granted, canAskAgain: false })),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: mockNotifications.token })),
  useLastNotificationResponse: () => mockNotifications.lastResponse,
  clearLastNotificationResponse: jest.fn(() => {
    mockNotifications.lastResponse = null;
  }),
}));

const mockConstants = { expoConfig: { extra: { eas: { projectId: "project-1" } as { projectId?: string } } } };
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockConstants.expoConfig;
    },
  },
}));

import * as ExpoLocation from "expo-location";
import { ROUTE_TASK } from "../src/services/routeUpdates";
import { useGpsRoute } from "../src/hooks/useGpsRoute";
import { useStopwatch } from "../src/hooks/useStopwatch";
import { registerForPush, unregisterPush, useNotificationTaps } from "../src/services/pushService";
import { signOut } from "../src/services/authService";

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;

const reading = (lat: number, lng: number, timestamp: number, accuracy = 5): Location.LocationObject => ({
  coords: {
    latitude: lat,
    longitude: lng,
    accuracy,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp,
});

beforeEach(() => {
  mockLocation.backgroundGranted = true;
  mockLocation.started = false;
  mockLocation.watchers.length = 0;
  backend.rpcCalls.length = 0;
  backend.rpc = {
    register_push_token: () => ({ data: null, error: null }),
    forget_push_token: () => ({ data: null, error: null }),
  };
  mockNotifications.granted = true;
  mockNotifications.lastResponse = null;
  mockConstants.expoConfig.extra.eas.projectId = "project-1";
});

describe("recording a route", () => {
  it("keeps recording through the background task and adds a locked-screen batch in time order", async () => {
    const { result, rerender } = renderHook(({ on }: { on: boolean }) => useGpsRoute(on), {
      initialProps: { on: true },
    });
    await act(async () => undefined);
    expect(ExpoLocation.startLocationUpdatesAsync).toHaveBeenCalledWith(
      ROUTE_TASK,
      expect.objectContaining({
        foregroundService: expect.objectContaining({ notificationTitle: "Recording your activity" }),
      }),
    );
    expect(result.current.background).toBe("on");

    // Delivered together after the screen was locked, out of order; one reading is too vague to use.
    await act(async () => {
      await taskHandlers[ROUTE_TASK]!({
        data: {
          locations: [
            reading(14.552, 121.05, 3000),
            reading(14.55, 121.05, 1000),
            reading(14.56, 121.06, 2500, 120),
            reading(14.551, 121.05, 2000),
          ],
        },
      });
    });
    expect(result.current.route).toEqual([
      [14.55, 121.05],
      [14.551, 121.05],
      [14.552, 121.05],
    ]);
    // Exact metres are added up, not each step rounded to 100 m.
    expect(result.current.distanceKm).toBeCloseTo(0.2224, 3);

    rerender({ on: false });
    await act(async () => undefined);
    expect(mockLocation.started).toBe(false);
  });

  it("falls back to on-screen updates without Always access, and says so", async () => {
    mockLocation.backgroundGranted = false;
    const { result } = renderHook(() => useGpsRoute(true));
    await act(async () => undefined);
    expect(result.current.background).toBe("off");
    expect(mockLocation.watchers).toHaveLength(1);
    await act(async () => {
      mockLocation.watchers[0]!(reading(14.55, 121.05, 1000));
      mockLocation.watchers[0]!(reading(14.551, 121.05, 2000));
      // A 5 m step at walking pace still counts.
      mockLocation.watchers[0]!(reading(14.55105, 121.05, 3000));
    });
    expect(result.current.route).toHaveLength(3);
    expect(result.current.distanceKm).toBeCloseTo(0.1168, 3);
  });

  it("counts time with the screen locked, when the app's timers are paused", () => {
    jest.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ on }: { on: boolean }) => useStopwatch(on), {
        initialProps: { on: true },
      });
      // Ten minutes pass with only one timer tick, as when the phone suspends the app.
      jest.setSystemTime(Date.now() + 600_000);
      act(() => jest.advanceTimersByTime(1000));
      expect(result.current.seconds).toBe(601);
      rerender({ on: false });
      expect(result.current.seconds).toBe(601);
      act(() => result.current.reset());
      expect(result.current.seconds).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("message notifications", () => {
  it("registers the phone after sign-in and removes it on sign-out", async () => {
    await registerForPush();
    expect(backend.rpcCalls).toContainEqual({
      name: "register_push_token",
      args: { p_token: "ExponentPushToken[phone-1]", p_platform: "ios" },
    });
    await signOut();
    expect(backend.rpcCalls).toContainEqual({
      name: "forget_push_token",
      args: { p_token: "ExponentPushToken[phone-1]" },
    });
  });

  it("registers nothing when notifications are refused or the build has no project", async () => {
    mockNotifications.granted = false;
    await registerForPush();
    mockNotifications.granted = true;
    mockConstants.expoConfig.extra.eas.projectId = undefined;
    await registerForPush();
    await unregisterPush();
    expect(backend.rpcCalls).toEqual([]);
  });

  it("opens messages once when a message notification is tapped", () => {
    const open = jest.fn();
    mockNotifications.lastResponse = {
      notification: { request: { content: { data: { type: "message", conversationId: "c1" } } } },
    };
    const { rerender } = renderHook(() => useNotificationTaps({ onOpenMessages: open, onOpenActivity: jest.fn() }));
    rerender({});
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe("ground covered while not recording", () => {
  it("is not counted before Start or while paused", async () => {
    const { result, rerender } = renderHook(({ on }: { on: boolean }) => useGpsRoute(on), {
      initialProps: { on: true },
    });
    await act(async () => undefined);
    const send = (lat: number, at: number) =>
      taskHandlers[ROUTE_TASK]!({ data: { locations: [reading(lat, 121.05, at)] } });
    await act(async () => {
      await send(14.55, 1000);
      await send(14.551, 2000);
    });
    expect(result.current.distanceKm).toBeCloseTo(0.1112, 3);

    // Paused, then about 1.1 km further on before Resume.
    rerender({ on: false });
    await act(async () => undefined);
    rerender({ on: true });
    await act(async () => undefined);
    await act(async () => {
      await send(14.561, 5000);
      await send(14.562, 6000);
    });
    expect(result.current.distanceKm).toBeCloseTo(0.2224, 3);
  });
});
