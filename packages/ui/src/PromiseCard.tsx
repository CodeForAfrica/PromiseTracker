import type { ClaimSummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { Photo } from './Photo'
import { claimPath } from './paths'
import { RatingChip } from './ratings'
import { Tag } from './Text'

/** Image-led card: photo, rating, title, place. */
export function PromiseCard({ site, claim }: { site: SiteInfo; claim: ClaimSummary }) {
  return (
    <article className="group">
      {/* A card without a photo opens on its rating, rather than an empty tile. */}
      {claim.image && (
        <Photo
          image={{ ...claim.image, alt: '' }}
          sizes="(min-width: 1120px) 250px, (min-width: 720px) 25vw, 50vw"
          className="mb-3.5 aspect-[3/2] rounded-lg"
        />
      )}
      {claim.rating && <RatingChip rating={claim.rating} />}
      <h4 className="mt-[11px] mb-1.5 text-[17px] leading-[1.3] font-semibold tracking-[-.01em]">
        <Link
          href={claimPath(site.locale, claim.country, claim.slug)}
          className="text-ink hover:text-ink hover:opacity-70"
        >
          {claim.title}
        </Link>
      </h4>
      {claim.place && <Tag>{claim.place}</Tag>}
    </article>
  )
}
