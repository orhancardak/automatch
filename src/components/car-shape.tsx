import type { BodyType } from "@/lib/engine/types";

/** Our own side views, one per body type, nose to the right: outline to the sill, windows, wheel centres, wheel radius. */
const SHAPES: Record<BodyType, { body: string; windows: string[]; wheels: [number, number]; r: number }> = {
  sedan: { body: "M7 56V43q1-8 13-9l31-3q18-17 42-17h16q24 0 41 17l27 4q15 3 16 12v9", windows: ["M62 31q14-12 31-12h4v12z", "M102 31V19h8q16 1 28 12z"], wheels: [44, 156], r: 12 },
  hatchback: { body: "M22 56l-1-17q2-11 13-22 4-4 13-4h50q19 0 36 18l27 4q15 3 16 12v9", windows: ["M38 31q3-7 8-12h28v12z", "M79 31V19h18q13 1 24 12z"], wheels: [51, 146], r: 12 },
  suv: { body: "M15 54l-1-20q2-19 13-26h78q17 0 32 20l34 4q16 3 17 13v9", windows: ["M27 27q2-9 7-13h33v13z", "M72 27V14h33q10 1 19 13z"], wheels: [46, 154], r: 14 },
  wagon: { body: "M7 56l1-19q6-15 17-22 2-2 9-2h76q24 0 41 18l26 4q15 3 16 12v9", windows: ["M23 31q4-8 10-12h23v12z", "M61 31V19h32v12z", "M98 31V19h13q15 1 28 12z"], wheels: [43, 156], r: 12 },
  mpv: { body: "M13 56l-1-28q2-21 14-22h82q22 1 44 26l22 5q14 3 14 13v6", windows: ["M22 29q1-12 7-17h24v17z", "M58 29V12h32v17z", "M95 29V12h14q13 2 27 17z"], wheels: [46, 154], r: 12 },
};

/** Decoration: the body type is always written next to it. */
export function CarShape({ body, className = "" }: { body: BodyType; className?: string }) {
  const s = SHAPES[body], [a, b] = s.wheels, y = body === "suv" ? 54 : 56, w = s.r + 3;
  return (
    <svg viewBox="0 0 200 72" aria-hidden="true" className={`block text-accent ${className}`}>
      <path fill="currentColor" d={`${s.body}H${b + w}a${w} ${w} 0 0 0-${2 * w} 0H${a + w}a${w} ${w} 0 0 0-${2 * w} 0z`} />
      {s.windows.map((d) => <path key={d} className="fill-bg" d={d} />)}
      {s.wheels.map((x) => (
        <g key={x}><circle fill="currentColor" cx={x} cy={y} r={s.r} /><circle className="fill-bg" cx={x} cy={y} r={s.r * 0.45} /></g>
      ))}
    </svg>
  );
}
