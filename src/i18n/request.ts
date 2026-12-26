import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import en from "@messages/en.json";
import tr from "@messages/tr.json";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return { locale, messages: locale === "en" ? en : tr };
});
