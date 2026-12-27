import type { MetadataRoute } from "next";
import { addresses, siteUrl, type Href } from "@/components/page-parts";
import { cars } from "@/server/catalog";

const PAGES: Href[] = ["/", "/quiz", "/cars", "/compare", "/scenario", "/method", "/photos", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  const hrefs: Href[] = [...PAGES, ...cars.map((c): Href => ({ pathname: "/cars/[slug]", params: { slug: c.slug } }))];
  return hrefs.flatMap((href) => {
    const languages = Object.fromEntries(Object.entries(addresses(href)).map(([l, path]) => [l, new URL(path, siteUrl).href]));
    return Object.values(languages).map((url) => ({ url, alternates: { languages } }));
  });
}
