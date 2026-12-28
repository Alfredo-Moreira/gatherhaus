/** A party balloon: body, highlight, knot and a curly string. */
export function BalloonShape({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 80 150" aria-hidden>
      <path
        d="M40 4C18 4 4 22 4 44c0 26 20 46 33 52h6c13-6 33-26 33-52C76 22 62 4 40 4Z"
        fill={color}
      />
      <ellipse
        cx="27"
        cy="28"
        rx="7"
        ry="12"
        fill="#fff"
        opacity="0.35"
        transform="rotate(-25 27 28)"
      />
      <path d="M35 96h10l-3 7h-4Z" fill={color} />
      <path
        d="M40 103c-6 8 6 13 0 21s6 13 0 22"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
