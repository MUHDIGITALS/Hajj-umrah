/** Illustrated placeholder for a photograph the client still needs to supply. */
export function MadinahArt() {
  return (
    <div className="art art--madinah" role="img" aria-label="Illustration of Al-Masjid an-Nabawi with its green dome. A photograph will replace this.">
      <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="mdSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E9EFE8" />
            <stop offset="0.65" stopColor="#F3E7CB" />
            <stop offset="1" stopColor="#E5C578" />
          </linearGradient>
          <pattern id="mdStar" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M24 2L46 24L24 46L2 24Z" fill="none" stroke="#C99A36" strokeOpacity=".28" />
            <circle cx="24" cy="24" r="7" fill="none" stroke="#C99A36" strokeOpacity=".22" />
          </pattern>
        </defs>
        <rect width="640" height="480" fill="url(#mdSky)" />
        <rect width="640" height="480" fill="url(#mdStar)" />
        <g fill="#101D2B">
          <rect x="90" y="190" width="22" height="190" />
          <path d="M86 190l15-46 15 46z" />
          <rect x="528" y="190" width="22" height="190" />
          <path d="M524 190l15-46 15 46z" />
          <rect x="150" y="300" width="340" height="80" />
        </g>
        <g>
          <rect x="298" y="256" width="44" height="50" fill="#0A6B4E" />
          <path d="M276 262c0-48 18-76 44-86 26 10 44 38 44 86z" fill="#0A6B4E" />
          <path d="M276 262c0-48 18-76 44-86 26 10 44 38 44 86z" fill="none" stroke="#C99A36" strokeWidth="2" />
          <rect x="319" y="146" width="2" height="30" fill="#C99A36" />
          <circle cx="320" cy="142" r="5" fill="#C99A36" />
        </g>
        <g fill="#E5C578" fillOpacity=".7">
          <path d="M180 380v-38a14 14 0 0 1 28 0v38z" />
          <path d="M240 380v-38a14 14 0 0 1 28 0v38z" />
          <path d="M372 380v-38a14 14 0 0 1 28 0v38z" />
          <path d="M432 380v-38a14 14 0 0 1 28 0v38z" />
        </g>
        <rect y="380" width="640" height="100" fill="#07131F" />
        <path d="M0 384h640" stroke="#C99A36" strokeWidth="2" />
      </svg>
    </div>
  );
}

export function GeometricPanel({ className = "" }: { className?: string }) {
  return (
    <svg className={`geo ${className}`} aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id="geoStar" width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M12 12H60V60H12Z" fill="none" stroke="#C99A36" strokeOpacity=".3" strokeWidth="1.1" />
          <path d="M36 3L69 36L36 69L3 36Z" fill="none" stroke="#C99A36" strokeOpacity=".3" strokeWidth="1.1" />
          <circle cx="36" cy="36" r="10" fill="none" stroke="#C99A36" strokeOpacity=".26" strokeWidth="1.1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#geoStar)" />
    </svg>
  );
}
