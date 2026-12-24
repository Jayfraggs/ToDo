export default function Logo() {
  return (
    <svg width="128" height="70" viewBox="0 0 220 120" xmlns="http://www.w3.org/2000/svg" className="text-ink-body">
      <text
        fontFamily="'Nunito', system-ui, sans-serif"
        fontWeight="700"
        fontSize="60"
        letterSpacing="-1"
        fill="currentColor"
        x="1"
        y="81"
      >
        TOD
      </text>
      <circle cx="150" cy="60" r="19" stroke="var(--turquoise)" strokeWidth="6" fill="none" />
      <path
        d="M138 59 L148 70 L164 39"
        stroke="var(--coral)"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M174 22l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z"
        fill="var(--gold)"
      />
    </svg>
  )
}
