import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPathname, routing } from "@/i18n/routing";
import type { Car, Issue, ModelFile } from "@/lib/engine/types";

/** Set SITE_URL once the domain is known. Canonical links and the sitemap are built from it. */
export const siteUrl = new URL(process.env.SITE_URL?.trim() || "http://localhost:3000");
export type Href = Parameters<typeof getPathname>[0]["href"];
type MetaKey = "home" | "quiz" | "results" | "cars" | "compare" | "scenario" | "method" | "photos" | "privacy";

export const addresses = (href: Href) => Object.fromEntries(routing.locales.map((l) => [l, getPathname({ href, locale: l })]));

export async function pageMeta(locale: string, key: MetaKey, href: Href): Promise<Metadata> {
  const t = await getTranslations({ locale: locale as "tr" | "en", namespace: "meta" });
  return metaFor(locale, t(`${key}.title`), t(`${key}.description`), href);
}
export function metaFor(locale: string, title: string, description: string, href: Href): Metadata {
  const languages = addresses(href);
  return { title, description, alternates: { canonical: languages[locale], languages: { ...languages, "x-default": languages[routing.defaultLocale] } } };
}

/** The browser ranks the cars, but needs only the source of the price for that. */
export const lightCar = (c: Car): Car => {
  const price = c.sources[c.fieldSources.priceTry ?? -1];
  return { ...c, sources: price ? [price] : [], fieldSources: price ? { priceTry: 0 } : {} };
};
const blank = { tr: "", en: "" };
/** Lists need only what links an issue to a car, plus its title. The full record is on the car's own page. */
export const lightIssue = (i: Issue): Issue => ({ ...i, summary: blank, buyerCheck: blank, remedy: null, repairCost: null, frequency: null, sources: [] });
export const lightModel = (m: ModelFile, withParts = false): ModelFile => ({
  ...m, reliability: [], coverage: {} as ModelFile["coverage"],
  parts: withParts ? m.parts.map((p) => ({ ...p, note: null, sources: [] })) : [],
  issues: m.issues.map(lightIssue),
  recalls: m.recalls.map((r) => ({ ...r, risk: blank, remedy: blank, sources: [] })),
});

export function PageHead({ title, lead }: { title: string; lead?: string }) {
  return <header className={lead ? "mb-8" : "mb-3"}><h1>{title}</h1>{lead && <p className="mt-3 max-w-[62ch] text-lg text-muted">{lead}</p>}</header>;
}
export const Loading = ({ text }: { text: string }) => <p className="py-10 text-muted">{text}</p>;
