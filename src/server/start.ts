import "server-only";
import { env } from "./env";

try {
  env();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Invalid environment variables");
  process.exit(1);
}
