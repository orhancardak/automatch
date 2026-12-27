import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CarShape } from "@/components/car-shape";
import { KnownIssues, Specs } from "@/components/detail";
import { BackToCars, DetailScore } from "@/components/detail-score";
import { formatters } from "@/components/format";
import { PartPrices } from "@/components/parts";
import { lightCar, lightModel, Loading, metaFor } from "@/components/page-parts";
import { PriceLine } from "@/components/score-parts";
import { carName, fullName } from "@/components/words";
import { Link, type Locale } from "@/i18n/routing";
import { assumptionsFile, cars, models } from "@/server/catalog";

type Props = PageProps<"/[locale]/cars/[slug]">;
export const generateStaticParams = () => cars.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const car = cars.find((c) => c.slug === slug);
  if (!car) return {};
  const t = await getTranslations({ locale: locale as Locale, namespace: "meta" });
  const price = car.priceTry === null ? "" : `${formatters(locale).money(car.priceTry)}. `;
  return metaFor(locale, `${fullName(car)} ${car.modelYear}`, `${fullName(car)}. ${price}${t("car")}`, { pathname: "/cars/[slug]", params: { slug } });
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale as Locale);
  const car = cars.find((c) => c.slug === slug);
  if (!car) notFound();
  const t = await getTranslations();
  const model = models.find((m) => m.generationId === car.generationId);
  return (
    <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 py-8 sm:py-12">
      <div>
        <p className="mb-4"><Suspense fallback={<Link href="/cars" className="link tap">{t("detail.back")}</Link>}><BackToCars /></Suspense></p>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-14">
          <header>
            <h1>{carName(car)}</h1>
            <p className="mt-2 text-xl">{car.trim}, {car.modelYear}</p>
            <CarShape body={car.bodyType} className="my-7 w-full max-w-xl" />
            <PriceLine car={car} />
            <nav aria-label={t("detail.jump")} className="mt-7">
              <ul className="flex flex-wrap gap-x-5">
                {([["specs", t("detail.specs")], ["parts", t("part.title")], ["issues", t("issue.title")], ["recalls", t("recall.title")]] as const).map(([id, name]) => <li key={id}><a href={`#${id}`} className="link tap">{name}</a></li>)}
              </ul>
            </nav>
          </header>
          <div className="self-start rounded-panel bg-soft p-6">
            <Suspense fallback={<Loading text={t("common.loading")} />}>
              <DetailScore catalog={{ cars: [lightCar(car)], models: model ? [lightModel(model)] : [], assumptions: assumptionsFile }} />
            </Suspense>
          </div>
        </div>
      </div>
      <section id="specs" aria-labelledby="specs-t"><h2 id="specs-t">{t("detail.specs")}</h2><p className="mb-6 mt-1 text-muted">{t("detail.specsNote")}</p><Specs car={car} /></section>
      <PartPrices car={car} model={model} />
      <KnownIssues car={car} model={model} />
    </div>
  );
}
