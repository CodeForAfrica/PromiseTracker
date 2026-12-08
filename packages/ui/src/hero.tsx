import type { ReactNode } from 'react'
import { Container } from './Container'
import { cn } from './cn'

/**
 * The redesign's dark photograph band at the top of the search, topic and
 * editor pages: the photograph darkened towards the foot, the heading on the
 * left and, when there is one, a second column on the right. Without a
 * photograph the band stays dark, so the white text keeps its contrast.
 */
export function PhotoHero({
  image,
  aside,
  className = 'min-h-[460px]',
  children,
}: {
  /** The photograph's address. */
  image?: string | null | undefined
  aside?: ReactNode
  /** The band's height, as a Tailwind class. */
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={cn('relative isolate flex items-end overflow-hidden bg-ink text-white', className)}
    >
      {image && (
        // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
        <img
          src={image}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-end gap-x-16 gap-y-7 pt-16 pb-10">
        <div className="min-w-0">{children}</div>
        {aside && <div className="min-w-0">{aside}</div>}
      </Container>
    </section>
  )
}

/** The small uppercase line above a hero's heading. */
export function HeroKicker({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-[11px] leading-[1.6] font-medium tracking-[.12em] text-white uppercase">
      {children}
    </p>
  )
}

export function HeroTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance break-words text-white sm:text-[64px]">
      {children}
    </h1>
  )
}

export function HeroLede({ children }: { children: ReactNode }) {
  return <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-line-2">{children}</p>
}

/** Up to three large figures under a rule, as the topic and country heroes show them. */
export function HeroStats({ stats }: { stats: readonly { value: string; label: string }[] }) {
  return (
    <dl className="grid min-w-0 grid-cols-3 gap-3 border-t border-white/35 pt-[18px] sm:gap-5">
      {stats.map((s) => (
        <div key={s.label} className="flex min-w-0 flex-col-reverse">
          <dt className="mt-2 text-[10.5px] leading-[1.4] font-medium tracking-[.1em] text-line-2 uppercase [overflow-wrap:anywhere]">
            {s.label}
          </dt>
          <dd className="text-[30px] leading-none font-semibold tracking-[-.025em] min-[400px]:text-[36px] sm:text-[44px]">
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
