import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { siteUrl } from "@/components/page-parts";
import { SiteHeader } from "@/components/site-header";
import { Link, routing } from "@/i18n/routing";
import { fontClass } from "@/styles/fonts";
import "@/styles/globals.css";

type Props = { children: ReactNode; params: Promise<{ locale: string }> };
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0f1613" }] };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "common" });
  return { metadataBase: siteUrl, title: { template: `%s | ${t("siteName")}`, default: t("siteName") } };
}

export default async function Layout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  // These pages render on the server only, so their texts stay out of the browser.
  const { method, privacy, meta, ...messages } = await getMessages();
  void method; void privacy; void meta;
  return (
    <html lang={locale} className={fontClass}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider messages={messages}>
          <a href="#main" className="btn btn-main absolute left-3 top-[-6rem] z-20 focus:top-3">{t("nav.skip")}</a>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <footer className="mt-10 border-t border-line">
            <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-5 text-muted">
              <p className="max-w-[60ch]">{t("nav.footer")}</p>
              <p className="flex gap-6"><Link href="/method" className="link tap">{t("nav.method")}</Link><Link href="/privacy" className="link tap">{t("nav.privacy")}</Link></p>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
