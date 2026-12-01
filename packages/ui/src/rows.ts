import type {
  ClaimSummary,
  Figures,
  Image,
  PartialDate,
  Rating,
  RatingScale,
  SiteInfo,
} from '@promisetracker/contract'

import { actorPath } from './actors'
import { scalesOf } from './claims'
import { fill } from './fill'
import { monthYear, pct, shortDate } from './format'
import { claimPath } from './paths'
import { tierCount } from './ratings'

/**
 * What the promise cards and lists compute from a claim and the site: the
 * timing line, the elapsed bar and the row data for the filterable table.
 * Every judgement comes from the claim's rating scale (D22), never a slug.
 */

const WORDS: Readonly<Record<string, readonly string[]>> = {
  // biome-ignore format: one table per language reads better on a line
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  // biome-ignore format: as above
  fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'],
}

/** Small numbers as words, as the editorial style asks for in running text. Digits otherwise. */
export function words(n: number, locale: string, capital = false): string {
  const w = WORDS[locale]?.[n] ?? String(n)
  return capital ? w.charAt(0).toUpperCase() + w.slice(1) : w
}

/** The scale a claim is rated on. */
export function claimScale(site: SiteInfo, claim: ClaimSummary): RatingScale | null {
  const byId = site.ratingScales.find((s) => s.id === claim.ratingScale)
  if (byId) return byId
  const slug = claim.rating?.slug
  return slug
    ? (site.ratingScales.find((s) => s.ratings.some((r) => r.slug === slug)) ?? null)
    : null
}

/** How many claims sit in each scale's first tier, the one that means kept. */
export function keptCount(site: SiteInfo, figures: Figures): number {
  return scalesOf(site, figures).reduce((sum, { scale, figures: part }) => {
    const first = scale.tiers[0]
    return first ? sum + tierCount(scale, part.byRating, first.slug) : sum
  }, 0)
}

/** The rating most claims carry, for a portrait's ring. Ties go to the one listed first. */
export function dominantRating(site: SiteInfo, figures: Figures): Rating | null {
  let best: Rating | null = null
  let most = 0
  for (const { scale, figures: part } of scalesOf(site, figures)) {
    for (const rating of scale.ratings) {
      const n = part.byRating[rating.slug] ?? 0
      if (n > most) {
        best = rating
        most = n
      }
    }
  }
  return best
}

/** "142 promises" and "58% kept", or "3 of 5 kept" below the threshold (section 10.4). */
export function recordTally(site: SiteInfo, figures: Figures): { promises: string; kept: string } {
  const t = site.strings
  const n = figures.total
  const k = keptCount(site, figures)
  return {
    promises: n === 1 ? t.cardPromise : fill(t.cardPromises, { n: String(n) }),
    // With no claims there is nothing to call kept, so the line is left out.
    kept:
      n === 0
        ? ''
        : figures.form === 'percentages'
          ? fill(t.cardKept, { n: String(pct(k, n)) })
          : fill(t.cardKeptOf, { k: String(k), n: String(n) }),
  }
}

/** "Aug 2027", or the year alone for a date known only to the year. */
export function cardDate(locale: string, date: PartialDate): string {
  return date.precision === 'year' ? date.value.slice(0, 4) : monthYear(date.value, locale)
}

/** A partial date's month as a running number, taking the last month of a bare year. */
function monthIndex(date: PartialDate): number {
  const [y = 0, m = 12] = date.value.split('-').map(Number)
  return y * 12 + (date.precision === 'year' ? 11 : m - 1)
}

/** The first moment of a partial date, in UTC. */
function startOf(date: PartialDate): number {
  const [y = 0, m = 1, d = 1] = date.value.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

/** The last moment of a partial date: the end of its day, month or year. */
function endOf(date: PartialDate): number {
  const [y = 0, m = 12, d] = date.value.split('-').map(Number)
  if (date.precision === 'day' && d !== undefined) return Date.UTC(y, m - 1, d + 1) - 1
  return Date.UTC(y, date.precision === 'year' ? 12 : m, 1) - 1
}

export type Timing = { tone: 'neutral' | 'alert' | 'good'; text: string }

export type TimingOptions = {
  /** The actor's term is over, so the rating stands as the last word on it. */
  final?: boolean
  /** For tests. Defaults to now. */
  today?: Date
}

/**
 * Where a claim stands against its deadline: "10 months left", "Overdue by
 * 2 years", "Met on time", "Deadline passed". A claim on its scale's best
 * rating is met. A passed deadline is overdue only for ratings that need a
 * deadline, the ones that say the promise is late.
 */
export function claimTiming(
  site: SiteInfo,
  claim: ClaimSummary,
  options: TimingOptions = {},
): { elapsed: number | null; timing: Timing | null } {
  const t = site.strings
  const today = options.today ?? new Date()
  const now = today.getTime()
  const { saidOn, deadline, rating } = claim
  const elapsed =
    saidOn && deadline && endOf(deadline) > startOf(saidOn)
      ? Math.max(0, Math.min(100, pct(now - startOf(saidOn), endOf(deadline) - startOf(saidOn))))
      : null
  const neutral = (text: string): Timing => ({ tone: 'neutral', text })
  if (options.final) return { elapsed, timing: neutral(t.timingFinal) }
  if (!deadline) return { elapsed, timing: null }
  const scale = claimScale(site, claim)
  if (rating && scale && rating.value === scale.bestValue) {
    return { elapsed, timing: { tone: 'good', text: t.timingMet } }
  }
  const thisMonth = today.getUTCFullYear() * 12 + today.getUTCMonth()
  if (now > endOf(deadline)) {
    if (!rating?.needsDeadline) return { elapsed, timing: neutral(t.timingPassed) }
    const late = Math.max(1, thisMonth - monthIndex(deadline))
    const text =
      late >= 12
        ? span(late, t.timingOverdueYear, t.timingOverdueYears)
        : late === 1
          ? t.timingOverdueMonth
          : fill(t.timingOverdueMonths, { n: String(late) })
    return { elapsed, timing: { tone: 'alert', text } }
  }
  const left = Math.max(1, monthIndex(deadline) - thisMonth)
  const text =
    left >= 12
      ? span(left, t.timingYearLeft, t.timingYearsLeft)
      : left === 1
        ? t.timingMonthLeft
        : fill(t.timingMonthsLeft, { n: String(left) })
  return { elapsed, timing: neutral(text) }
}

/** A number of months as whole years, in the singular or plural text. */
function span(months: number, one: string, many: string): string {
  const years = Math.round(months / 12)
  return years === 1 ? one : fill(many, { n: String(years) })
}

/** "Reviewed 4 Sep 2026 · 3 sources", leaving out what the claim lacks. */
export function reviewedLine(site: SiteInfo, claim: ClaimSummary): string {
  const t = site.strings
  return [
    claim.lastReviewedAt
      ? fill(t.cardReviewed, { date: shortDate(claim.lastReviewedAt, site.locale) })
      : null,
    claim.sources === 0
      ? null
      : claim.sources === 1
        ? t.cardSource
        : fill(t.cardSources, { n: String(claim.sources) }),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** A serialisable, translated claim row for the client-side table. */
export type PromiseRowData = {
  slug: string
  href: string
  image: Image | null
  title: string
  /** The rating's slug, for the filter. Empty when the claim has none. */
  rating: string
  ratingLabel: string
  ratingColour: string
  ratingText: string
  topic: string
  topicName: string
  official: string
  officialName: string
  officialHref: string
  country: string
  countryName: string
  placeName: string
  dueLabel: string
  dueAlert: boolean
  /** Sorts claims with no deadline last. */
  dueSort: string
  reviewed: string
}

export function toRowData(
  site: SiteInfo,
  claim: ClaimSummary,
  options: TimingOptions & { countryName?: string } = {},
): PromiseRowData {
  const t = site.strings
  const locale = site.locale
  const { timing } = claimTiming(site, claim, options)
  const due = claim.deadline ? cardDate(locale, claim.deadline) : claim.deadlineText
  const alert = timing?.tone === 'alert'
  const countryName = options.countryName ?? claim.country.toUpperCase()
  return {
    slug: claim.slug,
    href: claimPath(locale, claim.country, claim.slug),
    image: claim.image,
    title: claim.title,
    rating: claim.rating?.slug ?? '',
    ratingLabel: claim.rating?.label ?? '',
    ratingColour: claim.rating?.colour ?? '',
    ratingText: claim.rating?.textColour ?? '',
    topic: claim.topic?.slug ?? '',
    topicName: claim.topic?.name ?? '',
    official: claim.actor.slug,
    officialName: claim.actor.name,
    officialHref: actorPath(locale, claim.country, claim.actor.slug),
    country: claim.country,
    countryName,
    // "Nairobi County, Kenya", or the country alone for a national claim.
    placeName: [claim.place, countryName].filter(Boolean).join(', '),
    dueLabel: due
      ? fill(timing?.tone === 'good' ? t.listMet : alert ? t.listOverdue : t.cardDue, {
          date: due,
        })
      : '',
    dueAlert: alert,
    dueSort: claim.deadline?.value ?? '9999',
    reviewed: claim.lastReviewedAt ?? '',
  }
}

export type PromiseTableLabels = {
  country: string
  rating: string
  topic: string
  official: string
  all: string
  sort: string
  soonest: string
  reviewed: string
  none: string
  clear: string
  more: string
}

/** The table's labels from the site's strings, so the client component gets only text. */
export const promiseTableLabels = (site: SiteInfo): PromiseTableLabels => {
  const t = site.strings
  return {
    country: t.filterCountry,
    rating: t.filterRating,
    topic: t.filterTopic,
    official: t.listOfficial,
    all: t.filterAll,
    sort: t.listSort,
    soonest: t.listSoonest,
    reviewed: t.listReviewed,
    none: t.listNone,
    clear: t.listClear,
    more: t.listMore,
  }
}
