import type { ReactNode } from "react";

type IconProps = { size?: number; color?: string; strokeWidth?: number };

/** Brand mark (kept from the original design). */
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M13 80V48C13 28 29 13 50 5C71 13 87 28 87 48V80" fill="none" stroke="#C99A4A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 80V50C20 33 33 20 50 13C67 20 80 33 80 50V80" fill="none" stroke="#C99A4A" strokeWidth="1.2" strokeOpacity=".7" />
      <g fill="#064B37">
        <path d="M36 66C36 50 42 42 50 39C58 42 64 50 64 66Z" />
        <rect x="49.2" y="30" width="1.6" height="9" />
        <path d="M52.6 28.2A3.4 3.4 0 1 1 48.4 24.2A2.6 2.6 0 1 0 52.6 28.2Z" fill="#C99A4A" />
        <rect x="23" y="42" width="5.4" height="24" />
        <path d="M22.4 42L25.7 34L29 42Z" />
        <rect x="71.6" y="42" width="5.4" height="24" />
        <path d="M71 42L74.3 34L77.6 42Z" />
        <path d="M28.4 66C28.4 58 32 54 36 54C40 54 43 58 43 66Z" fillOpacity=".92" />
        <path d="M57 66C57 58 60 54 64 54C68 54 71.6 58 71.6 66Z" fillOpacity=".92" />
        <rect x="23" y="66" width="54" height="8" />
        <path d="M18 74C26 70 32 76 38 76L38 80L18 80Z" />
        <path d="M82 74C74 70 68 76 62 76L62 80L82 80Z" />
      </g>
      <path d="M6 88C28 76 52 94 94 72" fill="none" stroke="#C99A4A" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 94C38 86 62 98 90 82" fill="none" stroke="#E3C98F" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".85" />
    </svg>
  );
}

/* Search-bar field icons (original artwork, now sized by prop). */
export function KaabaIcon({ size = 48 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true" style={{ flex: "none" }}>
      <polygon points="5,17 30,6 55,17 30,29" fill="#064B37" />
      <polygon points="5,17 30,29 30,56 5,45" fill="#064B37" />
      <polygon points="30,29 55,17 55,45 30,56" fill="#064B37" fillOpacity=".86" />
      <path d="M5 25.5L30 37.5L55 25.5" fill="none" stroke="#C99A4A" strokeWidth="2.4" />
      <path d="M30 37.5V56" stroke="#C99A4A" strokeWidth="2" />
      <path d="M14 38.5L22 42.5V52L14 48Z" fill="#C99A4A" fillOpacity=".9" />
    </svg>
  );
}

export function CalendarIcon({ size = 40 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 42" aria-hidden="true" style={{ flex: "none" }}>
      <rect x="2" y="6" width="36" height="34" rx="5" fill="none" stroke="#064B37" strokeWidth="3" />
      <path d="M2 16H38" stroke="#064B37" strokeWidth="3" />
      <path d="M11 2V10M29 2V10" stroke="#064B37" strokeWidth="3.4" strokeLinecap="round" />
      <g fill="#064B37">
        <rect x="8" y="21" width="5" height="4" rx="1" />
        <rect x="17.5" y="21" width="5" height="4" rx="1" />
        <rect x="27" y="21" width="5" height="4" rx="1" />
        <rect x="8" y="28" width="5" height="4" rx="1" />
        <rect x="17.5" y="28" width="5" height="4" rx="1" />
        <rect x="27" y="28" width="5" height="4" rx="1" />
      </g>
    </svg>
  );
}

export function PeopleIcon({ size = 44 }: IconProps) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 50 40" aria-hidden="true" style={{ flex: "none" }}>
      <g fill="#064B37">
        <circle cx="25" cy="10" r="7.2" />
        <path d="M11.5 34C11.5 24.6 17.4 20 25 20C32.6 20 38.5 24.6 38.5 34Z" />
        <circle cx="8.5" cy="14.5" r="5.2" />
        <path d="M0 33C0 26 3.6 22 9 22C10.6 22 12 22.3 13.2 23C10.6 25.6 9.5 29 9.5 33Z" />
        <circle cx="41.5" cy="14.5" r="5.2" />
        <path d="M50 33C50 26 46.4 22 41 22C39.4 22 38 22.3 36.8 23C39.4 25.6 40.5 29 40.5 33Z" />
      </g>
    </svg>
  );
}

export type IconName =
  | "shield" | "headset" | "plane" | "handshake" | "menu" | "close" | "check" | "chevron" | "chevron-right"
  | "arrow" | "search" | "book" | "file" | "suitcase" | "bell" | "moon" | "star" | "alert" | "phone" | "mail"
  | "pin" | "home" | "user" | "calendar" | "lifebuoy" | "clipboard" | "folder" | "plus" | "minus" | "info";

const paths: Record<IconName, ReactNode> = {
  shield: (<><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></>),
  headset: (<><path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" /><path d="M21 16v2a4 4 0 0 1-4 4h-5" /></>),
  plane: <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />,
  handshake: (<><path d="m11 17 2 2a1 1 0 1 0 3-3" /><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" /><path d="m21 3 1 11h-2" /><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" /><path d="M3 4h8" /></>),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  chevron: <path d="M5 9l7 7 7-7" />,
  "chevron-right": <path d="m9 18 6-6-6-6" />,
  arrow: (<><path d="M4 12h16" /><path d="M13 5l7 7-7 7" /></>),
  search: (<><circle cx="10.5" cy="10.5" r="7" /><path d="M16 16L21 21" /></>),
  book: (<><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></>),
  file: (<><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" /><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8" /></>),
  suitcase: (<><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /><rect x="2" y="6" width="20" height="14" rx="2" /></>),
  bell: (<><path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" /></>),
  moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  star: <path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z" />,
  alert: (<><path d="M12 9v4M12 17h.01" /><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /></>),
  phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />,
  mail: (<><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>),
  pin: (<><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>),
  home: (<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  lifebuoy: (<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" /><path d="m4.93 4.93 4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24" /></>),
  clipboard: (<><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></>),
  folder: <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  info: (<><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></>),
};

export function Icon({ name, size = 24, color = "currentColor", strokeWidth = 1.7 }: IconProps & { name: IconName }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flex: "none" }}
    >
      {paths[name]}
    </svg>
  );
}
