import type { MetadataRoute } from "next";
import { SITE, CITIES, BRANDS, HOME_VIDEO_HERO } from "@/lib/site";
import { SERVICES } from "@/lib/services";
import { ARTICLES } from "@/lib/articles";
import { ORG_PATH } from "@/lib/organisation";
import { overrideFor } from "@/lib/city-service-overrides";
import { shouldIndexCity, sitemapPriorityCity } from "@/lib/seo-index";

export default function sitemap(): MetadataRoute.Sitemap {
  // Omettre lastmod sans date éditoriale fiable ; une date de build est trompeuse.
  const staticRoutes = ["", "/references", "/ressources", "/marques", "/a-propos", ORG_PATH, "/contact"];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((path) => ({
    url: `${SITE.url}${path}`,
    ...(path === "" ? { lastModified: HOME_VIDEO_HERO.updated } : {}),
    ...(path === ORG_PATH ? { lastModified: "2026-12-02" } : {}),
    changeFrequency: "monthly",
    priority: path === "" ? 1 : path === "/marques" || path === "/references" ? 0.8 : 0.7,
  }));

  const serviceHubs: MetadataRoute.Sitemap = Object.values(SERVICES).map(({ slug, hubLastModified }) => ({
    url: `${SITE.url}/${slug}`,
    ...(hubLastModified ? { lastModified: hubLastModified } : {}),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // Grille programmatique pilotée par DataForSEO : on n'inclut que les combos
  // indexables (volume de recherche mesuré) et on dérive la priorité du volume.
  // Les pages noindex restent accessibles (maillage interne) mais hors sitemap.
  const serviceCities: MetadataRoute.Sitemap = Object.keys(SERVICES).flatMap((slug) =>
    CITIES.filter((c) => shouldIndexCity(slug, c.slug)).map((c) => ({
      url: `${SITE.url}/${slug}/${c.slug}`,
      // lastmod seulement quand un changement réel est daté (override éditorial).
      ...(overrideFor(slug, c.slug)?.lastModified
        ? { lastModified: new Date(overrideFor(slug, c.slug)!.lastModified!) }
        : {}),
      changeFrequency: "monthly" as const,
      priority: sitemapPriorityCity(slug, c.slug),
    })),
  );

  const brandPages: MetadataRoute.Sitemap = BRANDS.map((b) => ({
    url: `${SITE.url}/marques/${b.slug}`,
    lastModified: b.lastModified,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const articlePages: MetadataRoute.Sitemap = ARTICLES.map((a) => ({
    url: `${SITE.url}/ressources/${a.slug}`,
    lastModified: new Date(a.dateModified),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticEntries, ...serviceHubs, ...serviceCities, ...brandPages, ...articlePages];
}
