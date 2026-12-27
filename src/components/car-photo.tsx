import type { Car } from "@/lib/engine/types";
import { BrandMark } from "./brand-mark";
import { PHOTOS } from "./photos";
import { carName } from "./words";

type Shown = Pick<Car, "make" | "model">;
export const hasPhoto = (c: Pick<Car, "make" | "model">) => carName(c) in PHOTOS;

/**
 * The model, not the exact package: the page says so once, near the photos. Decorative by default, because the name
 * always stands next to it. Without a free photo the mark of the maker stands in.
 */
export function CarPhoto({ car, className = "", sizes = "(min-width: 64rem) 22rem, 90vw", eager }: { car: Shown; className?: string; sizes?: string; eager?: boolean }) {
  const p = PHOTOS[carName(car)];
  if (!p) return <span className={`car-photo grid min-h-28 place-items-center opacity-45 ${className}`}><BrandMark make={car.make} className="h-14 w-24" /></span>;
  return (
    <span className={`car-photo ${className}`}>
      {/* Sized and compressed ahead of time, so the site needs no image server. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/cars/${p.file}-s.webp`} srcSet={`/cars/${p.file}-s.webp ${p.small}w, /cars/${p.file}.webp ${p.w}w`} sizes={sizes} width={p.w} height={p.h} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
    </span>
  );
}
