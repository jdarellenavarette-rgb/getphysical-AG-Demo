import type { MetadataRoute } from "next";

/**
 * Crawling stays allowed on purpose: every page carries a "noindex" tag (see the root layout), and a
 * crawler has to be able to fetch a page to read that tag.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" } };
}
