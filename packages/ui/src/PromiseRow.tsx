import type { ClaimSummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { cn } from './cn'
import { fill } from './fill'
import { Photo } from './Photo'
import { claimPath } from './paths'
import { RatingChip, swatchStyle } from './ratings'
import type { TimingOptions } from './rows'
import { cardDate, claimScale, claimTiming, reviewedLine } from './rows'

const TONE = { neutral: 'text-ink-2', alert: 'text-alert', good: '' } as const

/** Thumbnail row with the promise window drawn as a thin progress line. */
export function PromiseRow({
  site,
  claim,
  final,
}: {
  site: SiteInfo
  claim: ClaimSummary
  /** The actor's term is over: the timing line says the rating is final. */
  final?: boolean
}) {
  const t = site.strings
  const options: TimingOptions = final ? { final } : {}
  const { elapsed, timing } = claimTiming(site, claim, options)
  const reviewed = reviewedLine(site, claim)
  // "Met on time" takes the kept tier's colour, from the scale like every rating colour (D22).
  const good = claimScale(site, claim)?.tiers[0]?.colour
  return (
    <Link
      href={claimPath(site.locale, claim.country, claim.slug)}
      className={cn(
        'grid min-w-0 items-stretch gap-5 text-ink hover:text-ink hover:opacity-80',
        claim.image
          ? 'grid-cols-[96px_minmax(0,1fr)] sm:grid-cols-[132px_minmax(0,1fr)]'
          : 'grid-cols-1',
      )}
    >
      {/* Without a photo the row is text alone, rather than an empty tile. */}
      {claim.image && (
        <Photo
          image={{ ...claim.image, alt: '' }}
          sizes="132px"
          className="h-full min-h-24 rounded-lg sm:min-h-[132px]"
        />
      )}
      <div className="grid min-w-0 content-center gap-2">
        <div className="flex min-w-0 items-center justify-between gap-3">
          {claim.rating && <RatingChip rating={claim.rating} className="flex-none" />}
          <span className="min-w-0 truncate text-[12.5px] leading-[1.4] text-ink-2 max-sm:hidden">
            {claim.actor.name}
          </span>
        </div>
        <div className="text-[16px] leading-[1.3] font-semibold tracking-[-.012em] sm:text-[18px]">
          {claim.title}
        </div>
        <div className="mt-1 grid gap-1.5">
          {(claim.saidOn || claim.deadline) && (
            <div className="flex justify-between gap-3 text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
              <span>{claim.saidOn && cardDate(site.locale, claim.saidOn)}</span>
              <span>
                {claim.deadline && fill(t.cardDue, { date: cardDate(site.locale, claim.deadline) })}
              </span>
            </div>
          )}
          {elapsed !== null && (
            <div className="flex h-1 overflow-hidden rounded-[2px] bg-line-2">
              <i
                className={cn('block', !claim.rating && 'bg-faint')}
                style={{
                  width: `${elapsed}%`,
                  ...(claim.rating ? swatchStyle(claim.rating) : {}),
                }}
              />
            </div>
          )}
          {(timing || reviewed) && (
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[12px] leading-[1.4] text-muted">
              {timing && (
                <span
                  className={cn('font-medium', TONE[timing.tone])}
                  style={timing.tone === 'good' && good ? { color: good } : undefined}
                >
                  {timing.text}
                </span>
              )}
              {reviewed && <span>{reviewed}</span>}
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}

/** Small stacked card used where a record is thin. */
export function PromiseMini({ site, claim }: { site: SiteInfo; claim: ClaimSummary }) {
  return (
    <Link
      href={claimPath(site.locale, claim.country, claim.slug)}
      className="flex min-w-0 flex-col gap-3 text-ink hover:text-ink hover:opacity-70"
    >
      {claim.image && (
        <Photo
          image={{ ...claim.image, alt: '' }}
          sizes="240px"
          className="aspect-[3/2] rounded-lg"
        />
      )}
      {claim.rating && (
        <span className="flex">
          <RatingChip rating={claim.rating} />
        </span>
      )}
      <span className="text-[15px] leading-[1.4] font-medium">{claim.title}</span>
    </Link>
  )
}
