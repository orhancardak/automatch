/** Runs once when a server starts, before the first request. Wrong settings stop it there. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./server/start");
}
