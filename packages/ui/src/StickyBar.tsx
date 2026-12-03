'use client'

import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import { cn } from './cn'

/** The ribbon's colours as a line that fades in from the start and out at the end. */
const accentLine = (colours: readonly string[]): string => {
  const stops = colours
    .slice(0, 4)
    .map((c, i, all) => `${c} ${Math.round(45 + (i * 45) / Math.max(1, all.length - 1))}%`)
  return `linear-gradient(90deg, transparent 15%, ${stops.join(', ')}, transparent)`
}

/**
 * A condensed header that slides in once the element with `watchId`, the
 * homepage's search box, has scrolled out of view. Given the ribbon's
 * colours, a thin line of them runs along its foot, as in the redesign.
 */
export function StickyBar({
  watchId,
  accent,
  children,
}: {
  watchId: string
  accent?: readonly string[] | null | undefined
  children: ReactNode
}) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = document.getElementById(watchId)
    if (!el) return
    const io = new IntersectionObserver(([entry]) =>
      setShown(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 0)),
    )
    io.observe(el)
    return () => io.disconnect()
  }, [watchId])

  return (
    <div
      aria-hidden={!shown}
      inert={!shown}
      className={cn(
        'fixed top-0 left-1/2 z-40 h-16 w-[min(1366px,100%)] -translate-x-1/2 border-b border-line-soft bg-white/95 shadow-[0_8px_20px_-14px_rgba(0,0,0,.25)] backdrop-blur-md backdrop-saturate-[1.3] transition-[transform,opacity] duration-300 ease-out-soft',
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3.5 opacity-0',
      )}
    >
      {children}
      {accent && accent.length > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-px h-[3px]"
          style={{ background: accentLine(accent) }}
        />
      )}
    </div>
  )
}
