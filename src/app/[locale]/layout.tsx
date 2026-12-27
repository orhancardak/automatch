import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { siteUrl } from "@/components/page-parts";
import { FooterLinks, SiteHeader } from "@/components/site-header";
import { routing } from "@/i18n/routing";
import { fontClass } from "@/styles/fonts";
import "@/styles/globals.css";

type Props = { children: ReactNode; params: Promise<{ locale: string }> };
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0d1016" }] };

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
  const { method, privacy, photos, faq, meta, ...messages } = await getMessages();
  void method; void privacy; void photos; void faq; void meta;
  return (
    <html lang={locale} className={fontClass}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider messages={messages}>
          <a href="#main" className="btn btn-main absolute left-3 top-[-6rem] z-20 focus:top-3">{t("nav.skip")}</a>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <footer className="road mt-20 text-white">
            <div aria-hidden="true" className="lane" />
            <div className="wrap grid gap-x-12 gap-y-8 py-12 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <div><p className="wide text-2xl font-extrabold tracking-tight">{t("common.siteName")}</p><p className="mt-3 max-w-[46ch] text-[#b9c0cc]">{t("nav.footer")}</p><p className="mt-3 max-w-[46ch] text-[#b9c0cc]">{t("nav.footerMarks")}</p></div>
              <FooterLinks />
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
