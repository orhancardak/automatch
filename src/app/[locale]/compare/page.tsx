import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Compare } from "@/components/compare";
import { lightCar, lightModel, Loading, PageHead, pageMeta } from "@/components/page-parts";
import type { Locale } from "@/i18n/routing";
import { assumptionsFile, cars, models } from "@/server/catalog";

type Props = PageProps<"/[locale]/compare">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "compare", "/compare");

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations();
  return (
    <div className="wrap py-10 sm:py-14">
      <PageHead title={t("compare.title")} lead={t("compare.lead")} />
      <Suspense fallback={<Loading text={t("common.loading")} />}>
        <Compare catalog={{ cars: cars.map(lightCar), models: models.map((m) => lightModel(m, true)), assumptions: assumptionsFile }} />
      </Suspense>
    </div>
  );
}
