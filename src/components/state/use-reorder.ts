"use client";
import { useLayoutEffect, useRef } from "react";

const MS = 380, FARTHEST = 700;

/**
 * Rows glide from their old place to the new one when `order` changes, so the eye can follow them.
 * Children need a `data-id`. Nothing moves for visitors who asked for less motion.
 */
export function useReorder<T extends HTMLElement>(order: string) {
  const list = useRef<T>(null), last = useRef<{ order: string; tops: Map<string, number> }>(null);
  useLayoutEffect(() => {
    const rows = [...(list.current?.children ?? [])].filter((e): e is HTMLElement => e instanceof HTMLElement && !!e.dataset.id);
    const tops = new Map(rows.map((e) => [e.dataset.id!, e.offsetTop]));
    const before = last.current;
    last.current = { order, tops };
    if (!before || before.order === order || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const e of rows) {
      const from = before.tops.get(e.dataset.id!), by = from === undefined ? 0 : from - e.offsetTop;
      if (by) e.animate([{ transform: `translateY(${Math.max(-FARTHEST, Math.min(FARTHEST, by))}px)` }, { transform: "none" }], { duration: MS, easing: "cubic-bezier(.2,.7,.3,1)" });
    }
  });
  return list;
}
