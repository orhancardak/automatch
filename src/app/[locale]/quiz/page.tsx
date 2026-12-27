import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Loading, PageHead, pageMeta } from "@/components/page-parts";
import { Quiz } from "@/components/quiz";
import type { Locale } from "@/i18n/routing";
import { cars } from "@/server/catalog";

type Props = PageProps<"/[locale]/quiz">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "quiz", "/quiz");

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations();
  const prices = cars.flatMap((c) => (c.priceTry === null ? [] : [c.priceTry]));
  return (
    <div className="wrap py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <PageHead title={t("quiz.title")} lead={t("quiz.lead")} />
        <Suspense fallback={<Loading text={t("common.loading")} />}>
          <Quiz prices={prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null} />
        </Suspense>
      </div>
    </div>
  );
}
