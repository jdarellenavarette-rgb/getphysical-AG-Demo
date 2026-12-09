/** Addresses this site links to. Both come from the environment so previews and production differ only in settings. */

function clean(url: string): string {
  return url.replace(/\/+$/, "");
}

/** Public address of this website. On Vercel the production address is used when none is set. */
export const SITE_URL = clean(
  process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3100"),
);

/** The Business Suite web app, where businesses sign in. */
export const APP_URL = clean(process.env.NEXT_PUBLIC_APP_URL ?? "https://getphysical-ag-demo.vercel.app");

export const LINKS = {
  signIn: `${APP_URL}/login`,
  legal: `${APP_URL}/legal`,
  terms: `${APP_URL}/legal/terms`,
  privacy: `${APP_URL}/legal/privacy`,
} as const;
