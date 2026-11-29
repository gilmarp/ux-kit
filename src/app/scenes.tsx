/* Ilustrações simples em SVG para os cartões de hotel. */
export type SceneId = 'praia' | 'serra' | 'cidade' | 'dunas'

const palm = (x: number, y: number, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0c2-12 1-24-2-34" stroke="#0f524f" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <path d="M-2-34c-8-4-15-2-19 3 7-2 13-1 19-3zm0 0c-3-8-10-11-16-10 6 2 11 5 16 10zm0 0c3-8 10-10 16-8-6 1-11 4-16 8zm0 0c8-3 15 0 18 5-6-3-12-4-18-5z" fill="#136e68" />
  </g>
)

export function Scene({ id }: { id: SceneId }) {
  const common = { viewBox: '0 0 320 130', preserveAspectRatio: 'xMidYMid slice', width: '100%', height: '100%' } as const
  if (id === 'praia')
    return (
      <svg {...common}>
        <rect width="320" height="130" fill="#bfe6e2" />
        <circle cx="236" cy="42" r="26" fill="#f9c784" opacity=".9" />
        <path d="M40 30h46a9 9 0 0 0-18-3 12 12 0 0 0-22 1 7 7 0 0 0-6 2zM170 22h34a7 7 0 0 0-14-2 9 9 0 0 0-16 0 5 5 0 0 0-4 2z" fill="#fff" opacity=".8" />
        <rect y="78" width="320" height="52" fill="#2ba695" />
        <path d="M0 96c40-8 80 8 120 0s80-8 120 0 60 4 80 0v34H0z" fill="#1a8a7e" />
        <rect x="96" y="84" width="150" height="4" rx="2" fill="#7a5a44" />
        {[112, 162, 212].map((x) => (
          <g key={x}>
            <path d={`M${x - 16} 72 ${x} 56l16 16z`} fill="#e9825f" />
            <rect x={x - 12} y="72" width="24" height="13" fill="#f6d9b8" />
            <rect x={x - 3} y="76" width="6" height="9" fill="#7a5a44" />
            <path d={`M${x - 9} 88v10M${x + 9} 88v10`} stroke="#7a5a44" strokeWidth="2" />
          </g>
        ))}
        {palm(44, 100, 1.1)}
        {palm(66, 104, 0.8)}
      </svg>
    )
  if (id === 'serra')
    return (
      <svg {...common}>
        <rect width="320" height="130" fill="#d3ebe6" />
        <path d="M-10 110 60 40l40 38 44-56 60 62 40-34 86 60z" fill="#8fc7bd" />
        <path d="M144 22l-14 18 10-3 6 6 5-7 9 5zM60 40 48 52l9-2 5 5 4-6 8 3z" fill="#fff" />
        <path d="M-10 130 70 70l50 34 70-44 140 70z" fill="#4a9d92" />
        <path d="M0 130c50-22 110-26 160-18s110 4 160-8v26z" fill="#1a8a7e" />
        <g transform="translate(196 78)">
          <path d="M-6 16 22-6l28 22z" fill="#12303a" />
          <rect y="16" width="44" height="22" fill="#f6d9b8" />
          <rect x="8" y="22" width="9" height="9" fill="#f9c784" />
          <rect x="26" y="22" width="9" height="16" fill="#7a5a44" />
        </g>
        {[30, 52, 286].map((x, i) => (
          <path key={x} d={`M${x} ${112 - i * 3}l-9 18h18z M${x} ${102 - i * 3}l-7 14h14z`} fill="#0f524f" />
        ))}
      </svg>
    )
  if (id === 'cidade')
    return (
      <svg {...common}>
        <rect width="320" height="130" fill="#fbe1d0" />
        <circle cx="206" cy="46" r="30" fill="#f4a384" opacity=".75" />
        <path d="M160 70q60-34 160-8v6q-100-24-160 8z" fill="#e9825f" opacity=".7" />
        <path d="M208 46v30M258 50v26M300 58v18" stroke="#e9825f" strokeWidth="2" opacity=".7" />
        {[
          [0, 62, 44, '#f6d9b8'],
          [44, 50, 40, '#f2a08a'],
          [84, 66, 38, '#9fd6ca'],
          [122, 54, 42, '#fbeedb'],
          [164, 70, 40, '#f4c06a'],
          [204, 60, 40, '#f2a08a'],
          [244, 72, 38, '#9fd6ca'],
          [282, 64, 40, '#f6d9b8'],
        ].map(([x, y, w, c]) => (
          <g key={x as number}>
            <rect x={x as number} y={y as number} width={w as number} height={130 - (y as number)} fill={c as string} />
            <rect x={x as number} y={(y as number) - 5} width={w as number} height="6" fill="#d9694c" />
            {[0, 1].map((r) =>
              [0, 1].map((k) => (
                <rect key={`${r}${k}`} x={(x as number) + 8 + k * 16} y={(y as number) + 10 + r * 20} width="8" height="12" rx="4" fill="#12303a" opacity=".55" />
              )),
            )}
          </g>
        ))}
        <rect y="122" width="320" height="8" fill="#c9836a" />
      </svg>
    )
  return (
    <svg {...common}>
      <rect width="320" height="130" fill="#fbe3c4" />
      <circle cx="96" cy="50" r="26" fill="#f9c784" />
      <path d="M0 92c60-30 130-26 190-6s90 10 130-6v50H0z" fill="#f2c592" />
      <path d="M0 110c70-22 150-10 210 2s80 0 110-10v28H0z" fill="#e9a878" />
      <g transform="translate(206 62)">
        <rect width="92" height="44" fill="#d9825f" />
        <path d="M0 0h10v-7h8v7h10v-7h8v7h10v-7h8v7h10v-7h8v7h10v-7h10V0" fill="#d9825f" />
        <path d="M34 44V26a12 12 0 0 1 24 0v18z" fill="#f4c06a" />
        <path d="M39 44V27a7 7 0 0 1 14 0v17z" fill="#a8553c" />
      </g>
      {palm(180, 108, 1.2)}
      {palm(160, 112, 0.8)}
    </svg>
  )
}
