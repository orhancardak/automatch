import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHead, pageMeta } from "@/components/page-parts";
import type { Locale } from "@/i18n/routing";

type Props = PageProps<"/[locale]/privacy">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "privacy", "/privacy");

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("privacy");
  return (
    <div className="wrap py-10 sm:py-14">
      <PageHead title={t("title")} lead={t("lead")} />
      <div className="grid max-w-3xl gap-8">
        {(["text", "address", "device", "links"] as const).map((k) => <section key={k}><h2 className="!text-xl">{t(`${k}.title`)}</h2><p className="mt-2">{t(`${k}.text`)}</p></section>)}
      </div>
    </div>
  );
}
