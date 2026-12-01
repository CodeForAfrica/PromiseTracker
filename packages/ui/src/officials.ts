import type { ActorSummary, Image, RatingScale, SiteInfo } from '@promisetracker/contract'

import { actorPath } from './actors'
import { scalesOf } from './claims'
import { fill } from './fill'
import { cardSeat } from './OfficialCard'
import { areaPath } from './paths'
import { isPale } from './ratings'
import { dominantRating, keptCount } from './rows'

/** One official in the officials index, ready for the client component. */
export type OfficialRowData = {
  slug: string
  href: string
  name: string
  image: Image | null
  party: string
  partySlug: string
  /** The portrait ring: the colour of their most common rating, or a neutral line. */
  ring: string
  office: string
  officeSlug: string
  place: string
  placeSlug: string
  placeHref: string | null
  scale: RatingScale | null
  counts: Record<string, number>
  total: number
  kept: number
  /** Null below the threshold, where no percentage or bar is shown (section 10.4). */
  keptPct: number | null
  keptLabel: string
}

export type OfficialsLabels = {
  filter: string
  title: string
  where: string
  party: string
  sort: string
  mostKept: string
  mostKeptFirst: string
  mostPromises: string
  name: string
  clearAll: string
  trackedAs: string
  trackedAll: string
  official: string
  answersFor: string
  record: string
  kept: string
  showRemaining: string
  noneMatch: string
  remove: string
}

export const officialsLabels = (site: SiteInfo): OfficialsLabels => {
  const t = site.strings
  return {
    filter: t.officialsFilter,
    title: t.officialsTitle,
    where: t.officialsWhere,
    party: t.countryParty,
    sort: t.listSort,
    mostKept: t.officialsMostKept,
    mostKeptFirst: t.officialsMostKeptFirst,
    mostPromises: t.officialsMostPromises,
    name: t.sortName,
    clearAll: t.officialsClearAll,
    trackedAs: t.officialsTrackedAs,
    trackedAll: t.officialsTrackedAll,
    official: t.listOfficial,
    answersFor: t.officialsAnswersFor,
    record: t.officialsRecord,
    kept: t.statKept,
    showRemaining: t.officialsShowRemaining,
    noneMatch: t.officialsNone,
    remove: t.officialsRemove,
  }
}

/** The officials index's rows, with every figure computed from the rating scales (D22). */
export function toOfficialRows(
  site: SiteInfo,
  code: string,
  actors: readonly ActorSummary[],
  countryName: string,
): OfficialRowData[] {
  const t = site.strings
  return actors.map((actor) => {
    const seat = cardSeat(actor)
    const part = scalesOf(site, actor.record)[0]
    const n = actor.record.total
    const k = keptCount(site, actor.record)
    const proportions = actor.record.form === 'percentages' && n > 0
    const dominant = proportions ? dominantRating(site, actor.record) : null
    return {
      slug: actor.slug,
      href: actorPath(site.locale, code, actor.slug),
      name: actor.name,
      image: actor.image,
      party: actor.party?.name ?? '',
      partySlug: actor.party?.slug ?? '',
      ring: dominant
        ? isPale(dominant.colour)
          ? 'var(--color-faint)'
          : dominant.colour
        : 'var(--color-line-2)',
      office: seat?.office.name ?? '',
      officeSlug: seat?.office.slug ?? '',
      place: seat?.area?.name ?? countryName,
      placeSlug: seat?.area?.slug ?? '',
      placeHref: seat?.area ? areaPath(site.locale, code, seat.area.slug) : null,
      scale: part?.scale ?? null,
      counts: { ...(part?.figures.byRating ?? {}) },
      total: n,
      kept: k,
      keptPct: proportions ? Math.round((k / n) * 100) : null,
      keptLabel: n === 0 ? t.officialsNoClaims : fill(t.cardKeptOf, { k: String(k), n: String(n) }),
    }
  })
}
