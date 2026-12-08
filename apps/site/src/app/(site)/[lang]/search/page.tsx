import type { Actor, Claim, NotAvailable, SearchResults } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import { PageShell, SearchView } from '@promisetracker/ui'
import type { Metadata } from 'next'

import { findSite, getActor, getClaim, LOGO, loadShell, orNull, search } from '@/data'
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

/**
 * How many people and claims a search reads in full, for their photographs,
 * ratings and records. The search itself returns ten of each at most; the
 * cap keeps a place with many seats, such as a council, from flooding one render.
 */
const READ_IN_FULL = 24

/** A country code and slug from a result's address, such as `/ke/e/william-ruto`. */
function addressOf(url: string, kind: 'e' | 'p'): { code: string; slug: string } | null {
  const [, code, k, slug, ...rest] = url.split('/')
  return code && k === kind && slug && rest.length === 0 ? { code, slug } : null
}

/** A read that may find nothing, or a record not published in this language: null for both. */
async function shown<T>(read: Promise<T | NotAvailable>): Promise<T | null> {
  const found = await orNull(read)
  return found && !isNotAvailable(found) ? found : null
}

/** The people and claims behind a search's results, read in full. */
async function readInFull(lang: string, results: SearchResults) {
  const wanted = [
    ...results.places.flatMap((place) =>
      place.representatives.flatMap((seat) =>
        seat.holders.map((holder) => ({ code: place.country, slug: holder.slug })),
      ),
    ),
    ...results.actors.flatMap((item) => addressOf(item.url, 'e') ?? []),
  ]
  const unique = wanted
    .filter((w, i) => wanted.findIndex((o) => o.code === w.code && o.slug === w.slug) === i)
    .slice(0, READ_IN_FULL)
  const claimed = results.claims.flatMap((item) => addressOf(item.url, 'p') ?? [])
  const [people, claims] = await Promise.all([
    Promise.all(
      unique.map(async ({ code, slug }) => {
        const actor = await shown(getActor(lang, code, slug))
        return actor ? { country: code, actor } : null
      }),
    ),
    Promise.all(
      claimed.slice(0, READ_IN_FULL).map(({ code, slug }) => shown(getClaim(lang, code, slug))),
    ),
  ])
  return {
    people: people.filter((p): p is { country: string; actor: Actor } => p !== null),
    claims: claims.filter((c): c is Claim => c !== null),
  }
}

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
  const full = results ? await readInFull(lang, results) : { people: [], claims: [] }
  return (
    // The page has its own search box, so the header leaves its one out.
    <PageShell {...shell} logo={LOGO} search={false}>
      <SearchView
        site={shell.site}
        query={query}
        results={results}
        countries={shell.countries}
        people={full.people}
        claims={full.claims}
      />
    </PageShell>
  )
}
