import type { AreaCard, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { scalesOf } from './claims'
import { fill } from './fill'
import { pct } from './format'
import { areaPath } from './paths'
import { TierBar } from './ratings'
import { keptCount, words } from './rows'
import { Dots, Tag } from './Text'

/**
 * An area with its combined figures, such as a county on the homepage. Below
 * the threshold the big figure is the kept count rather than a percentage
 * (section 10.4): "2 of 3 promises kept".
 */
export function CountyCard({
  site,
  area,
  country,
}: {
  site: SiteInfo
  area: AreaCard
  country: { code: string; name: string }
}) {
  const t = site.strings
  const n = area.figures.total
  const k = keptCount(site, area.figures)
  const part = scalesOf(site, area.figures)[0]
  return (
    <Link
      href={areaPath(site.locale, country.code, area.slug)}
      className="flex flex-col rounded-lg border border-line-2 bg-white p-[18px] text-ink hover:text-ink hover:opacity-85"
    >
      <Tag>
        <Dots parts={[area.type, country.name]} />
      </Tag>
      <div className="mt-1.5 mb-4 text-[20px] leading-[1.2] font-semibold">{area.name}</div>
      <div className="mb-3 flex items-baseline gap-2.5">
        <span className="text-[40px] leading-none font-semibold tracking-[-.02em]">
          {area.figures.form === 'percentages' ? `${pct(k, n)}%` : k}
        </span>
        <span className="max-w-[20ch] text-[12.5px] leading-[1.45] text-ink-2">
          {fill(area.officials > 1 ? t.cardAreaKept : t.cardAreaKeptOne, {
            promises: n === 1 ? t.cardPromise : fill(t.cardPromises, { n: String(n) }),
            k: words(area.officials, site.locale),
          })}
        </span>
      </div>
      {/* Below the threshold a bar would read as a proportion (section 10.4). */}
      {part && area.figures.form === 'percentages' && (
        <TierBar
          scale={part.scale}
          counts={part.figures.byRating}
          className="h-2.5 gap-[3px] rounded-md"
        />
      )}
      <div className="mt-auto border-t border-line-2 pt-3 text-[12.5px] leading-normal text-ink-2">
        {area.officials === 1
          ? t.cardAnswerForOne
          : fill(t.answeredBy, { n: String(area.officials) })}
      </div>
    </Link>
  )
}
