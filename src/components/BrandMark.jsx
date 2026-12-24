export function BrandMark({ size = 34, inverted = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        width="64"
        height="64"
        rx="16"
        fill={inverted ? '#FFF9ED' : '#164B35'}
      />
      <path
        d="M35 16c6-6 15-7 17-5-1 8-6 14-14 14-2 0-3-1-4-2 0-3 0-5 1-7z"
        fill={inverted ? '#2A724F' : '#74B267'}
      />
      <path
        d="M32 18c-9 0-16 8-16 19 0 11 7 19 16 19 8 0 15-6 17-15 2-9-2-23-17-23z"
        fill="#FFBB29"
      />
      <path
        d="M39 24c5 4 7 12 4 19-3 7-10 11-16 10 9 3 19-3 21-13 2-8-2-15-9-16z"
        fill="#EE762B"
        opacity="0.88"
      />
      <path
        d="M24 27c2-4 6-6 10-6"
        stroke="#FFF9ED"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  )
}
