/**
 * Photos from Wikimedia Commons with the background removed. Authors and licences are in photo-credits.ts and on /photos.
 * Files: public/cars/<file>.webp and the smaller <file>-s.webp.
 */
export interface Photo { file: string; w: number; h: number; small: number }
export const PHOTOS: Record<string, Photo> = {
  "Togg T10F": { file: "togg-t10f", w: 1200, h: 531, small: 560 },
  "Togg T10X": { file: "togg-t10x", w: 1200, h: 644, small: 560 },
};
