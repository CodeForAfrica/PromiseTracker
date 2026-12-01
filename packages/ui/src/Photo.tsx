import type { Image as ImageData } from '@promisetracker/contract'
import Image from 'next/image'
import type { ReactNode } from 'react'

import { Container } from './Container'
import { cn } from './cn'

type PhotoProps = {
  image: ImageData | null
  sizes: string
  className?: string
  imgClassName?: string
  priority?: boolean
  /** Portraits are shown in greyscale and lift to colour on card hover. */
  portrait?: boolean
  /** Shown in the empty box when there is no image, such as an actor's initials. */
  fallback?: ReactNode
}

/**
 * A cropped photograph filling a sized, rounded box. With no image the box
 * keeps its size and colour, so layouts do not shift between records.
 */
export function Photo({
  image,
  sizes,
  className,
  imgClassName,
  priority,
  portrait,
  fallback,
}: PhotoProps) {
  return (
    <div className={cn('relative overflow-hidden bg-tile', className)}>
      {image ? (
        <Image
          src={image.url}
          alt={image.alt}
          fill
          sizes={sizes}
          {...(priority ? { priority } : {})}
          className={cn(
            'object-cover transition-[filter,transform] duration-500 ease-out',
            portrait && 'grayscale group-hover:scale-[1.04] group-hover:grayscale-0',
            imgClassName,
          )}
        />
      ) : (
        fallback && (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center font-semibold text-muted"
          >
            {fallback}
          </span>
        )
      )}
    </div>
  )
}

/** Up to two initials from a name, for a portrait box with no photograph. */
export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .filter((letter) => /\p{L}/u.test(letter))
    .slice(0, 2)
    .join('')

/**
 * The dark photo band at the top of country, area, topic and search pages.
 * Without a photograph it is the plain dark band.
 */
export function PhotoHero({
  image,
  children,
  aside,
  minH = 'min-h-[460px]',
}: {
  image: ImageData | null
  children: ReactNode
  aside?: ReactNode
  minH?: string
}) {
  return (
    <section
      className={cn(
        'relative isolate flex items-end overflow-hidden bg-ink text-white',
        // Without a photo the band only frames the title, so it need not be tall.
        image ? minH : 'min-h-[300px]',
      )}
    >
      {image && (
        <Photo
          image={{ ...image, alt: '' }}
          priority
          sizes="100vw"
          className="absolute! inset-0 -z-20"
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

export function HeroStats({ stats }: { stats: ReadonlyArray<{ value: string; label: string }> }) {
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

export function HeroKicker({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 text-[11px] leading-[1.6] font-medium tracking-[.12em] text-white uppercase">
      {children}
    </div>
  )
}

export function HeroTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance text-white sm:text-[64px]">
      {children}
    </h1>
  )
}

export function HeroLede({ children }: { children: ReactNode }) {
  return <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-line-2">{children}</p>
}
