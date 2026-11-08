export function WarehouseIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 720 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="roof" x1="140" y1="100" x2="520" y2="330" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="wall" x1="180" y1="260" x2="480" y2="410" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id="truck" x1="170" y1="360" x2="330" y2="440" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#BFDBFE" />
        </linearGradient>
        <linearGradient id="container" x1="480" y1="270" x2="620" y2="370" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2DD4BF" />
          <stop offset="1" stopColor="#0F766E" />
        </linearGradient>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#0F172A" floodOpacity="0.18" />
        </filter>
        <filter id="softshadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0F172A" floodOpacity="0.12" />
        </filter>
      </defs>

      <g opacity="0.18" stroke="#BFDBFE">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={`h${i}`} d={`M40 ${120 + i * 70}H680`} strokeDasharray="4 8" />
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={`v${i}`} d={`M${80 + i * 80} 60V480`} strokeDasharray="4 8" />
        ))}
      </g>

      <ellipse cx="360" cy="438" rx="280" ry="54" fill="#0F172A" fillOpacity="0.08" />

      {/* Warehouse */}
      <g filter="url(#shadow)">
        <path d="M150 258L360 150L570 258V392L360 500L150 392V258Z" fill="#1E40AF" fillOpacity="0.08" />
        <path d="M176 266L360 172L544 266L360 360L176 266Z" fill="url(#roof)" />
        <path d="M176 266V376L360 470V360L176 266Z" fill="url(#wall)" />
        <path d="M544 266V376L360 470V360L544 266Z" fill="#DBEAFE" />
        <path d="M176 266L360 360L544 266" stroke="#93C5FD" strokeWidth="2" />
        <path d="M360 172V360" stroke="#93C5FD" strokeWidth="1" strokeOpacity="0.5" />
        <path d="M240 222L360 282L480 222" stroke="#BFDBFE" strokeWidth="2" strokeLinecap="round" />

        {/* Dock doors */}
        {[260, 312, 364, 416].map((x, index) => (
          <g key={x}>
            <path
              d={`M${x} ${324 + (x - 260) * 0.5}V${386 + (x - 260) * 0.5}L${x + 38} ${405 + (x - 260) * 0.5}V${343 + (x - 260) * 0.5}L${x} ${324 + (x - 260) * 0.5}Z`}
              fill={index === 2 ? '#F59E0B' : '#1E3A8A'}
              fillOpacity={index === 2 ? 0.9 : 0.92}
            />
            <path
              d={`M${x + 5} ${339 + (x - 260) * 0.5}V${386 + (x - 260) * 0.5}H${x + 33}V${354 + (x - 260) * 0.5}`}
              stroke="#93C5FD"
              strokeWidth="1.5"
              strokeOpacity="0.55"
            />
          </g>
        ))}
        <path d="M176 306L360 400L544 306" stroke="#93C5FD" strokeWidth="1.5" strokeOpacity="0.5" />

        {/* Sign */}
        <circle cx="360" cy="228" r="17" fill="#EFF6FF" />
        <path d="M351 234L360 214L369 234L360 240L351 234Z" fill="#2563EB" />
        <path d="M360 219L365 224L360 229L355 224L360 219Z" fill="#EFF6FF" />
      </g>

      {/* Pallet stacks */}
      {[
        [198, 356, 3],
        [226, 372, 2],
        [462, 348, 2],
        [492, 364, 3],
        [522, 380, 1],
      ].map(([x, y, count], stack) => (
        <g key={stack} filter="url(#softshadow)">
          {Array.from({ length: Number(count) }).map((_, i) => (
            <g key={i}>
              <path
                d={`M${Number(x)} ${Number(y) - i * 18}l18 -9 18 9 -18 9 -18 -9Z`}
                fill="#FCD9A8"
              />
              <path
                d={`M${Number(x)} ${Number(y) - i * 18}l18 -9 18 9v12l-18 9 -18 -9V${Number(y) - i * 18}Z`}
                fill="#E8B87F"
              />
              <path
                d={`M${Number(x) + 18} ${Number(y) - i * 18 - 9}l18 9v12l-18 9v-30Z`}
                fill="#C98F54"
              />
            </g>
          ))}
        </g>
      ))}

      {/* Truck */}
      <g filter="url(#shadow)">
        <path d="M112 400L196 358L286 402L202 446L112 400Z" fill="url(#truck)" />
        <path d="M112 400V424L202 468V446L112 400Z" fill="#93C5FD" />
        <path d="M202 446L286 402V426L202 468V446Z" fill="#60A5FA" />
        <path d="M196 358L222 345L312 389L286 402L196 358Z" fill="#FFFFFF" />
        <path d="M222 345L222 369L312 413V389L222 345Z" fill="#BFDBFE" />
        <path d="M128 408L176 384L214 403L166 428L128 408Z" fill="#1E40AF" fillOpacity="0.85" />
        <circle cx="154" cy="438" r="10" fill="#0F172A" />
        <circle cx="154" cy="438" r="4" fill="#94A3B8" />
        <circle cx="238" cy="424" r="10" fill="#0F172A" />
        <circle cx="238" cy="424" r="4" fill="#94A3B8" />
        <circle cx="126" cy="414" r="3" fill="#FDE68A" />
      </g>

      {/* Containers */}
      <g filter="url(#shadow)">
        <path d="M500 286L566 252L632 286L566 320L500 286Z" fill="url(#container)" />
        <path d="M500 286V330L566 364V320L500 286Z" fill="#0F766E" />
        <path d="M632 286V330L566 364V320L632 286Z" fill="#115E59" />
        {[516, 536, 556, 576, 596, 616].map((x) => (
          <path key={x} d={`M${x} ${296 + (x - 500) * 0.5}V${339 + (x - 500) * 0.5}`} stroke="#5EEAD4" strokeWidth="1" strokeOpacity="0.4" />
        ))}
      </g>

      {/* Forklift */}
      <g filter="url(#softshadow)">
        <path d="M420 420L454 404L488 421L454 437L420 420Z" fill="#FBBF24" />
        <path d="M420 420V438L454 455V437L420 420Z" fill="#D97706" />
        <path d="M454 437L488 421V439L454 455V437Z" fill="#F59E0B" />
        <path d="M436 404V370L445 366V406" stroke="#334155" strokeWidth="4" />
        <path d="M445 406L462 398V384L445 392" stroke="#475569" strokeWidth="4" />
        <circle cx="434" cy="444" r="7" fill="#0F172A" />
        <circle cx="466" cy="430" r="7" fill="#0F172A" />
      </g>

      {/* Trees */}
      {[
        [96, 300, 1],
        [640, 250, 0.85],
        [612, 396, 0.7],
        [84, 378, 0.65],
      ].map(([x, y, scale], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
          <rect x="-3" y="0" width="6" height="30" rx="3" fill="#92400E" />
          <circle cx="0" cy="-12" r="22" fill="#34D399" />
          <circle cx="-12" cy="0" r="16" fill="#10B981" />
          <circle cx="13" cy="-2" r="17" fill="#6EE7B7" />
        </g>
      ))}

      {/* Pins */}
      <g filter="url(#softshadow)">
        <path d="M332 334c0-9 7-16 16-16s16 7 16 16c0 10-16 26-16 26s-16-16-16-26Z" fill="#2563EB" transform="translate(-44 -48)" />
        <circle cx="304" cy="290" r="5" fill="white" />
        <path d="M492 306c0-8 6-14 14-14s14 6 14 14c0 9-14 22-14 22s-14-13-14-22Z" fill="#2563EB" />
        <circle cx="506" cy="306" r="4" fill="white" />
      </g>

      <path
        d="M120 470C220 490 500 492 620 460"
        stroke="#BFDBFE"
        strokeWidth="2"
        strokeDasharray="5 9"
        strokeOpacity="0.7"
      />
    </svg>
  );
}
