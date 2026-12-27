import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="wrap py-16">
      <title>{t("title")}</title>
      <h1>{t("title")}</h1>
      <p className="mt-3 text-lg text-muted">{t("text")}</p>
      <p className="mt-7 flex flex-wrap gap-3"><Link href="/" className="btn btn-main">{t("home")}</Link><Link href="/cars" className="btn">{t("cars")}</Link></p>
    </div>
  );
}
