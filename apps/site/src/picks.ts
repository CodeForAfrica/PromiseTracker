import 'server-only'

import type { ClaimSummary, CountrySummary, SiteInfo } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import type { FocusPerson, FocusPlace } from '@promisetracker/ui'
import { searchExamples } from '@promisetracker/ui'

import { getActor, getArea, getClaim, getTheme, orNull } from '@/data'

/** A read that may name something since unpublished, or never published in this language. */
export const available = async <T>(
  read: Promise<T>,
): Promise<Exclude<T, { error: string }> | null> => {
  const found = await orNull(read)
  return found && !isNotAvailable(found) ? (found as Exclude<T, { error: string }>) : null
}

/** How many people In focus shows beside the place. */
const PEOPLE = 3

/**
 * The people a theme's claims name, each once, in the claims' order, those
 * with a photograph first, up to three.
 */
export async function focusPeople(
  lang: string,
  claims: readonly ClaimSummary[],
): Promise<FocusPerson[]> {
  const seen = new Set<string>()
  const refs = claims.flatMap(({ country, actor }) => {
    const key = `${country}/${actor.slug}`
    if (actor.kind !== 'person' || seen.has(key)) return []
    seen.add(key)
    return [{ country, slug: actor.slug }]
  })
  const people = await Promise.all(
    refs.map(async ({ country, slug }): Promise<FocusPerson | null> => {
      const actor = await available(getActor(lang, country, slug))
      return actor ? { ...actor, country } : null
    }),
  )
  const found = people.filter((p): p is FocusPerson => p !== null)
  return [...found.filter((p) => p.image), ...found.filter((p) => !p.image)].slice(0, PEOPLE)
}

/** The place an editor picked, with its country's name. */
export async function focusPlace(
  lang: string,
  site: SiteInfo,
  countries: readonly CountrySummary[],
): Promise<FocusPlace | null> {
  const pick = site.picks.featuredArea
  if (!pick) return null
  const area = await available(getArea(lang, pick.country, pick.slug))
  if (!area) return null
  const name = countries.find((c) => c.code === pick.country)?.name
  return { area, country: { code: pick.country, name: name ?? pick.country.toUpperCase() } }
}

/** What the search box suggests: a place, a person and a topic from the homepage's picks. */
export async function suggestions(
  lang: string,
  site: SiteInfo,
  countries: readonly CountrySummary[],
): Promise<string[]> {
  const { featuredClaim, inFocus } = site.picks
  const [place, theme, claim] = await Promise.all([
    focusPlace(lang, site, countries),
    inFocus ? available(getTheme(lang, inFocus)) : null,
    featuredClaim ? available(getClaim(lang, featuredClaim.country, featuredClaim.slug)) : null,
  ])
  const people = theme ? await focusPeople(lang, theme.claims) : []
  return searchExamples({ place, people, claim })
}
