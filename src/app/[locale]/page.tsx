import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeStart } from "@/components/home-start";
import { Icon } from "@/components/icons";
import { pageMeta } from "@/components/page-parts";
import { Link, type Locale } from "@/i18n/routing";
import { cars } from "@/server/catalog";

type Props = PageProps<"/[locale]">;
export async function generateMetadata({ params }: Props) {
  const meta = await pageMeta((await params).locale, "home", "/");
  return { ...meta, title: { absolute: meta.title as string } };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations();
  const ways = [
    { href: "/quiz", title: t("home.quiz"), text: t("home.quizText") },
    { href: "/cars", title: t("home.catalog"), text: t("home.catalogText", { n: cars.length }) },
  ] as const;
  return (
    <div className="wrap py-6 sm:py-10">
      <section className="sign px-5 py-9 max-sm:-mx-2 sm:px-12 sm:py-12">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="min-w-0"><h1>{t("home.title")}</h1><p className="mb-7 mt-3 max-w-[52ch] text-lg text-muted">{t("home.lead")}</p><HomeStart /></div>
          <nav aria-label={t("home.otherWays")} className="self-start lg:mt-4">
            <ul>
              {ways.map((w) => (
                <li key={w.href} className="border-t-2 border-line last:border-b-2">
                  <Link href={w.href} className="group flex items-center gap-5 py-6">
                    <Icon name="right" className="size-10" />
                    <span><span className="block text-2xl font-extrabold leading-tight underline-offset-4 group-hover:underline">{w.title}</span><span className="text-muted">{w.text}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
      <section className="mt-12 grid gap-8 md:grid-cols-3" aria-label={t("home.howTitle")}>
        {(["score", "reasons", "sources"] as const).map((k) => <div key={k}><h2 className="!text-xl">{t(`home.how.${k}.title`)}</h2><p className="mt-1.5 text-muted">{t(`home.how.${k}.text`)}</p></div>)}
      </section>
    </div>
  );
}
