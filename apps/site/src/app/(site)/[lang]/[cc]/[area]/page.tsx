import type { Actor, ClaimSummary } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  AreaHero,
  AreaSeatsOnly,
  actorPath,
  answeringFor,
  ClaimFilters,
  ClaimTable,
  CountBadge,
  fill,
  localePath,
  localPeople,
  NotAvailableNotice,
  OfficialBand,
  PageShell,
  Representatives,
  ratingChoices,
  SeatPage,
  seatLabel,
  topicChoices,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import {
  findSite,
  followRedirect,
  getActor,
  getArea,
  getClaims,
  getCountry,
  getSeat,
  getTopics,
  LOGO,
  loadShell,
  orNotFound,
  orNull,
} from '@/data'
import { EditorPage, editorPageMetadata, isCountrySegment } from '@/editorPage'
import { alternates } from '@/seo'

type Props = {
  params: Promise<{ lang: string; cc: string; area: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const SORTS = ['deadline', 'title'] as const
type Sort = (typeof SORTS)[number]
const one = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' && /^[a-z0-9-]{1,100}$/.test(value) ? value : undefined
const sortParam = (value: string | string[] | undefined): Sort =>
  SORTS.find((sort) => sort === value) ?? 'deadline'

/**
 * Rendered for each request, since the claims list reads its filters from the query. The
 * language layout's empty `generateStaticParams` makes pages under it static by default, and a
 * static page can't read the query, so the production build fails it with DYNAMIC_SERVER_USAGE.
 */
export const dynamic = 'force-dynamic'

/** The segment after the country is an area or a national office (section 11.2). */
async function load(lang: string, cc: string, slug: string) {
  const area = await orNull(getArea(lang, cc, slug))
  if (area) return { area, seat: null }
  return { area: null, seat: await orNull(getSeat(lang, cc, slug)) }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc, area: slug } = await params
  if (!isCountrySegment(cc)) return editorPageMetadata(lang, `${cc}/${slug}`)
  const site = await findSite(lang)
  if (!site) return {}
  const { area, seat } = await load(lang, cc, slug)
  const links = { alternates: alternates(site, `/${cc}/${slug}`) }
  if (area && !isNotAvailable(area)) return { title: area.name, ...links }
  if (seat && !isNotAvailable(seat)) return { title: seatLabel(seat), ...links }
  return {}
}

/**
 * An area's page, or a national seat's (sections 10.2 and 11.2).
 *
 * - An area with one seat and one holder leads to that holder.
 * - An area with a page of its own shows its hero and its seats' holders.
 *   One without lists its seats.
 * - A national seat with one holder leads to them. One with several lists them.
 * - A renamed area or office leads to its new address.
 */
export default async function AreaPage({ params, searchParams }: Props) {
  const { lang, cc, area: slug } = await params
  // A first segment that is not a country is an editor page (section 11.2).
  if (!isCountrySegment(cc)) return <EditorPage lang={lang} path={`${cc}/${slug}`} />
  const shell = await loadShell(lang)
  const { area, seat } = await load(lang, cc, slug)
  const found = area ?? seat
  if (found && isNotAvailable(found)) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <NotAvailableNotice site={shell.site} notAvailable={found} path={`/${cc}/${slug}`} />
      </PageShell>
    )
  }

  if (seat && !isNotAvailable(seat)) {
    const [only] = seat.holders
    if (seat.holders.length === 1 && only) redirect(actorPath(lang, cc, only.slug))
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <SeatPage site={shell.site} code={cc} seat={seat} />
      </PageShell>
    )
  }

  if (!area || isNotAvailable(area)) {
    await followRedirect(lang, `/${cc}/${slug}`)
    notFound()
  }
  if (area.type === 'country' || area.seats.length === 0) notFound()
  const [single] = area.seats
  const [holder] = single?.holders ?? []
  if (area.seats.length === 1 && single?.holders.length === 1 && holder) {
    redirect(actorPath(lang, cc, holder.slug))
  }

  const country = await orNotFound(getCountry(lang, cc))
  if (isNotAvailable(country)) notFound()
  if (!area.hasPage) {
    return (
      <PageShell {...shell} logo={LOGO} active={country.code}>
        <AreaSeatsOnly site={shell.site} code={country.code} area={area} />
      </PageShell>
    )
  }
  const answering = answeringFor(area, await holders(lang, cc, area.representatives))
  const local = localPeople(answering)
  const raw = await searchParams
  const filters = {
    rating: one(raw.rating),
    topic: one(raw.topic),
    official: one(raw.official),
    sort: sortParam(raw.sort),
  }
  const all = raw.all === '1'
  const [claims, topics] = await Promise.all([
    claimsOf(lang, cc, local, filters),
    local.some((p) => p.record.total > 0) ? orNull(getTopics(lang)) : null,
  ])
  const site = shell.site
  const t = site.strings
  const shown = all ? claims.items : claims.items.slice(0, SHOWN)
  const everything = `${localePath(lang, `/${cc}/${area.slug}`)}?${new URLSearchParams(
    Object.entries({
      ...filters,
      sort: filters.sort === 'deadline' ? undefined : filters.sort,
      all: '1',
    }).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  )}#claims`
  const filtered = Boolean(filters.rating || filters.topic || filters.official)
  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      <AreaHero site={site} country={country} area={area} answering={answering} />
      <Representatives
        site={site}
        code={country.code}
        country={country.name}
        answering={answering}
      />
      {(claims.total > 0 || filtered) && (
        <OfficialBand
          id="claims"
          title={fill(t.claimsForPlace, { place: area.name })}
          aside={
            shown.length < claims.total ? (
              <Link href={everything} className="ms-auto text-[12px] font-medium text-ink-2">
                {fill(t.allCount, { n: String(claims.total) })}
              </Link>
            ) : (
              <CountBadge n={claims.total} />
            )
          }
        >
          <ClaimFilters
            site={site}
            compact
            fields={[
              { name: 'rating', label: t.filterRating, choices: ratingChoices(site) },
              {
                name: 'topic',
                label: t.filterTopic,
                choices: topicChoices((topics?.items ?? []).filter((topic) => topic.claims > 0)),
              },
              {
                name: 'official',
                label: t.colOfficial,
                choices: local
                  .filter((p) => p.record.total > 0)
                  .map((p) => ({ value: p.slug, label: p.name })),
              },
              { name: 'sort', label: t.sortBy, choices: [{ value: 'title', label: t.sortTitle }] },
            ]}
            selected={{
              rating: filters.rating ?? '',
              topic: filters.topic ?? '',
              official: filters.official ?? '',
              sort: filters.sort === 'deadline' ? '' : filters.sort,
            }}
          />
          {shown.length === 0 ? (
            <p className="rounded-lg bg-surface p-6 text-[14px] text-ink-2">{t.noClaims}</p>
          ) : (
            <ClaimTable site={site} code={country.code} claims={shown} column="actor" />
          )}
        </OfficialBand>
      )}
    </PageShell>
  )
}

/** Everyone who holds a seat answering for the place, each once, read in full for their records. */
async function holders(
  lang: string,
  cc: string,
  seats: readonly { holders: readonly { slug: string }[] }[],
): Promise<Actor[]> {
  const slugs = [...new Set(seats.flatMap((seat) => seat.holders.map((h) => h.slug)))]
  const found = await Promise.all(slugs.map((slug) => orNull(getActor(lang, cc, slug))))
  return found.filter((a): a is Actor => a !== null && !isNotAvailable(a))
}

/** How many claims the page shows before "All". */
const SHOWN = 10

/**
 * The claims of the people who answer for the place itself and the places
 * inside it: the place's own record, which the snapshot adds up. The API
 * lists claims one actor at a time, so each person's are read and merged.
 * The country's seats are left out: their claims are about the whole country.
 */
async function claimsOf(
  lang: string,
  cc: string,
  people: readonly Actor[],
  filters: {
    rating?: string | undefined
    topic?: string | undefined
    official?: string | undefined
    sort: Sort
  },
): Promise<{ items: ClaimSummary[]; total: number }> {
  const lists = await Promise.all(
    people
      .filter((person) => person.record.total > 0)
      .filter((person) => !filters.official || person.slug === filters.official)
      .map((person) =>
        orNull(
          getClaims(lang, cc, {
            actor: person.slug,
            rating: filters.rating,
            topic: filters.topic,
            sort: filters.sort,
            limit: 100,
          }),
        ),
      ),
  )
  const due = (claim: ClaimSummary) => claim.deadline?.value ?? '9999'
  const order =
    filters.sort === 'title'
      ? (a: ClaimSummary, b: ClaimSummary) => a.title.localeCompare(b.title, lang)
      : (a: ClaimSummary, b: ClaimSummary) => due(a).localeCompare(due(b))
  return {
    items: lists.flatMap((list) => (list ? list.items : [])).sort(order),
    total: lists.reduce((n, list) => n + (list?.total ?? 0), 0),
  }
}
