import type { ActorSummary, ClaimSummary, SearchItem } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import { PageShell, SearchView } from '@promisetracker/ui'
import type { Metadata } from 'next'

import { findSite, getActor, getClaim, LOGO, loadShell, orNull, search } from '@/data'
import { suggestions } from '@/picks'
import { alternates } from '@/seo'

type Props = {
  params: Promise<{ lang: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Rendered for each request. The language layout's empty `generateStaticParams`
 * makes pages under it static by default, and a static page can't read the
 * query, so the production build fails it with DYNAMIC_SERVER_USAGE.
 */
export const dynamic = 'force-dynamic'

/** The contract's limits on `q` (section 12.2). Shorter text shows the box alone. */
const MIN_QUERY = 2
const MAX_QUERY = 100

/** How many matching people and claims the page shows as cards and rows. */
const MAX_PEOPLE = 12
const MAX_CLAIMS = 30

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  const site = await findSite(lang)
  // Results change as the record does, and each address is someone's words.
  return site
    ? {
        title: site.strings.search,
        robots: { index: false, follow: true },
        alternates: alternates(site, '/search'),
      }
    : {}
}

/** The country and slug of a result's address, such as `/ke/e/william-ruto`. */
function parse(item: SearchItem, kind: 'e' | 'p'): { code: string; slug: string } | null {
  const [, code, segment, slug] = item.url.split('/')
  return code && slug && segment === kind ? { code, slug } : null
}

/**
 * A search result names a record and its address. The redesign's cards show
 * the record itself, so each one is read, through the same cache as its page.
 */
async function people(lang: string, items: readonly SearchItem[]) {
  const found = await Promise.all(
    items.slice(0, MAX_PEOPLE).map(async (item) => {
      const at = parse(item, 'e')
      const actor = at ? await orNull(getActor(lang, at.code, at.slug)) : null
      const summary: (ActorSummary & { country: string }) | null =
        at && actor && !isNotAvailable(actor) ? { ...actor, country: at.code } : null
      return summary
    }),
  )
  return found.filter((actor) => actor !== null)
}

async function claims(lang: string, items: readonly SearchItem[]) {
  const found = await Promise.all(
    items.slice(0, MAX_CLAIMS).map(async (item) => {
      const at = parse(item, 'p')
      const claim = at ? await orNull(getClaim(lang, at.code, at.slug)) : null
      const summary: ClaimSummary | null = claim && !isNotAvailable(claim) ? claim : null
      return summary
    }),
  )
  return found.filter((claim) => claim !== null)
}

/**
 * The search page (section 10.2): `/en/search?q=nairobi`. A place comes with
 * everyone who represents it, from the president down, then people, claims
 * and topics. `?country=ke` keeps to one country. The address holds the
 * search, so results can be shared.
 */
export default async function SearchPage({ params, searchParams }: Props) {
  const { lang } = await params
  const { q: rawQ, country: rawCountry } = await searchParams
  const shell = await loadShell(lang)
  const query = typeof rawQ === 'string' ? rawQ.trim().slice(0, MAX_QUERY) : ''
  const country =
    typeof rawCountry === 'string' && /^[a-z]{2}$/.test(rawCountry) ? rawCountry : undefined
  const results =
    query.length >= MIN_QUERY ? await search(lang, query, country ? { country } : {}) : null
  const [matchedPeople, matchedClaims, examples] = await Promise.all([
    results ? people(lang, results.actors) : [],
    results ? claims(lang, results.claims) : [],
    results ? [] : suggestions(lang, shell.site, shell.countries),
  ])
  return (
    <PageShell {...shell} logo={LOGO} search={false}>
      <SearchView
        site={shell.site}
        query={query}
        results={results}
        people={matchedPeople}
        claims={matchedClaims}
        suggestions={examples}
        countryNames={Object.fromEntries(shell.countries.map((c) => [c.code, c.name]))}
      />
    </PageShell>
  )
}
