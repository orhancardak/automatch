import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["tr", "en"], defaultLocale: "tr", localePrefix: "always", localeDetection: false,
  pathnames: {
    "/": "/",
    "/quiz": { tr: "/anket", en: "/quiz" },
    "/results": { tr: "/oneriler", en: "/results" },
    "/cars": { tr: "/arabalar", en: "/cars" },
    "/cars/[slug]": { tr: "/arabalar/[slug]", en: "/cars/[slug]" },
    "/compare": { tr: "/karsilastir", en: "/compare" },
    "/scenario": { tr: "/senaryo", en: "/scenario" },
    "/method": { tr: "/yontem", en: "/method" },
    "/photos": { tr: "/fotograflar", en: "/photos" },
    "/privacy": { tr: "/gizlilik", en: "/privacy" },
  },
});
export type Locale = (typeof routing.locales)[number];
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
