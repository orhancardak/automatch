import type { BodyType } from "@/lib/engine/types";

/**
 * Our own side views, one per body type, nose to the right, drawn to a common scale of about 2 cm per unit,
 * so an MPV really stands taller than a saloon. Nobody's car: no badge, no maker's lines.
 */
interface Shape {
  /** From the rear sill over the roof to the front sill. The wheel arches are added below. */
  outline: string; sill: number;
  /** Rear and front wheel. */
  wheels: [number, number]; r: number;
  glass: string;
  /** Pillars across the glass, door gaps, creases, roof rails. */
  pillars: string; lines: string; rails?: string;
  /** Unpainted lower edge. */
  clad?: string;
  handles: [number, number][]; lamp: string; tail: string;
}
const GROUND = 90;
const SHAPES: Record<BodyType, Shape> = {
  hatchback: {
    outline: "M27 78C23 72 22 63 23 55C24 47 28 43 32 38C36 30 42 23 48 20C62 15 84 14 104 15C126 17 143 28 158 41C178 43 197 46 208 51C215 55 217 63 216 72C216 76 214 78 211 78", sill: 78,
    wheels: [59, 179], r: 16,
    glass: "M43 40C46 32 50 27 56 25C70 21.500 86 20.500 102 21.500C120 23 133 30 145 41z",
    pillars: "M97 21L99 41", lines: "M99 41C101 53 100 66 97 74M150 42C152 54 150 64 146 71M57 41C58 46 60 50 64 54M31 52C80 47 150 47 206 55M80 74H150",
    handles: [[84, 49], [134, 50]], lamp: "M197 51C205 53 210 56 212 61L201 58z", tail: "M27 48L36 46L35 57L24 58z",
  },
  sedan: {
    outline: "M10 78C6 72 5 60 7 51C8 46 12 44 18 43L45 41C60 28 76 20 100 19C126 18.500 145 29 162 42C186 43 210 46 223 52C231 56 233 64 232 72C232 76 230 78 227 78", sill: 78,
    wheels: [54, 190], r: 16,
    glass: "M58 42C68 33 80 26 100 25.500C122 25.500 137 33 149 42.500z",
    pillars: "M100 25L101 42.500", lines: "M101 42.500C103 54 102 66 99 74M154 43C157 55 155 65 151 72M62 42C63 47 63 51 68 55M14 52C70 47 160 47 221 56M78 74H164",
    handles: [[86, 50], [138, 51]], lamp: "M211 52C220 54 226 57 228 62L216 59z", tail: "M8 50L25 48L23 55L7 58z",
  },
  suv: {
    outline: "M19 76C15 68 15 52 16 41C17 28 20 16 26 9C34 5.500 62 4 98 5C119 6 134 16 149 33C178 34 201 35 212 40C221 44 223 54 222 67C222 74 220 76 217 76", sill: 76,
    wheels: [58, 182], r: 20,
    glass: "M29 33C30 22 32 15.500 36 13C56 10.500 80 10.500 98 11.500C114 13 126 21 137 33z",
    pillars: "M62 11L61 33M100 11.500L102 33", lines: "M102 33C104 47 103 59 100 67M142 34C145 46 144 54 138 62M61 33C61 39 62 42 66 46M20 45H212",
    rails: "M40 6V1.500H104L112 6.500", clad: "M82 66.500H158V76H82zM17 64H35V76H20zM206 62H222L221 76H206z", handles: [[88, 42], [130, 42]], lamp: "M200 41C210 42 216 45 218 51L203 49z", tail: "M17 36L27 34L26 52L16 53z",
  },
  wagon: {
    outline: "M10 78C6 72 5 60 7 50C10 39 17 28 26 21C40 18 74 17 104 19C128 20.500 146 30 162 42C186 43 210 46 223 52C231 56 233 64 232 72C232 76 230 78 227 78", sill: 78,
    wheels: [54, 190], r: 16,
    glass: "M21 42C25 34 29 29 34 27C56 24 84 24 104 25C123 26.500 137 33 149 42.500z",
    pillars: "M57 24.500L55 42M102 25L104 42.500", lines: "M104 42.500C106 54 105 66 102 74M154 43C157 55 155 65 151 72M56 42C57 47 60 51 66 55M12 53C70 48 160 47 221 56M78 74H164",
    handles: [[89, 50], [139, 51]], lamp: "M211 52C220 54 226 57 228 62L216 59z", tail: "M10 44L22 43L20 57L7 58z",
  },
  mpv: {
    outline: "M17 78C14 70 13 50 14 34C15 21 19 11 26 8C48 5 86 5 110 7C138 10 160 25 181 44C197 46 210 49 218 54C224 58 226 65 225 72C225 76 223 78 220 78", sill: 78,
    wheels: [53, 186], r: 16,
    glass: "M23 37C23 26 25 17 30 14C54 11 86 11 109 13C130 16 147 26 163 41z",
    pillars: "M62 12L61 38M112 13L115 39", lines: "M61 38V74M115 39C117 52 116 66 113 74M167 42C168 54 165 64 160 71M20 49C70 45 150 46 215 58M75 74H160M26 43H59",
    handles: [[103, 49], [126, 50]], lamp: "M203 51C212 54 217 57 219 62L207 60z", tail: "M14 38L22 37L22 58L14 58z",
  },
};

/** Closes the outline with round wheel arches cut into the sill line. */
function bodyPath({ outline, sill, wheels: [rear, front], r }: Shape) {
  const gap = r + 3, dy = sill - (GROUND - r), half = Math.sqrt(gap * gap - dy * dy);
  const arch = (x: number) => `H${(x + half).toFixed(1)}A${gap} ${gap} 0 1 0 ${(x - half).toFixed(1)} ${sill}`;
  return `${outline}${arch(front)}${arch(rear)}z`;
}
const SPOKES = [0, 72, 144, 216, 288];

/** Decoration: the body type is always written next to it. `small` is for icon sizes, where thin lines would blur. */
export function CarShape({ body, className = "", small }: { body: BodyType; className?: string; small?: boolean }) {
  const s = SHAPES[body], y = GROUND - s.r;
  if (small) return (
    <svg viewBox="0 0 240 94" aria-hidden="true" className={`block text-accent ${className}`} fill="currentColor">
      <path fillRule="evenodd" d={`${bodyPath(s)}${s.glass}`} />
      <path d={s.pillars} stroke="currentColor" strokeWidth="6" />
      {s.wheels.map((x) => <circle key={x} cx={x} cy={y} r={s.r - 5} fill="none" stroke="currentColor" strokeWidth="8" />)}
    </svg>
  );
  return (
    <svg viewBox="0 0 240 94" aria-hidden="true" className={`block text-accent ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M2 ${GROUND + 1.5}H238`} strokeWidth="1.500" opacity=".45" />
      <path d={bodyPath(s)} className="car-paint" strokeWidth="2.600" />
      {s.rails && <path d={s.rails} />}
      <path d={s.glass} className="car-glass" />
      <path d={s.pillars} strokeWidth="3" />
      {s.clad && <path d={s.clad} fill="currentColor" opacity=".45" stroke="none" />}
      <path d={s.lines} strokeWidth="1.300" opacity=".75" />
      {s.handles.map(([x, h]) => <path key={x} d={`M${x} ${h}h9`} strokeWidth="2.600" />)}
      <path d={s.lamp} className="car-lamp" strokeWidth="1.500" /><path d={s.tail} fill="currentColor" strokeWidth="1.500" />
      {s.wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy={y} r={s.r - 1} fill="currentColor" />
          <circle cx={x} cy={y} r={s.r - 5.5} className="car-rim" stroke="none" />
          {SPOKES.map((a) => <path key={a} d={`M${x} ${y}V${y - s.r + 6}`} strokeWidth="2.400" transform={`rotate(${a} ${x} ${y})`} />)}
          <circle cx={x} cy={y} r="2.600" fill="currentColor" stroke="none" />
        </g>
      ))}
    </svg>
  );
}
