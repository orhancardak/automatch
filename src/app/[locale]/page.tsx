import { getTranslations, setRequestLocale } from "next-intl/server";
import { CarShape } from "@/components/car-shape";
import { exampleCars } from "@/components/example";
import { HomeStart } from "@/components/home-start";
import { Icon } from "@/components/icons";
import { LiveExample } from "@/components/live-example";
import { lightCar, pageMeta } from "@/components/page-parts";
import { Link, type Locale } from "@/i18n/routing";
import { BODY_TYPES } from "@/lib/engine/domain";
import { assumptionsFile, cars } from "@/server/catalog";

type Props = PageProps<"/[locale]">;
export async function generateMetadata({ params }: Props) {
  const meta = await pageMeta((await params).locale, "home", "/");
  return { ...meta, title: { absolute: meta.title as string } };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations();
  const bodies = BODY_TYPES.map((body) => ({ body, n: cars.filter((c) => c.bodyType === body).length })).filter((b) => b.n > 0);
  return (
    <div className="wrap py-4 sm:py-8">
      <section className="sign px-5 py-7 max-sm:-mx-3 sm:px-10 sm:py-10">
        <HomeStart
          title={<><h1>{t("home.title")}</h1><p className="mb-5 mt-2.5 max-w-[46ch] text-lg leading-snug text-muted">{t("home.lead")}</p></>}
          aside={<LiveExample cars={exampleCars(cars, assumptionsFile).map(lightCar)} assumptions={assumptionsFile} />}
        />
      </section>

      <section className="mt-12" aria-labelledby="bodies">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="bodies">{t("home.bodies")}</h2>
          <Link href="/cars" className="link tap">{t("home.catalog", { n: cars.length })}<Icon name="right" className="size-4" /></Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 lg:flex lg:gap-x-8">
          {bodies.map(({ body, n }) => (
            <li key={body} className="lg:max-w-64 lg:flex-1">
              <Link href={{ pathname: "/cars", query: { cbody: body } }} className="group block py-3">
                <CarShape body={body} className="w-full" />
                <span className="mt-2 block text-lg font-bold leading-tight underline-offset-4 group-hover:underline">{t(`body.${body}`)}</span>
                <span className="block leading-snug text-muted">{t(`home.bodyText.${body}`)}</span>
                <span className="block text-[0.9375rem] text-muted">{t("catalog.count", { n })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 grid gap-8 border-t border-line pt-10 md:grid-cols-3" aria-label={t("home.howTitle")}>
        {(["score", "reasons", "sources"] as const).map((k) => <div key={k}><h2 className="!text-xl">{t(`home.how.${k}.title`)}</h2><p className="mt-1.5 text-muted">{t(`home.how.${k}.text`)}</p></div>)}
      </section>
    </div>
  );
}
