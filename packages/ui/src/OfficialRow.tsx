import type { ActorSummary, Country, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { scalesOf } from './claims'
import { fill } from './fill'
import { seatParts } from './OfficialCard'
import { initials, Photo } from './Photo'
import { TierBar } from './ratings'
import { keptCount, recordTally } from './rows'
import { Dots, Tag } from './Text'

const ROW =
  'grid min-w-0 grid-cols-[96px_minmax(0,1fr)] items-stretch gap-5 sm:grid-cols-[132px_minmax(0,1fr)]'

type Props = {
  site: SiteInfo
  /** The actor's country. */
  code: string
  actor: ActorSummary
  /** Named as the place a national office answers for. */
  countryName?: string
}

export function OfficialRow({ site, code, actor, countryName }: Props) {
  const tally = recordTally(site, actor.record)
  const part = scalesOf(site, actor.record)[0]
  return (
    <Link
      href={actorPath(site.locale, code, actor.slug)}
      className={`group text-ink hover:text-ink ${ROW}`}
    >
      <Photo
        image={actor.image && { ...actor.image, alt: '' }}
        sizes="132px"
        portrait
        className="h-full min-h-24 rounded-lg sm:min-h-[132px]"
        fallback={<span className="text-[28px] sm:text-[36px]">{initials(actor.name)}</span>}
      />
      <div className="grid min-w-0 content-center gap-2">
        <div className="text-[18px] leading-[1.3] font-semibold tracking-[-.012em] decoration-[1.5px] underline-offset-4 transition-colors group-hover:underline">
          {actor.name}
        </div>
        <Tag>
          <Dots parts={seatParts(actor, countryName)} />
        </Tag>
        <div className="mt-1 grid gap-1.5">
          <div className="flex justify-between gap-3 text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
            <span>{tally.promises}</span>
            <span className="text-ink">{tally.kept}</span>
          </div>
          {/* Below the threshold a bar would read as a proportion (section 10.4). */}
          {part && actor.record.form === 'percentages' && (
            <TierBar
              scale={part.scale}
              counts={part.figures.byRating}
              className="h-1.5 gap-0.5 rounded-[3px]"
            />
          )}
          <div className="text-[12.5px] leading-normal font-medium tracking-[.03em] text-link">
            {site.strings.cardFullRecord}
          </div>
        </div>
      </div>
    </Link>
  )
}

/** A party with claims of its own: how many it kept, of how many. */
export function PartyRow({
  site,
  party,
  countryName,
}: {
  site: SiteInfo
  party: Country['parties'][number]
  countryName: string
}) {
  const t = site.strings
  return (
    <div className={ROW}>
      <div className="flex h-full min-h-24 flex-col items-center justify-center gap-1 rounded-lg bg-surface sm:min-h-[132px]">
        <span className="text-[44px] leading-none font-semibold tracking-[-.03em]">
          {keptCount(site, party.figures)}
        </span>
        <span className="text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
          {fill(t.countryOfKept, { n: String(party.figures.total) })}
        </span>
      </div>
      <div className="grid min-w-0 content-center gap-2">
        <Tag>
          <Dots parts={[t.countryParty, countryName]} />
        </Tag>
        <div className="text-[18px] leading-[1.3] font-semibold tracking-[-.01em]">
          {party.party.name}
        </div>
        {party.note && <p className="text-[12.5px] leading-[1.55] text-ink-2">{party.note}</p>}
      </div>
    </div>
  )
}

/** Someone whose term has ended: the years they held the seat. */
export function PastRow({ site, code, actor, countryName }: Props) {
  const t = site.strings
  const term = actor.term
  return (
    <div className={ROW}>
      <div className="flex h-full min-h-24 flex-col items-center justify-center gap-1.5 rounded-lg bg-surface sm:min-h-[132px]">
        <span className="text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
          {t.countryPastTerm}
        </span>
        {term && (
          <span className="text-[15px] leading-[1.2] font-semibold">
            {term.startsOn.slice(0, 4)} – {term.endsOn ? term.endsOn.slice(0, 4) : t.present}
          </span>
        )}
      </div>
      <div className="grid min-w-0 content-center gap-2">
        <Tag>
          {/* The seat of the ended term, not the one they may hold now. */}
          <Dots
            parts={[
              t.countryPastAdmin,
              ...seatParts(term?.seat ? { ...actor, seats: [term.seat] } : actor, countryName),
            ]}
          />
        </Tag>
        <Link
          href={actorPath(site.locale, code, actor.slug)}
          className="text-[18px] leading-[1.3] font-semibold tracking-[-.012em] text-ink hover:text-ink hover:opacity-70"
        >
          {actor.name}
        </Link>
      </div>
    </div>
  )
}
