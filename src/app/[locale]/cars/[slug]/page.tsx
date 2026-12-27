import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand-mark";
import { CarPhoto, hasPhoto } from "@/components/car-photo";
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
    <>
      <div data-fuel={car.powertrain} className="stage overflow-hidden">
        <div className="wrap pt-4"><Suspense fallback={<Link href="/cars" className="link tap">{t("detail.back")}</Link>}><BackToCars /></Suspense></div>
        <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <header className="py-6 lg:pb-16 lg:pt-10">
            <p className="flex items-center gap-3 font-semibold"><BrandMark make={car.make} className="h-9 w-11" /><span className="flex flex-wrap gap-x-3 text-muted"><span>{t(car.mildHybrid ? "fuel.mildHybrid" : `fuel.${car.powertrain}`)}</span><span>{t(`body.${car.bodyType}`)}</span><span>{t(`gear.${car.transmission}`)}</span></span></p>
            <h1 className="mt-4">{carName(car)}</h1>
            <p className="mb-6 mt-3 text-xl">{car.trim}, {car.modelYear}</p>
            <PriceLine car={car} />
          </header>
          <div className="arrive relative z-[1] -mb-10 flex items-end"><CarPhoto car={car} eager className="w-full" sizes="(min-width: 64rem) 44rem, 95vw" /></div>
        </div>
        <div className="road pt-12"><div aria-hidden="true" className="lane" /></div>
      </div>
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 pt-8">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-14">
          <div className="lg:order-2 self-start rounded-panel bg-soft p-6">
            <Suspense fallback={<Loading text={t("common.loading")} />}>
              <DetailScore catalog={{ cars: [lightCar(car)], models: model ? [lightModel(model)] : [], assumptions: assumptionsFile }} />
            </Suspense>
          </div>
          <div>
            <nav aria-label={t("detail.jump")} className="mb-8">
              <ul className="flex flex-wrap gap-x-5">
                {([["specs", t("detail.specs")], ["parts", t("part.title")], ["issues", t("issue.title")], ["recalls", t("recall.title")]] as const).map(([id, name]) => <li key={id}><a href={`#${id}`} className="link tap">{name}</a></li>)}
              </ul>
            </nav>
            <section id="specs" aria-labelledby="specs-t"><h2 id="specs-t">{t("detail.specs")}</h2><p className="mb-6 mt-1 text-muted">{t("detail.specsNote")} {hasPhoto(car) && t("common.photoNote")}</p><Specs car={car} /></section>
          </div>
        </div>
        <PartPrices car={car} model={model} />
        <KnownIssues car={car} model={model} />
      </div>
    </>
  );
}
