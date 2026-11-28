import { useState } from "react";

/** Minaret with tiered balconies and a gold finial. */
function Minaret({ x, h = 250 }: { x: number; h?: number }) {
  const top = 380 - h;
  return (
    <g>
      <rect x={x - 9} y={top + 40} width="18" height={h - 40} fill="#F4EAD2" />
      <rect x={x - 9} y={top + 40} width="6" height={h - 40} fill="#E3D4AE" />
      <rect x={x - 14} y={top + 70} width="28" height="7" fill="#C99A36" />
      <rect x={x - 12} y={top + 40} width="24" height="6" fill="#E5C578" />
      <path d={`M${x - 11} ${top + 40}h22l-3-18h-16z`} fill="#F4EAD2" />
      <path d={`M${x - 8} ${top + 22}c0-10 4-16 8-24c4 8 8 14 8 24z`} fill="#0A6B4E" />
      <rect x={x - 1} y={top - 14} width="2" height="14" fill="#C99A36" />
      <circle cx={x} cy={top - 16} r="3.4" fill="#C99A36" />
    </g>
  );
}

/** Al-Masjid an-Nabawi with its Green Dome. Drop a photo at /public/madinah.jpg to use it instead. */
export function MadinahArt() {
  const [photo, setPhoto] = useState(true);
  if (photo) {
    return (
      <div className="art art--madinah art--photo">
        <img src="/madinah.jpg" alt="Al-Masjid an-Nabawi and its Green Dome in Madinah" loading="lazy" decoding="async" onError={() => setPhoto(false)} />
      </div>
    );
  }
  return (
    <div className="art art--madinah" role="img" aria-label="Al-Masjid an-Nabawi in Madinah with its Green Dome and minarets">
      <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="mdSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1B3550" />
            <stop offset="0.45" stopColor="#6E7F8C" />
            <stop offset="0.78" stopColor="#F0D79A" />
            <stop offset="1" stopColor="#F7E4B4" />
          </linearGradient>
          <radialGradient id="mdGlow" cx="0.5" cy="0.62" r="0.5">
            <stop offset="0" stopColor="#FFF3CF" stopOpacity=".9" />
            <stop offset="1" stopColor="#FFF3CF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mdDome" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0F8A64" />
            <stop offset="0.55" stopColor="#0A6B4E" />
            <stop offset="1" stopColor="#074A37" />
          </linearGradient>
          <pattern id="mdStar" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M24 2L46 24L24 46L2 24Z" fill="none" stroke="#F7E4B4" strokeOpacity=".12" />
          </pattern>
        </defs>
        <rect width="640" height="480" fill="url(#mdSky)" />
        <rect width="640" height="480" fill="url(#mdStar)" />
        <rect width="640" height="480" fill="url(#mdGlow)" />
        <g fill="#FFF6DD" fillOpacity=".8">
          <circle cx="70" cy="60" r="1.6" /><circle cx="150" cy="104" r="1.2" /><circle cx="520" cy="70" r="1.6" />
          <circle cx="590" cy="130" r="1.2" /><circle cx="400" cy="46" r="1.2" /><circle cx="250" cy="40" r="1.4" />
        </g>

        <Minaret x={96} h={260} />
        <Minaret x={176} h={230} />
        <Minaret x={464} h={230} />
        <Minaret x={544} h={260} />

        {/* prayer hall */}
        <rect x="120" y="296" width="400" height="86" fill="#F4EAD2" />
        <rect x="120" y="296" width="400" height="8" fill="#C99A36" />
        <rect x="120" y="304" width="400" height="4" fill="#E3D4AE" />
        <g fill="#0F2233">
          {[146, 192, 238, 372, 418, 464].map((x) => (
            <path key={x} d={`M${x} 382v-44a15 15 0 0 1 30 0v44z`} />
          ))}
        </g>
        <g fill="#E5C578" fillOpacity=".55">
          {[146, 192, 238, 372, 418, 464].map((x) => (
            <path key={x} d={`M${x + 5} 382v-40a10 10 0 0 1 20 0v40z`} />
          ))}
        </g>

        {/* central block and Green Dome */}
        <rect x="268" y="250" width="104" height="132" fill="#F4EAD2" />
        <rect x="268" y="250" width="104" height="7" fill="#C99A36" />
        <path d="M290 382v-52a30 30 0 0 1 60 0v52z" fill="#0F2233" />
        <path d="M296 382v-48a24 24 0 0 1 48 0v48z" fill="#E5C578" fillOpacity=".5" />
        <rect x="292" y="222" width="56" height="30" fill="#EFE3C4" />
        <path d="M280 224c0-56 18-92 40-104c22 12 40 48 40 104z" fill="url(#mdDome)" />
        <path d="M280 224c0-56 18-92 40-104c22 12 40 48 40 104z" fill="none" stroke="#C99A36" strokeWidth="2" />
        <path d="M320 120v104" stroke="#074A37" strokeWidth="1.2" strokeOpacity=".6" />
        <rect x="319" y="86" width="2" height="34" fill="#C99A36" />
        <circle cx="320" cy="82" r="6" fill="#C99A36" />
        <path d="M314 82a7 7 0 1 0 9-6.6a5.2 5.2 0 1 1-9 6.6z" fill="#FFF3CF" />

        {/* courtyard and shade canopies */}
        <rect y="382" width="640" height="98" fill="#D9C7A0" />
        <path d="M0 382h640" stroke="#C99A36" strokeWidth="2" />
        <g>
          {[70, 170, 470, 570].map((x) => (
            <g key={x}>
              <rect x={x - 2} y="404" width="4" height="40" fill="#8A7A56" />
              <path d={`M${x - 34} 410c6-22 62-22 68 0z`} fill="#FBF4E2" stroke="#C99A36" />
            </g>
          ))}
        </g>
        <rect y="448" width="640" height="32" fill="#07131F" />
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
