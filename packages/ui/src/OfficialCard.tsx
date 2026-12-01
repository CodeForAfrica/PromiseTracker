import type { ActorSummary, SeatRef, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { initials, Photo } from './Photo'
import { isPale } from './ratings'
import { dominantRating, recordTally } from './rows'
import { Dots, Tag } from './Text'

/** The seat a card describes: the one held today, or the latest term's for a past holder. */
export function cardSeat(actor: ActorSummary): SeatRef | null {
  return actor.seats[0] ?? actor.term?.seat ?? null
}

/**
 * "Governor" and "Nairobi County": the office and its area, for a card's
 * metadata line. A national office answers for the country, so it is named.
 */
export function seatParts(actor: ActorSummary, countryName?: string): string[] {
  const seat = cardSeat(actor)
  if (!seat) return []
  return [seat.office.name, seat.area?.name ?? countryName ?? ''].filter(Boolean)
}

/** Compact person card with a portrait ringed in the colour of their most common rating. */
export function OfficialCard({
  site,
  code,
  actor,
  countryName,
}: {
  site: SiteInfo
  /** The actor's country. */
  code: string
  actor: ActorSummary
  /** Named as the place a national office answers for. */
  countryName?: string
}) {
  const tally = recordTally(site, actor.record)
  const ring = dominantRating(site, actor.record)
  // A pale rating vanishes on white, so its ring takes the faint grey the redesign gives pale ones.
  const ringColour = ring && (isPale(ring.colour) ? 'var(--color-faint)' : ring.colour)
  return (
    <Link
      href={actorPath(site.locale, code, actor.slug)}
      className="group flex flex-col justify-between gap-3.5 rounded-lg border border-line-2 bg-white p-[18px] text-ink hover:text-ink hover:opacity-85"
    >
      {/* The ring's colour, said in words: a rating is never shown by colour alone. */}
      {ring && <span className="sr-only">{ring.label}</span>}
      <div className="flex items-center gap-3">
        <span
          className="relative size-[52px] flex-none overflow-hidden rounded-full border-2 border-line-2"
          style={ringColour ? { borderColor: ringColour } : undefined}
        >
          <Photo
            image={actor.image && { ...actor.image, alt: '' }}
            sizes="52px"
            portrait
            className="size-full"
            fallback={<span className="text-[16px]">{initials(actor.name)}</span>}
          />
        </span>
        <div className="min-w-0">
          <div className="text-[16px] leading-[1.25] font-semibold">{actor.name}</div>
          <Tag className="mt-[5px]">
            <Dots parts={seatParts(actor, countryName)} />
          </Tag>
        </div>
      </div>
      <div className="border-t border-line-2 pt-3 text-[12.5px] leading-normal text-ink-2">
        <Dots parts={[tally.promises, tally.kept]} />
      </div>
    </Link>
  )
}
