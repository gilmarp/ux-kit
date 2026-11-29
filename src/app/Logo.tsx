export function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--bz-primary-500)" />
          <stop offset="1" stopColor="var(--bz-primary-800)" />
        </linearGradient>
      </defs>
      <circle cx="17" cy="17" r="17" fill="url(#logo-g)" />
      <path d="M7 22c3-9 10-14 20-13-7 1-12 5-14 12 4-3 8-4 13-3-6 1-10 4-12 8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
