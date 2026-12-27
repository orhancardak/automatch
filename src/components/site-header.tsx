"use client";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Suspense, useState, type ComponentProps } from "react";
import { Link, usePathname } from "@/i18n/routing";
import { Icon } from "./icons";
import { carryFrom, type Query } from "./state/choice";
import { useLiveParams } from "./state/use-choice";

const PAGES = ["/results", "/cars", "/compare", "/scenario", "/method"] as const;
type Href = ComponentProps<typeof Link>["href"];

export function SiteHeader() {
  return <Suspense fallback={<Bar carry={{}} all={{}} />}><WithAddress /></Suspense>;
}
function WithAddress() {
  const params = useLiveParams();
  return <Bar carry={carryFrom(params)} all={Object.fromEntries(params)} />;
}

function Bar({ carry, all }: { carry: Query; all: Query }) {
  const t = useTranslations();
  const locale = useLocale(), pathname = usePathname(), route = useParams();
  const [open, setOpen] = useState(false);
  const other = locale === "tr" ? "en" : "tr";
  const known = PAGES.some((p) => pathname.startsWith(p)) || ["/", "/quiz", "/photos", "/privacy"].includes(pathname);
  // Same page and same choices in the other language. An unknown address leads to the home page.
  const here = (known ? { pathname, params: route, query: all } : "/") as Href;
  const compared = carry.cars?.split(".").length ?? 0;
  return (
    <header className="relative z-[2] bg-bg">
      <div className="wrap flex flex-wrap items-center gap-x-4">
        <Link href={{ pathname: "/", query: carry }} className="tap wide mr-auto min-h-[4.5rem] gap-3 text-[1.45rem] tracking-wide" onClick={() => setOpen(false)}>
          <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 flex-none" fill="none" stroke="currentColor"><circle cx="16" cy="16" r="14.500" strokeWidth="1" /><circle cx="16" cy="16" r="11" strokeWidth="3" strokeDasharray="0.700 5.060" /><path d="M16 16L22 8.500" className="text-gold" strokeWidth="1.800" /><circle cx="16" cy="16" r="1.600" className="fill-gold" stroke="none" /></svg>
          {t("common.siteName")}
        </Link>
        <nav aria-label={t("nav.label")} id="site-nav" className={`order-last w-full pb-3 lg:order-none lg:block lg:w-auto lg:pb-0 ${open ? "" : "hidden"}`}>
          <ul className="grid lg:flex">
            {PAGES.map((p) => {
              const current = pathname === p || (p === "/cars" && pathname.startsWith("/cars"));
              return (
                <li key={p} className="border-t border-line lg:border-0">
                  <Link href={{ pathname: p, query: carry }} aria-current={current ? "page" : undefined} onClick={() => setOpen(false)}
                    className={`tap w-full px-2 lg:px-3`}>
                    <span className={`underline-offset-8 hover:underline ${current ? "underline decoration-gold decoration-1" : ""}`}>{t(`nav.${p.slice(1) as "results" | "cars" | "compare" | "scenario" | "method"}`)}</span>
                    {p === "/compare" && compared > 0 && <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-sm font-bold text-on-accent">{compared}<span className="sr-only"> {t("nav.selected")}</span></span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Link href={here} locale={other} hrefLang={other} lang={other} className="btn !min-h-11 !px-3" onClick={() => setOpen(false)}>
          <span aria-hidden="true">{other.toUpperCase()}</span><span className="sr-only">{t("nav.otherLanguage")}</span>
        </Link>
        <button type="button" className="btn !min-h-11 !px-2.5 lg:hidden" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          <Icon name={open ? "close" : "menu"} /><span className="sr-only">{t("nav.menu")}</span>
        </button>
      </div>
    </header>
  );
}

const FOOTER = [
  ["nav.footerFind", [["/", "nav.write"], ["/quiz", "nav.quiz"], ["/cars", "nav.cars"], ["/compare", "nav.compare"], ["/scenario", "nav.scenario"]]],
  ["nav.footerAbout", [["/method", "nav.method"], ["/privacy", "nav.privacy"], ["/photos", "nav.photos"]]],
] as const;
/** Takes the answers and the compared cars along, like the menu at the top. */
export function FooterLinks() {
  return <Suspense fallback={<FooterLists carry={{}} />}><FooterWithAddress /></Suspense>;
}
function FooterWithAddress() { return <FooterLists carry={carryFrom(useLiveParams())} />; }
function FooterLists({ carry }: { carry: Query }) {
  const t = useTranslations();
  return FOOTER.map(([title, links]) => (
    <nav key={title} aria-label={t(title)}><p className="wide text-lg">{t(title)}</p><ul className="mt-1">{links.map(([pathname, name]) => <li key={pathname}><Link href={{ pathname, query: carry }} className="tap text-muted hover:text-ink underline-offset-4 hover:underline">{t(name)}</Link></li>)}</ul></nav>
  ));
}
