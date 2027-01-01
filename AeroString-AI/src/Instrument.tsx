const artwork = [
  <>
    <path d="M10 47Q26 21 15 10Q23 5 32 13T53 10L44 49Q29 45 10 47Z" strokeWidth="3.4" />
    <path d="M12 51 46 53M42 47 49 16M16 43Q38 41 44 31" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <path key={i} d={`M${21 + i * 4} ${13 + Math.min(i * 1.6, 5)}v${29 - i * 1.65}`} />
    ))}
  </>,
  <g transform="rotate(43 30 30)">
    <path
      d="M28 5h5l1 26c8-3 12 6 9 11-1 4 6 5 5 13-1 10-31 10-32-1-1-8 6-9 6-14-3-6 1-12 7-10Z"
      transform="translate(-1 -4)"
      strokeWidth="2.6"
    />
    <path d="M27 4h7l-1 33h-5ZM25 48h12M24 6h13M24 10h13" />
    <circle cx="30.5" cy="39" r="4.5" />
  </g>,
  <g transform="rotate(-12 32 32)">
    <rect x="6" y="15" width="52" height="33" rx="4" strokeWidth="2.6" />
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <path key={i} d={`M${6 + i * 7.4} 16v31`} />
    ))}
    {[1, 2, 4, 5, 6].map((i) => (
      <path key={i} strokeWidth="4.8" d={`M${6 + i * 7.4} 16v16`} />
    ))}
  </g>,
  <>
    <ellipse cx="30" cy="28" rx="22" ry="8" strokeWidth="2.4" />
    <path d="M8 28v15c1 11 44 11 44 0V28M9 39q20 13 42 0M13 34v10m11-8v12m12-12v12m11-14v10" />
    <path strokeWidth="3" d="M21 26 49 5M33 29 57 17" />
  </>,
  <g transform="rotate(-10 32 32)">
    <rect x="5" y="13" width="54" height="38" rx="5" strokeWidth="2.4" />
    <path d="M6 32h52M12 23h7m-3-4v8m7-4h7m-4-4v8M14 34v15m9-15v15m9-15v15m9-15v15m9-15v15" />
    <circle cx="39" cy="23" r="3" />
    <circle cx="50" cy="23" r="3" />
  </g>,
  <>
    <circle cx="31" cy="32" r="23" strokeWidth="2.6" />
    <circle cx="31" cy="32" r="7" />
    <circle cx="31" cy="32" r="2" />
    <path
      d="M14 32q1-14 17-17M18 32q1-10 13-13M47 34q-1 13-16 15M43 33q0 11-12 12M55 8v18L45 43"
      strokeWidth="2.3"
    />
  </>,
]
export const accents = ['#4ff5cf', '#b58aff', '#72b9ff', '#ffa371', '#f083d5', '#f8cd6e']
export function Instrument({ index }: { index: number }) {
  return (
    <svg
      className="instrument"
      viewBox="0 0 64 64"
      style={{ color: accents[index] }}
      fill="currentColor"
      fillOpacity=".075"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {artwork[index]}
    </svg>
  )
}
