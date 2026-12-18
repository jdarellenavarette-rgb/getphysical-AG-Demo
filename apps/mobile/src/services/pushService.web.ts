/** The web app has no push notifications: these do nothing, so callers need no platform checks. */
export async function registerForPush(): Promise<void> {}

export async function unregisterPush(): Promise<void> {}

export function useMessageNotificationTaps(_onOpenMessages: () => void): void {}
