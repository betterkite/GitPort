import type { CSSProperties } from "react";

const paths = {
  chart: "M4 3v18h17M8 16v-5M13 16V6M18 16V9",
  plug: "M8 3v5M16 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  projects: "M3 7V4h6l2 3h10v13H3z",
  tasks: "M8 5H4v16h16V5h-4M9 3h6v4H9zM8 12l2 2 5-5M8 18h8",
  github:
    "M9 19c-4 1-4-2-6-2m12 5v-4c0-1-.3-2-1-2 4-.5 6-2 6-6 0-1-1-3-2-4 0-1 0-2-.5-3-2 0-3 1-4 1-2-.5-4-.5-6 0-1 0-2-1-4-1-.5 1-.5 2-.5 3-1 1-2 3-2 4 0 4 2 5.5 6 6-1 1-1 2-1 3v3",
  queue: "M5 5h16M5 12h16M5 19h16M2 5h.01M2 12h.01M2 19h.01",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z",
  plus: "M12 5v14M5 12h14",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  refresh: "M20 8a8 8 0 1 0 0 8M20 3v5h-5",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M5 5l14 14M19 5 5 19",
  branch:
    "M6 3v12M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M18 9c0 5-12 1-12 6",
  shield: "M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7zM8 12l3 3 5-6",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l4 2",
} as const;

export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 18,
  style,
  className = "",
}: {
  name: IconName;
  size?: number;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d={paths[name]} />
    </svg>
  );
}
