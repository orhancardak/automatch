import localFont from "next/font/local";

/**
 * Marcellus for headings and numbers on show, with digits from Tenor Sans because a Marcellus 1 reads as an I. Archivo for everything else. All SIL Open Font License (public/fonts/OFL.txt).
 * Two files each: the second one carries ğ, ş, İ. No automatic fallback on either,
 * otherwise a system font would take those letters before the second file is reached.
 */
const text = localFont({ src: "../../public/fonts/archivo-latin.woff2", weight: "100 900", variable: "--font-archivo", display: "swap", adjustFontFallback: false });
const textExt = localFont({ src: "../../public/fonts/archivo-latin-ext.woff2", weight: "100 900", variable: "--font-archivo-ext", display: "swap", adjustFontFallback: false });
const show = localFont({ src: "../../public/fonts/marcellus-latin.woff2", weight: "400", variable: "--font-marcellus", display: "swap", adjustFontFallback: false });
const showExt = localFont({ src: "../../public/fonts/marcellus-latin-ext.woff2", weight: "400", variable: "--font-marcellus-ext", display: "swap", adjustFontFallback: false });
const digits = localFont({
  src: "../../public/fonts/tenor-digits.woff2", weight: "400", variable: "--font-digits", display: "swap", adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+2C-39" }],
});
export const fontClass = `${text.variable} ${textExt.variable} ${show.variable} ${showExt.variable} ${digits.variable}`;
