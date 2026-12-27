import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Results } from "@/components/results";
import { lightCar, lightModel, Loading, PageHead, pageMeta } from "@/components/page-parts";
import type { Locale } from "@/i18n/routing";
import { assumptionsFile, cars, models } from "@/server/catalog";

type Props = PageProps<"/[locale]/results">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "results", "/results");

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations();
  return (
    <div className="wrap py-7 sm:py-10">
      <PageHead title={t("results.title")} />
      <Suspense fallback={<Loading text={t("common.loading")} />}>
        <Results catalog={{ cars: cars.map(lightCar), models: models.map((m) => lightModel(m)), assumptions: assumptionsFile }} />
      </Suspense>
    </div>
  );
}
