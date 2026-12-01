import type { ReactNode } from 'react'

import { cn } from './cn'

/** A native disclosure row: the summary, then the text when opened. */
export function Disclosure({
  summary,
  children,
  className,
}: {
  summary: string
  children: ReactNode
  className?: string
}) {
  return (
    <details className={cn('group', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2.5 py-[13px] text-[13px] leading-[1.4] font-medium [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <span className="flex-1" />
        <span
          aria-hidden="true"
          className="text-[15px] leading-none text-muted transition-transform group-open:rotate-45"
        >
          +
        </span>
      </summary>
      <div className="max-w-[70ch] pb-4 text-[14px] leading-[1.65] whitespace-pre-line text-ink-2">
        {children}
      </div>
    </details>
  )
}

const PILL_TONES = {
  solid: 'bg-ink text-white font-medium',
  glass: 'bg-white/16 text-white',
  muted: 'bg-surface text-ink',
  past: 'bg-muted text-white font-medium',
} as const

/** A small rounded label in a hero row, such as "In office" or "Governor". */
export function Pill({
  children,
  tone = 'glass',
  className,
}: {
  children: ReactNode
  tone?: keyof typeof PILL_TONES
  className?: string
}) {
  return (
    <span
      className={cn(
        'rounded-lg px-[9px] py-1.5 text-[9.5px] leading-none tracking-[.1em] uppercase',
        PILL_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
