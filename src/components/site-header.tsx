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
  const known = PAGES.some((p) => pathname.startsWith(p)) || ["/", "/quiz", "/privacy"].includes(pathname);
  // Same page and same choices in the other language. An unknown address leads to the home page.
  const here = (known ? { pathname, params: route, query: all } : "/") as Href;
  const compared = carry.cars?.split(".").length ?? 0;
  return (
    <header className="border-b border-line">
      <div className="wrap flex flex-wrap items-center gap-x-4">
        <Link href={{ pathname: "/", query: carry }} className="tap mr-auto min-h-16 text-xl font-extrabold tracking-tight" onClick={() => setOpen(false)}>
          <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 flex-none"><rect width="32" height="32" rx="7" className="fill-sign" /><rect x="2.5" y="2.5" width="27" height="27" rx="5" fill="none" stroke="#fff" strokeWidth="1.6" /><path d="M11 25V16a5 5 0 0 1 5-5h5M17.500 7l4.500 4-4.500 4" fill="none" stroke="#fff" strokeWidth="3" /></svg>
          {t("common.siteName")}
        </Link>
        <nav aria-label={t("nav.label")} id="site-nav" className={`order-last w-full pb-3 lg:order-none lg:block lg:w-auto lg:pb-0 ${open ? "" : "hidden"}`}>
          <ul className="grid lg:flex">
            {PAGES.map((p) => {
              const current = pathname === p || (p === "/cars" && pathname.startsWith("/cars"));
              return (
                <li key={p} className="border-t border-line lg:border-0">
                  <Link href={{ pathname: p, query: carry }} aria-current={current ? "page" : undefined} onClick={() => setOpen(false)}
                    className={`tap w-full px-2 font-semibold underline-offset-[6px] hover:underline lg:px-3 ${current ? "text-accent underline decoration-[3px]" : ""}`}>
                    {t(`nav.${p.slice(1) as "results" | "cars" | "compare" | "scenario" | "method"}`)}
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
