import type { CSSProperties } from 'react'
import { tr } from '../lib/i18n'

export const scoreTone = (s: number) => (s >= 75 ? 'good' : s >= 55 ? 'warn' : 'bad')
const stroke = { good: 'var(--good)', warn: 'var(--warn-dot)', bad: 'var(--bad)' }

export function ScoreRing({ score, size = 64, label = false }: { score: number; size?: number; label?: boolean }) {
  const width = size * 0.11
  const r = (size - width) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={tr('Trust Score {n} из 100', { n: score })}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={width} />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke[scoreTone(score)]}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ '--ring-c': `${c}px` } as CSSProperties}
        />
      </svg>
      <div className="absolute text-center leading-none">
        <div className="num font-black text-text" style={{ fontSize: size * 0.34 }}>{score}</div>
        {label && <div className="mt-0.5 text-[10px] font-semibold text-muted">{tr('из 100')}</div>}
      </div>
    </div>
  )
}
