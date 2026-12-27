const PATHS = {
  up: "M12 20V5M5 12l7-7 7 7", down: "M12 4v15M5 12l7 7 7-7", same: "M4 9h16M4 15h16",
  plus: "M12 5v14M5 12h14", check: "M4 12.5l5.5 5.5L20 6.5", close: "M6 6l12 12M18 6L6 18", menu: "M4 6h16M4 12h16M4 18h16",
  warn: "M12 3.5L22 20.5H2zM12 10v5M12 17.4v.4", right: "M4 12h15M12 5l7 7-7 7", left: "M20 12H5M12 5l-7 7 7 7",
  play: "M7 4.500v15l12-7.500z", pause: "M8 5v14M16 5v14", spark: "M12 3l2 6.500 7 2.500-7 2.500-2 6.500-2-6.500-7-2.500 7-2.500z",
  out: "M8 5H5v14h14v-3M12 4h8v8M20 4L10.5 13.5", pen: "M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`flex-none ${className}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
