import localFont from "next/font/local";

/**
 * Archivo (SIL Open Font License, public/fonts/OFL.txt), with a width axis: headings are set wide, text normal.
 * Two files: the second one carries ğ, ş, İ. No automatic fallback on either,
 * otherwise a system font would take those letters before the second file is reached.
 */
const latin = localFont({
  src: "../../public/fonts/archivo-latin.woff2", weight: "100 900", variable: "--font-archivo", display: "swap", adjustFontFallback: false,
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
const latinExt = localFont({
  src: "../../public/fonts/archivo-latin-ext.woff2", weight: "100 900", variable: "--font-archivo-ext", display: "swap", adjustFontFallback: false,
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
export const fontClass = `${latin.variable} ${latinExt.variable}`;
