import type tr from "@messages/tr.json";

/** Message keys are checked by the compiler. */
declare module "next-intl" {
  interface AppConfig { Messages: typeof tr }
}
