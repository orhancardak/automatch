import localFont from "next/font/local";

/**
 * Overpass (SIL Open Font License, public/fonts/OFL.txt), drawn after highway sign lettering.
 * Two files: the second one carries ğ, ş, İ. No automatic fallback on either,
 * otherwise a system font would take those letters before the second file is reached.
 */
/** The font's own metrics put capitals a little high in buttons. */
const latin = localFont({
  src: "../../public/fonts/overpass-latin.woff2", weight: "100 900", variable: "--font-overpass",
  display: "swap", adjustFontFallback: false,
  declarations: [{ prop: "ascent-override", value: "95%" }, { prop: "descent-override", value: "31%" }, { prop: "line-gap-override", value: "0%" }],
});
const latinExt = localFont({
  src: "../../public/fonts/overpass-latin-ext.woff2", weight: "100 900", variable: "--font-overpass-ext",
  display: "swap", adjustFontFallback: false,
  declarations: [{ prop: "ascent-override", value: "95%" }, { prop: "descent-override", value: "31%" }, { prop: "line-gap-override", value: "0%" }],
});
export const fontClass = `${latin.variable} ${latinExt.variable}`;
