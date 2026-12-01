import type { Figures, SiteInfo } from '@promisetracker/contract'

import { scalesOf } from './claims'
import { fill } from './fill'
import { pct } from './format'
import { RatingLegend, TierBar, tierCount } from './ratings'
import { keptCount, words } from './rows'
import { SectionLabel } from './Text'

/**
 * How a set of claims is rated. Below the threshold the percentage and the
 * bar are withheld, and ratings with nothing in them are left out rather than
 * listed at zero (section 10.4).
 */
export function Snapshot({
  site,
  figures,
  title,
  id,
}: {
  site: SiteInfo
  figures: Figures
  title: string
  /** The heading's id, for the section it names. */
  id?: string
}) {
  const t = site.strings
  const locale = site.locale
  const part = scalesOf(site, figures)[0]
  if (!part) return null
  const { scale } = part
  const counts = part.figures.byRating
  const n = figures.total
  const kept = keptCount(site, figures)

  if (figures.form === 'counts') {
    const ratings = scale.ratings.filter((r) => !r.retired)
    const empty = ratings.filter((r) => (counts[r.slug] ?? 0) === 0).length
    const note =
      kept === 0
        ? t.countryThinNoteZero
        : empty === 0
          ? fill(t.countryNoBar, { n: words(n, locale) })
          : fill(t.countryThinNote, {
              empty: words(empty, locale, true),
              all: words(ratings.length, locale),
              n: words(n, locale),
            })
    return (
      <>
        <SectionLabel id={id}>{title}</SectionLabel>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] items-start gap-x-14 gap-y-8">
          <div className="flex items-baseline gap-3">
            <span className="text-[52px] leading-none font-semibold tracking-[-.02em]">{kept}</span>
            <span className="max-w-[14ch] text-[14px] leading-normal text-ink-2">
              {fill(t.countryThinKept, { n: String(n) })}
            </span>
          </div>
          <RatingLegend
            scale={scale}
            counts={counts}
            hideEmpty
            leader
            className="min-w-0 sm:min-w-[230px]"
          />
          <p className="max-w-[46ch] text-[13px] leading-[1.6] text-ink-2">{note}</p>
        </div>
      </>
    )
  }

  return (
    <>
      <SectionLabel id={id}>{title}</SectionLabel>
      <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div>
          <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[52px] leading-none font-semibold tracking-[-.02em] sm:text-[62px]">
              {pct(kept, n)}%
            </span>
            <span className="min-w-0 text-[14px] leading-normal text-ink-2">
              {fill(t.countryKeptWhole, { n: String(n) })}
            </span>
          </div>
          <TierBar
            scale={scale}
            counts={counts}
            className="mb-2.5 h-[30px] gap-1 rounded-lg"
            groupClassName="rounded-lg"
          />
          <div className="flex gap-1 text-[9.5px] leading-[1.4] font-medium tracking-[.09em] text-muted uppercase">
            {scale.tiers.map((tier) => {
              const v = tierCount(scale, counts, tier.slug)
              return (
                <span key={tier.slug} style={{ flex: `${v} 1 0%` }}>
                  {tier.label}
                  {'  '}
                  {v}
                </span>
              )
            })}
          </div>
        </div>
        <div className="pt-1.5">
          <RatingLegend scale={scale} counts={counts} />
          <div className="mt-1.5 text-[11px] leading-[1.6] tracking-[.05em] text-muted">n={n}</div>
        </div>
      </div>
    </>
  )
}
