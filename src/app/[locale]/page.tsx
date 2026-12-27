import { getTranslations, setRequestLocale } from "next-intl/server";
import { BrandMark } from "@/components/brand-mark";
import { BudgetShelf } from "@/components/budget-shelf";
import { CarPhoto, hasPhoto } from "@/components/car-photo";
import { Duel } from "@/components/duel";
import { formatters } from "@/components/format";
import { Hero } from "@/components/hero";
import { Icon } from "@/components/icons";
import { lightCar, pageMeta } from "@/components/page-parts";
import { carName } from "@/components/words";
import { Link, type Locale } from "@/i18n/routing";
import { BODY_TYPES } from "@/lib/engine/domain";
import { assumptionsFile, cars, catalogDate } from "@/server/catalog";

type Props = PageProps<"/[locale]">;
export async function generateMetadata({ params }: Props) {
  const meta = await pageMeta((await params).locale, "home", "/");
  return { ...meta, title: { absolute: meta.title as string } };
}

const QUESTIONS = ["score", "readers", "privacy", "prices", "missing", "cost", "issues", "used", "free"] as const;
const STEPS = ["write", "score", "reasons", "sources"] as const;

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations(), f = formatters(locale);
  const list = cars.map(lightCar), models = new Set(cars.map(carName)).size;
  const makes = [...new Set(cars.map((c) => c.make))].sort((a, b) => a.localeCompare(b, "tr"));
  const bodies = BODY_TYPES.flatMap((body) => { const own = cars.filter((c) => c.bodyType === body); return own[0] ? [{ body, n: own.length, car: own.find(hasPhoto) ?? own[0] }] : []; });
  return (
    <>
      <Hero cars={list} assumptions={assumptionsFile} />

      <section aria-labelledby="brands" className="wrap mt-12 sm:mt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="brands">{t("home.brands", { n: makes.length })}</h2>
          <Link href="/cars" className="link tap">{t("home.catalog", { n: models })}<Icon name="right" className="size-4" /></Link>
        </div>
        <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">
          {makes.map((make) => (
            <li key={make}><Link href={{ pathname: "/cars", query: { make } }} className="grid h-full justify-items-center gap-2 rounded-field px-1 py-4 text-center transition-colors hover:bg-soft"><BrandMark make={make} className="h-9 w-14" /><span className="font-semibold leading-tight">{make}</span></Link></li>
          ))}
        </ul>
      </section>

      <Duel cars={list} assumptions={assumptionsFile} />
      <BudgetShelf cars={list} assumptions={assumptionsFile} />

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="bodies">
        <h2 id="bodies">{t("home.bodies")}</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
          {bodies.map(({ body, n, car }, i) => (
            <li key={body} data-fuel={car.powertrain} className={i < 2 ? "col-span-2 sm:col-span-1 lg:col-span-3" : "last:max-lg:odd:col-span-2 lg:col-span-2"}>
              <Link href={{ pathname: "/cars", query: { cbody: body } }} className="tint group flex h-full flex-col justify-between gap-4 rounded-panel p-5">
                <span><span className="wide block text-xl font-extrabold leading-tight underline-offset-4 group-hover:underline">{t(`body.${body}`)}</span><span className="block leading-snug text-muted">{t(`home.bodyText.${body}`)}</span></span>
                <CarPhoto car={car} className={`mx-auto w-full transition-transform duration-300 group-hover:translate-x-2 ${i < 2 ? "max-w-sm" : "max-w-64"}`} sizes="(min-width: 64rem) 24rem, 45vw" />
                <span className="text-[0.9375rem] text-muted">{t("catalog.count", { n })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap mt-16 sm:mt-24" aria-labelledby="how">
        <h2 id="how">{t("home.howTitle")}</h2>
        <ol className="mt-7 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((k, i) => <li key={k}><span aria-hidden="true" className="wide block text-6xl font-black leading-none tracking-tighter">{i + 1}</span><span aria-hidden="true" className="lane mt-3 w-full rounded-full" /><h3 className="mt-4 text-xl">{t(`home.how.${k}.title`)}</h3><p className="mt-1.5 text-muted">{t(`home.how.${k}.text`)}</p></li>)}
        </ol>
        <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-lg"><span>{t("home.stats", { cars: cars.length, models, makes: makes.length })} {catalogDate && t("method.dataDate", { date: f.date(catalogDate) })}</span><Link href="/method" className="link tap">{t("home.toMethod")}<Icon name="right" className="size-4" /></Link></p>
      </section>

      <section className="wrap mt-16 grid gap-x-12 gap-y-6 sm:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" aria-labelledby="faq">
        <h2 id="faq">{t("faq.title")}</h2>
        <div className="border-t border-line">
          {QUESTIONS.map((k) => <details key={k} name="faq" className="faq border-b border-line"><summary>{t(`faq.${k}.q`)}<Icon name="plus" className="size-5" /></summary><p className="max-w-[68ch] pb-6 text-muted">{t(`faq.${k}.a`)}</p></details>)}
        </div>
      </section>
    </>
  );
}
