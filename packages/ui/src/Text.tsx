import type { ReactNode } from 'react'

import { cn } from './cn'

/** A section label with an optional rule above it. */
export function SectionLabel({
  children,
  rule = false,
  className,
  id,
  as: Heading = 'h2',
}: {
  children: ReactNode
  rule?: boolean
  className?: string
  id?: string
  /** A sub-heading inside a section is an h3. */
  as?: 'h2' | 'h3'
}) {
  return (
    <Heading
      id={id}
      className={cn(
        'mb-6 text-[12px] leading-none font-semibold tracking-[.18em] text-ink uppercase',
        rule && 'border-t border-line pt-4',
        className,
      )}
    >
      {children}
    </Heading>
  )
}

/** A small uppercase line of facts, such as "GOVERNOR · NAIROBI COUNTY". */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'block text-[10px] leading-[1.3] font-medium tracking-[.1em] text-muted uppercase',
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Joins facts with the redesign's spaced middle dot, leaving out empty ones. */
export function Dots({ parts }: { parts: readonly (string | null | undefined)[] }) {
  const shown = parts.filter((p): p is string => Boolean(p))
  return (
    <>
      {shown.map((p, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the parts are in a fixed order and may repeat
        <span key={i}>
          {/* The dot stays with the part before it; the line may break after it. */}
          {i > 0 && <span aria-hidden="true">{'\u00a0\u00a0· '}</span>}
          {p}
        </span>
      ))}
    </>
  )
}

/** A small label above a block, such as "Where the evidence comes from". */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'mb-2.5 text-[10px] leading-none font-semibold tracking-[.14em] text-muted uppercase',
        className,
      )}
    >
      {children}
    </p>
  )
}
