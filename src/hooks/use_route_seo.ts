import { useHead, useSeoMeta } from "@unhead/react";
import { useLocation } from "react-router";
import { DEFAULT_SEO_ROUTE, SEO_ROUTES, SITE_HOSTNAME, type SeoRouteEntry } from "../seo_routes";

function resolveSeoEntry(pathname: string): SeoRouteEntry {
  const exact = SEO_ROUTES.find((entry) => entry.path === pathname);
  if (exact !== undefined) {
    return exact;
  }
  if (pathname.startsWith("/panel/")) {
    const panelPrefix = SEO_ROUTES.find(
      (entry) => pathname.startsWith(entry.path) && entry.path !== "/",
    );
    if (panelPrefix !== undefined) {
      return panelPrefix;
    }
  }
  return DEFAULT_SEO_ROUTE;
}

export function useRouteSeo(): void {
  const { pathname } = useLocation();
  const entry = resolveSeoEntry(pathname);
  const canonicalUrl = `${SITE_HOSTNAME}${entry.path}`;
  const ogImageUrl = `${SITE_HOSTNAME}${entry.imagePath}`;

  useSeoMeta({
    title: entry.title,
    description: entry.description,
    robots: entry.robots,
    themeColor: entry.themeColor,
    ogTitle: entry.title,
    ogDescription: entry.description,
    ogUrl: canonicalUrl,
    ogImage: ogImageUrl,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: entry.title,
    twitterCard: "summary_large_image",
    twitterTitle: entry.title,
    twitterDescription: entry.description,
    twitterImage: ogImageUrl,
  });

  useHead({
    link: [{ rel: "canonical", href: canonicalUrl }],
  });
}
