import { getTranslations, setRequestLocale } from "next-intl/server";
import { SourceLink } from "@/components/detail";
import { formatters } from "@/components/format";
import { FactorNote } from "@/components/score-parts";
import { PageHead, pageMeta } from "@/components/page-parts";
import { Link, type Locale } from "@/i18n/routing";
import { DEFAULT_HOME_CHARGE_SHARE, DEFAULT_PHEV_ELECTRIC_SHARE, SHORT_TRIPS, EMISSIONS, MIN_DATA_SHARE, OLD_PRICE_DAYS, PERFORMANCE, PRICE, RUNNING_COST, SPACE } from "@/lib/engine";
import { CRITERIA, POWERTRAINS } from "@/lib/engine/domain";
import { assumptionsFile, cars, catalogDate, models } from "@/server/catalog";
import { PRICE_KEYS } from "@/components/state/choice";

type Props = PageProps<"/[locale]/method">;
export const generateMetadata = async ({ params }: Props) => pageMeta((await params).locale, "method", "/method");

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations(), f = formatters(locale);
  const numbers = {
    full: f.percent(PRICE.fullScoreShare), atBudget: 100 - PRICE.dropPoints, years: RUNNING_COST.years, half: f.percent(RUNNING_COST.halfScoreRatio),
    bootZero: f.n(SPACE.zeroLitres), bootFull: f.n(SPACE.zeroLitres + SPACE.spanLitres), slow: f.n(PERFORMANCE.zeroSeconds), fast: f.n(PERFORMANCE.zeroSeconds - PERFORMANCE.spanSeconds), grams: f.n(EMISSIONS.zeroGrams),
  };
  return (
    <div className="wrap py-10 sm:py-14">
      <div className="grid max-w-3xl gap-10">
        <div className="-mb-8"><PageHead title={t("method.title")} lead={t("method.lead")} /></div>
        <section>
          <h2>{t("method.scoreTitle")}</h2>
          <p className="mt-2">{t("method.scoreText")}</p>
          <dl className="mt-4">{CRITERIA.map((k) => <div key={k} className="grid gap-x-8 border-t border-line py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)]"><dt className="font-bold">{t(`criterion.${k}`)}</dt><dd>{t(`method.criterion.${k}`, numbers)}</dd></div>)}</dl>
          <p className="mt-3">{t("method.missing")}</p>
          <p className="mt-3">{t("method.ties")}</p>
        </section>
        <section>
          <h2>{t("method.outTitle")}</h2>
          <p className="mt-2">{t("method.outText", { share: f.percent(MIN_DATA_SHARE) })}</p>
        </section>
        <section>
          <h2>{t("method.costTitle")}</h2>
          <p className="mt-2">{t("method.costText")}</p>
          <p className="mt-3">{t("method.costCity")}</p>
          <p className="mt-3">{t("method.costPhev", { home: f.percent(DEFAULT_HOME_CHARGE_SHARE), share: f.percent(DEFAULT_PHEV_ELECTRIC_SHARE) })}</p>
        </section>
        <section id="assumptions">
          <h2>{t("method.assumptionsTitle")}</h2>
          <p className="mt-2">{t("method.assumptionsText")}</p>
          <dl className="mt-4">
            {PRICE_KEYS.map((k) => <div key={k} className="grid gap-x-8 border-t border-line py-3.5 sm:grid-cols-[14rem_7rem_minmax(0,1fr)]"><dt>{t(`price.${k}`)}</dt><dd className="font-bold">{f.unitPrice(assumptionsFile[k].value)}</dd><dd><SourceLink source={assumptionsFile[k].source} /></dd></div>)}
          </dl>
          <h3 className="mt-8">{t("method.factorTitle")}</h3>
          <p className="mt-2">{t("method.factorText")}</p>
          <p className="mt-3 font-semibold"><FactorNote file={assumptionsFile} /></p>
          <dl className="mt-4">
            {POWERTRAINS.map((k) => { const x = assumptionsFile.realWorldFactor[k]; return <div key={k} className="grid gap-x-8 border-t border-line py-3.5 sm:grid-cols-[14rem_7rem_minmax(0,1fr)]"><dt>{t(`fuel.${k}`)}</dt><dd className="font-bold">{f.n(x?.value ?? 1, 2)}</dd><dd>{x ? <SourceLink source={x.source} /> : t("cost.factoryShort")}</dd></div>; })}
          </dl>
        </section>
        <section>
          <h2>{t("method.warnTitle")}</h2>
          <p className="mt-2">{t("method.warnText", { km: f.n(SHORT_TRIPS.maxKm), city: f.percent(SHORT_TRIPS.minCityShare), days: OLD_PRICE_DAYS })}</p>
          <p className="mt-3">{t("method.reliability")}</p>
        </section>
        <section>
          <h2>{t("method.dataTitle")}</h2>
          <p className="mt-2">{t("method.dataText")}</p>
          <p className="mt-3">{t("method.dataCount", { cars: cars.length, models: models.length })} {catalogDate && t("method.dataDate", { date: f.date(catalogDate) })}</p>
        </section>
        <section>
          <h2>{t("method.aiTitle")}</h2>
          <p className="mt-2">{t("method.aiText")} <Link href="/privacy" className="link">{t("nav.privacy")}</Link></p>
        </section>
      </div>
    </div>
  );
}
