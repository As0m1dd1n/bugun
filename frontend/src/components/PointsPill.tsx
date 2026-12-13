import { animate, AnimatePresence, motion } from 'framer-motion'
import { Coins } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/app'
import { tr } from '../lib/i18n'

export function CountUp({ value, duration = 0.7 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const controls = animate(from.current, value, { duration, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) })
    from.current = value
    return () => controls.stop()
  }, [value, duration])
  return <>{shown}</>
}

export function PointsPill({ onDark = false }: { onDark?: boolean }) {
  const { me, pillRef } = useApp()
  return (
    <Link
      ref={pillRef}
      to="/profile"
      aria-label={tr('Баланс: {n} поинтов', { n: me?.balance ?? 0 })}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 ${onDark ? 'bg-black/40 text-white backdrop-blur' : 'bg-accent-soft text-text'}`}
    >
      <Coins size={17} className="text-accent" aria-hidden />
      <motion.span key={me?.balance} initial={{ scale: 1.35 }} animate={{ scale: 1 }} className="num text-[17px] font-black">
        {me ? <CountUp value={me.balance} /> : '—'}
      </motion.span>
    </Link>
  )
}

/** Летящий чип «+10» / «−5» поверх телефона. */
export function PointsFlight() {
  const { flight, endFlight, pillRef, phoneRef } = useApp()
  const phone = phoneRef.current?.getBoundingClientRect()
  const pill = pillRef.current?.getBoundingClientRect()
  const to = phone && pill
    ? { x: pill.left - phone.left + pill.width / 2, y: pill.top - phone.top + pill.height / 2 }
    : { x: (phone?.width ?? 390) - 60, y: 30 }
  const gain = (flight?.delta ?? 0) > 0
  const from = flight?.from ?? { x: (phone?.width ?? 390) / 2, y: (phone?.height ?? 800) / 2 }

  return (
    <AnimatePresence>
      {flight && (
        <motion.div
          key={flight.id}
          aria-live="polite"
          className={`num pointer-events-none absolute left-0 top-0 z-[60] -ml-8 -mt-5 grid h-10 w-16 place-items-center rounded-full text-lg font-black shadow-lg ${
            gain ? 'bg-accent text-on-accent' : 'bg-text text-bg'
          }`}
          initial={gain ? { x: from.x, y: from.y, scale: 0.4, opacity: 0 } : { x: to.x, y: to.y, scale: 1, opacity: 1 }}
          animate={
            gain
              ? { x: [from.x, from.x, to.x], y: [from.y, from.y - 50, to.y], scale: [0.4, 1.7, 0.8], opacity: [0, 1, 1] }
              : { x: to.x, y: to.y + 70, scale: 1.1, opacity: [1, 1, 0] }
          }
          exit={{ opacity: 0 }}
          transition={{ duration: gain ? 1.25 : 1, times: gain ? [0, 0.45, 1] : undefined, ease: 'easeInOut' }}
          onAnimationComplete={endFlight}
        >
          {gain ? `+${flight.delta}` : `−${Math.abs(flight.delta)}`}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
