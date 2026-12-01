import type { Figures, RatingScale, SiteInfo } from '@promisetracker/contract'

import { fill } from './fill'
import { formatPartialDate } from './partialDate'
import { claimPath, localePath } from './paths'

/** A topic's page: `/{lang}/topics/{topic}`. */
export const topicPath = (locale: string, slug: string): string =>
  localePath(locale, `/topics/${slug}`)

/**
 * How one figure is written: "1 of 3" below the threshold, "33%" above it
 * (section 10.4). The API says which.
 */
export function figureFormat(site: SiteInfo, figures: Figures): (count: number) => string {
  if (figures.form === 'counts') {
    return (count) =>
      fill(site.strings.figureOf, { count: String(count), total: String(figures.total) })
  }
  return (count) =>
    new Intl.NumberFormat(site.locale, { style: 'percent', maximumFractionDigits: 0 }).format(
      figures.total === 0 ? 0 : count / figures.total,
    )
}

/**
 * The figures split by scale: each scale with claims on it, with its own
 * counts and total. Claims on different scales are never drawn on one bar.
 */
export function scalesOf(
  site: SiteInfo,
  figures: Figures,
): { scale: RatingScale; figures: Figures }[] {
  return site.ratingScales.flatMap((scale) => {
    const byRating: Record<string, number> = {}
    for (const rating of scale.ratings) {
      const count = figures.byRating[rating.slug]
      if (count) byRating[rating.slug] = count
    }
    const total = Object.values(byRating).reduce((sum, n) => sum + n, 0)
    // Each scale keeps the form the API chose for the whole set (section 10.4).
    return total > 0 ? [{ scale, figures: { ...figures, total, byRating, byTier: {} } }] : []
  })
}

type Choice = { value: string; label: string }

/** The ratings of the site's scales, as filter choices. Retired ratings are left out. */
export const ratingChoices = (site: SiteInfo): Choice[] =>
  site.ratingScales.flatMap((scale) =>
    scale.ratings.filter((r) => !r.retired).map((r) => ({ value: r.slug, label: r.label })),
  )

export { claimPath, formatPartialDate }

/** The form for sending an update about a claim: `/{lang}/{cc}/p/{claim}/update`. */
export const updatePath = (locale: string, code: string, slug: string, kind?: string): string =>
  `${claimPath(locale, code, slug)}/update${kind ? `?kind=${kind}` : ''}`
