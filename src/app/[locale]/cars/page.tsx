import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Catalog, CatalogStatic } from "@/components/catalog";
import { lightCar, PageHead, pageMeta } from "@/components/page-parts";
import type { Locale } from "@/i18n/routing";
import { cars } from "@/server/catalog";

type Props = PageProps<"/[locale]/cars">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "cars", "/cars");

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations();
  const list = cars.map(lightCar);
  return (
    <div className="wrap py-10 sm:py-14">
      <PageHead title={t("catalog.title")} lead={t("catalog.lead")} />
      <Suspense fallback={<CatalogStatic cars={list} />}><Catalog cars={list} /></Suspense>
    </div>
  );
}
