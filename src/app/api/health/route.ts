import { catalogDate } from "@/server/catalog";
import { env } from "@/server/env";
import { json } from "@/server/http";
import { version } from "../../../../package.json";

/** aiEnabled is a setting of the running server, so this must not be fixed at build time. */
export const dynamic = "force-dynamic";

export const GET = () => json({ version, catalogDate, aiEnabled: env().AI_ENABLED }, crypto.randomUUID());
