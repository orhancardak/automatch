"use client";
import { useLayoutEffect, useRef } from "react";

const MS = 380, FARTHEST = 700;

/**
 * Rows and cards glide from their old place to the new one when `order` changes, so the eye can follow them.
 * Children need a `data-id`. Nothing moves for visitors who asked for less motion.
 */
export function useReorder<T extends HTMLElement>(order: string) {
  const list = useRef<T>(null), last = useRef<{ order: string; places: Map<string, [number, number]> }>(null);
  useLayoutEffect(() => {
    const rows = [...(list.current?.children ?? [])].filter((e): e is HTMLElement => e instanceof HTMLElement && !!e.dataset.id);
    const places = new Map(rows.map((e) => [e.dataset.id!, [e.offsetLeft, e.offsetTop] as [number, number]]));
    const before = last.current;
    last.current = { order, places };
    if (!before || before.order === order || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const e of rows) {
      const from = before.places.get(e.dataset.id!);
      if (!from) continue;
      const [x, y] = [from[0] - e.offsetLeft, from[1] - e.offsetTop].map((v) => Math.max(-FARTHEST, Math.min(FARTHEST, v)));
      if (x || y) e.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: MS, easing: "cubic-bezier(.2,.7,.3,1)" });
    }
  });
  return list;
}
