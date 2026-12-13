import { AnimatePresence, motion } from 'framer-motion'
import { Lock, Play, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ago, monthYear } from '../lib/format'
import { tr } from '../lib/i18n'
import type { FreshMedia } from '../lib/types'
import { useApp } from '../state/app'

export type ViewerItem = { url: string; kind: 'photo' | 'video'; caption: string }

export function Viewer({ item, onClose }: { item: ViewerItem | null; onClose: () => void }) {
  const { phoneRef } = useApp()
  if (!phoneRef.current) return null
  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={item.caption}
          className="absolute inset-0 z-[65] flex flex-col justify-center bg-black/95"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onKeyDown={(e) => e.key === 'Escape' && onClose()}
        >
          <button type="button" autoFocus aria-label={tr('Закрыть')} className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white/15 text-white">
            <X aria-hidden />
          </button>
          {item.kind === 'video' ? (
            <video src={item.url} controls autoPlay playsInline className="max-h-[80%] w-full" onClick={(e) => e.stopPropagation()} />
          ) : (
            <motion.img initial={{ scale: 0.92 }} animate={{ scale: 1 }} src={item.url} alt={item.caption} className="max-h-[80%] w-full object-contain" />
          )}
          <p className="px-4 pt-4 text-center text-sm font-medium text-white/80">{item.caption}</p>
        </motion.div>
      )}
    </AnimatePresence>,
    phoneRef.current,
  )
}

export function MediaTile({ media, onOpen, className = '' }: { media: FreshMedia & { source?: string }; onOpen?: () => void; className?: string }) {
  const locked = media.locked
  return (
    <button
      type="button"
      disabled={locked || !onOpen}
      onClick={onOpen}
      aria-label={locked ? tr('Свежий снимок, пока закрыт') : `${media.kind === 'video' ? tr('Открыть видео') : tr('Открыть фото')}, ${ago(media.taken_at)}`}
      className={`relative block overflow-hidden rounded-2xl bg-surface-2 !cursor-pointer disabled:!cursor-default ${className}`}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={media.preview_url}
          src={media.preview_url}
          alt=""
          className="absolute inset-0 size-full object-cover"
          initial={{ opacity: 0, filter: 'blur(18px)', scale: 1.15 }}
          animate={{ opacity: 1, filter: 'blur(0px)', scale: locked ? 1.12 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </AnimatePresence>
      {locked && (
        <span className="absolute inset-0 grid place-items-center bg-black/20">
          <span className="grid size-10 place-items-center rounded-full bg-white/90 text-[#16302b]">
            <Lock size={18} aria-hidden />
          </span>
        </span>
      )}
      {!locked && media.kind === 'video' && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-11 place-items-center rounded-full bg-black/50 text-white">
            <Play size={20} fill="currentColor" aria-hidden />
          </span>
        </span>
      )}
      <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">
        {media.source === 'gallery' ? tr('не с камеры') : (
          <>
            {media.source !== undefined && <ShieldCheck size={11} aria-hidden />}
            {ago(media.taken_at)}
          </>
        )}
      </span>
    </button>
  )
}

export function Archive({ items }: { items: { id: number; url: string; taken_at: string }[] }) {
  const [open, setOpen] = useState<ViewerItem | null>(null)
  return (
    <>
      <div className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
        {items.map((a) => (
          <button
            type="button"
            key={a.id}
            onClick={() => setOpen({ url: a.url, kind: 'photo', caption: `${tr('Архив · не проверено')} · ${monthYear(a.taken_at)}` })}
            className="relative h-32 w-44 shrink-0 snap-start overflow-hidden rounded-2xl bg-surface-2"
          >
            <img src={a.url} alt={`${tr('Архивное фото')}, ${monthYear(a.taken_at)}`} loading="lazy" className="size-full object-cover saturate-[0.65]" />
            <span className="absolute inset-x-1.5 bottom-1.5 rounded-xl bg-[#5c6163]/90 px-2 py-1 text-left text-[11px] font-semibold leading-tight text-white">
              {tr('Архив · не проверено')}
              <span className="block font-medium text-white/80">{monthYear(a.taken_at)}</span>
            </span>
          </button>
        ))}
      </div>
      <Viewer item={open} onClose={() => setOpen(null)} />
    </>
  )
}
