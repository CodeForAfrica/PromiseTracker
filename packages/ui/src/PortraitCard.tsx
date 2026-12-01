import type { ActorSummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { scalesOf } from './claims'
import { seatParts } from './OfficialCard'
import { initials, Photo } from './Photo'
import { TierBar } from './ratings'
import { recordTally } from './rows'
import { Dots, Tag } from './Text'

/** Square portrait card with the tier bar beneath. */
export function PortraitCard({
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
  const part = scalesOf(site, actor.record)[0]
  return (
    <Link
      href={actorPath(site.locale, code, actor.slug)}
      className="group flex flex-col text-ink hover:text-ink"
    >
      <Photo
        image={actor.image && { ...actor.image, alt: '' }}
        sizes="(min-width: 1120px) 250px, 50vw"
        portrait
        className="aspect-square rounded-[10px]"
        fallback={<span className="text-[56px] tracking-[-.02em]">{initials(actor.name)}</span>}
      />
      <div className="grid gap-2 pt-4">
        <Tag>
          <Dots parts={seatParts(actor, countryName)} />
        </Tag>
        <div className="text-[19px] leading-[1.25] font-semibold tracking-[-.01em] decoration-[1.5px] underline-offset-4 group-hover:underline">
          {actor.name}
        </div>
        {/* Below the threshold a bar would read as a proportion (section 10.4). */}
        {part && actor.record.form === 'percentages' && (
          <TierBar
            scale={part.scale}
            counts={part.figures.byRating}
            className="mt-1.5 h-2 gap-[3px] rounded-[4px]"
          />
        )}
        <div className="flex justify-between gap-2 text-[12.5px] leading-[1.4] text-ink-2">
          <span>{tally.promises}</span>
          <span className="font-semibold text-ink">{tally.kept}</span>
        </div>
      </div>
    </Link>
  )
}
