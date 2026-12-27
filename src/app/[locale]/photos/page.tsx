import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHead, pageMeta } from "@/components/page-parts";
import { CREDITS } from "@/components/photo-credits";
import type { Locale } from "@/i18n/routing";

type Props = PageProps<"/[locale]/photos">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "photos", "/photos");

/** The licences ask for the author, the licence and a note that the picture was changed. */
export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("photos");
  return (
    <div className="wrap py-10 sm:py-14">
      <PageHead title={t("title")} lead={t("lead")} />
      <p className="max-w-[70ch]">{t("changed")}</p>
      <ul className="mt-7 grid gap-x-10 md:grid-cols-2">
        {Object.entries(CREDITS).map(([key, c]) => (
          <li key={key} className="flex gap-4 border-t border-line py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/cars/${key}-s.webp`} alt="" loading="lazy" className="h-14 w-24 flex-none object-contain" />
            <p className="min-w-0"><span className="font-semibold">{c.name}</span><span className="block text-[0.9375rem] text-muted [overflow-wrap:anywhere]">{c.by}, <a href={c.licenseUrl} className="link" target="_blank" rel="noopener noreferrer">{c.license}</a>, <a href={c.page} className="link" target="_blank" rel="noopener noreferrer">{t("original")}<span className="sr-only">: {c.name}</span></a></span></p>
          </li>
        ))}
      </ul>
      <h2 className="mt-12">{t("marksTitle")}</h2>
      <p className="mt-2 max-w-[70ch]">{t("marks")}</p>
    </div>
  );
}
