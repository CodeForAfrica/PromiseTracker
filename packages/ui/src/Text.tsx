import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

/** A small uppercase metadata line, such as "GOVERNOR · NAIROBI COUNTY". */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'text-[10px] leading-[1.3] font-medium tracking-[.1em] text-muted uppercase',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Joins metadata parts with the redesign's spaced middle dot. Empty parts are left out. */
export function Dots({ parts }: { parts: readonly ReactNode[] }) {
  const shown = parts.filter((part) => part !== null && part !== undefined && part !== '')
  return (
    <>
      {shown.map((part, i) => (
        // The parts are a fixed, short list in a fixed order.
        // biome-ignore lint/suspicious/noArrayIndexKey: see above
        <span key={i}>
          {i > 0 && <span aria-hidden="true">{'  ·  '}</span>}
          {part}
        </span>
      ))}
    </>
  )
}

/** A section label with an optional rule above it. */
export function SectionLabel({
  children,
  rule = false,
  className,
  id,
  as: As = 'h2',
}: {
  children: ReactNode
  rule?: boolean
  className?: string
  id?: string | undefined
  as?: 'h2' | 'h3' | 'p'
}) {
  return (
    <As
      id={id}
      className={cn(
        'mb-6 text-[12px] leading-none font-semibold tracking-[.18em] text-ink uppercase',
        rule && 'border-t border-line pt-4',
        className,
      )}
    >
      {children}
    </As>
  )
}

export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mb-2.5 text-[10px] leading-none font-semibold tracking-[.14em] text-muted uppercase',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'text-[12.5px] leading-normal font-medium tracking-[.03em] text-link hover:opacity-70',
        className,
      )}
    >
      {children}
    </Link>
  )
}
