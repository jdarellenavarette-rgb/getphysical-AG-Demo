/**
 * Public web origin used in shareable QR codes and facility links
 * (https://<host>/q/<token>, https://<host>/f/<slug>). Must be a domain the
 * app is registered for as a universal / app link. See docs/DOMAINS.md.
 */
export const APP_URL = (process.env.EXPO_PUBLIC_APP_URL ?? "https://app.getphysical.fitness").replace(/\/+$/, "");

export const APP_HOSTS: readonly string[] = [new URL(APP_URL).hostname.toLowerCase()];

export function facilityLink(slug: string): string {
  return `${APP_URL}/f/${encodeURIComponent(slug)}`;
}

/** Where the platform's policies are published: the Business Suite serves them to everyone, signed in or not. */
const SUITE_URL = (process.env.EXPO_PUBLIC_SUITE_URL ?? "https://business.getphysical.fitness").replace(/\/+$/, "");

export const LEGAL_LINKS = {
  terms: `${SUITE_URL}/legal/terms`,
  privacy: `${SUITE_URL}/legal/privacy`,
} as const;
