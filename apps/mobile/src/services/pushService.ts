import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { getSupabase } from "../lib/supabase";

/**
 * Push notifications on a phone build. After sign-in the phone asks once for permission and
 * registers its push token with the account; the database then sends a notification for each new
 * message. Signing out removes the token, so a shared phone stops receiving the last person's
 * messages. Builds without an EAS project id (local development) skip all of this.
 */

let registeredToken: string | null = null;
let handlerSet = false;

/** While the app is open, a new message still shows as a banner. */
function showWhileOpen() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function easProjectId(): string | null {
  const fromConfig = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  return fromConfig ?? Constants.easConfig?.projectId ?? null;
}

async function hasPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Registers this phone for the signed-in account. Never throws: notifications are optional. */
export async function registerForPush(): Promise<void> {
  const supabase = getSupabase();
  const projectId = easProjectId();
  if (!supabase || !projectId || (Platform.OS !== "ios" && Platform.OS !== "android")) return;
  try {
    showWhileOpen();
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Messages",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    if (!(await hasPermission())) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await supabase.rpc("register_push_token", { p_token: token, p_platform: Platform.OS });
    if (!error) registeredToken = token;
  } catch {
    // A simulator, or no connection: try again at the next sign-in or app start.
  }
}

/** This phone's token, without asking for permission: null when notifications were never allowed. */
async function currentToken(): Promise<string | null> {
  if (registeredToken) return registeredToken;
  const projectId = easProjectId();
  if (!projectId || (Platform.OS !== "ios" && Platform.OS !== "android")) return null;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return null;
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}

/**
 * Stops this phone receiving anyone's messages. Called on sign-out and whenever the app finds itself
 * signed out (a session that ended, or a sign-out made offline), so it needs no session: only the
 * phone knows its own token. Never throws; a failure is retried the next time.
 */
export async function unregisterPush(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const token = await currentToken();
  if (!token) return;
  const { error } = await supabase.rpc("forget_push_token", { p_token: token }).then(
    (result) => result,
    () => ({ error: { message: "offline" } }),
  );
  if (!error) registeredToken = null;
}

/** Opens Messages or Activity when someone opens the app by tapping one of its notifications. */
export function useNotificationTaps(handlers: { onOpenMessages: () => void; onOpenActivity: () => void }): void {
  const last = Notifications.useLastNotificationResponse();
  const callback = useRef(handlers);
  callback.current = handlers;
  // Once per tapped notification, not on every render.
  useEffect(() => {
    const data = last?.notification.request.content.data as { type?: unknown } | undefined;
    if (data?.type === "message") callback.current.onOpenMessages();
    else if (data?.type === "activity") callback.current.onOpenActivity();
    else return;
    // Handled: a later sign-in or restart must not open it again for the same tap.
    Notifications.clearLastNotificationResponse();
  }, [last]);
}
