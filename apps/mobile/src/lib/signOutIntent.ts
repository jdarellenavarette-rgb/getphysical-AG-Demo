/**
 * Whether the person chose to sign out. A session can also end by itself (a
 * refresh that failed, an expired session); then the workout in progress and
 * anything not yet saved are kept for when the same person signs back in.
 */
let requested = false;

export function markSignOutRequested(): void {
  requested = true;
}

/** True once after the person asked to sign out. */
export function takeSignOutRequested(): boolean {
  const was = requested;
  requested = false;
  return was;
}
