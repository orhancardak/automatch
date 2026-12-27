"use client";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "@/i18n/routing";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("error");
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap py-16" role="alert">
      <h1>{t("title")}</h1>
      <p className="mt-3 text-lg text-muted">{t("text")}</p>
      <p className="mt-7 flex flex-wrap gap-3"><button type="button" className="btn btn-main" onClick={reset}>{t("retry")}</button><Link href="/" className="btn">{t("home")}</Link></p>
    </div>
  );
}
