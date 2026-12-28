/**
 * The snow globe as an illustration: the first paint, the reduced-motion version, and the stand-in
 * wherever WebGL is missing or the guest is saving data. Same composition as the 3D scene.
 */
export function GlobeFallback({ accent }: { accent: string }) {
  return (
    <svg
      viewBox="0 0 200 212"
      className="size-full"
      role="img"
      aria-label="A snow globe with a little house inside, its windows lit"
    >
      <defs>
        <radialGradient id="hg-sky" cx="50%" cy="80%" r="75%">
          <stop offset="0" stopColor={accent} stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#1d3566" />
          <stop offset="1" stopColor="#0d1a38" />
        </radialGradient>
        <radialGradient id="hg-glass" cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="0.92" stopColor="#cfe3ff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#cfe3ff" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id="hg-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9c2a43" />
          <stop offset="1" stopColor="#4d1222" />
        </linearGradient>
        <linearGradient id="hg-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8f6420" />
          <stop offset="0.45" stopColor="#f6d98f" />
          <stop offset="1" stopColor="#a8792a" />
        </linearGradient>
        <clipPath id="hg-inside">
          <circle cx="100" cy="92" r="82" />
        </clipPath>
      </defs>

      {/* Scaled to match the 3D globe's framing, so the crossfade between them doesn't jump. */}
      <g transform="translate(100 112) scale(0.86) translate(-100 -112)">
        <g clipPath="url(#hg-inside)">
          <rect width="200" height="200" fill="url(#hg-sky)" />
          <ellipse cx="100" cy="164" rx="96" ry="30" fill="#e9f1ff" />
          <g fill="#1f5a45">
            <path d="M44 150 L56 112 L68 150 Z" />
            <path d="M140 152 L150 122 L160 152 Z" />
            <path d="M152 150 L166 106 L180 150 Z" />
          </g>
          <g fill="#f5f9ff" opacity="0.9">
            <path d="M52 124 L56 112 L60 124 Q56 121 52 124Z" />
            <path d="M162 118 L166 106 L170 118 Q166 115 162 118Z" />
          </g>
          <rect x="76" y="120" width="48" height="36" rx="2" fill="#f1e3c8" />
          <path d="M70 123 L100 98 L130 123 Z" fill="#3b2c45" />
          <path d="M70 123 L100 98 L130 123 L124 123 L100 104 L76 123 Z" fill="#f5f9ff" />
          <rect x="111" y="102" width="7" height="12" fill="#5a4552" />
          <rect x="83" y="129" width="11" height="11" rx="1" fill={accent} />
          <rect x="106" y="129" width="11" height="11" rx="1" fill={accent} />
          <rect x="95" y="141" width="10" height="15" rx="1" fill="#6b3a2c" />
          <circle cx="88" cy="134" r="14" fill={accent} opacity="0.22" />
          <circle cx="112" cy="134" r="14" fill={accent} opacity="0.22" />
          <g fill="#ffffff">
            {[
              [40, 60, 1.6],
              [70, 38, 1.2],
              [128, 44, 1.8],
              [158, 70, 1.3],
              [60, 90, 1.1],
              [146, 98, 1.6],
              [100, 62, 1.3],
              [84, 30, 1],
              [118, 80, 1],
              [30, 112, 1.2],
              [176, 120, 1.1],
              [112, 22, 1.4],
            ].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} opacity="0.85" />
            ))}
          </g>
        </g>
        <circle
          cx="100"
          cy="92"
          r="82"
          fill="url(#hg-glass)"
          stroke="#cfe3ff"
          strokeOpacity="0.45"
        />
        <ellipse
          cx="68"
          cy="50"
          rx="22"
          ry="11"
          fill="#ffffff"
          opacity="0.18"
          transform="rotate(-35 68 50)"
        />

        <path d="M36 168 Q100 190 164 168 L174 200 Q100 218 26 200 Z" fill="url(#hg-base)" />
        <path d="M36 168 Q100 190 164 168" fill="none" stroke="url(#hg-rim)" strokeWidth="4" />
        <path d="M26 200 Q100 218 174 200" fill="none" stroke="url(#hg-rim)" strokeWidth="3" />
      </g>
    </svg>
  );
}
