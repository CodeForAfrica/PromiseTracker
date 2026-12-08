import type { ClaimSummary } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  ClaimFilters,
  ClaimTable,
  Container,
  CountBadge,
  CountryCards,
  NotAvailableNotice,
  OfficialBand,
  PageShell,
  ratingChoices,
  SectionLabel,
  TopicHero,
  topicPath,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { findSite, getClaims, getTopic, LOGO, loadShell, orNotFound } from '@/data'
import { alternates } from '@/seo'

type Props = {
  params: Promise<{ lang: string; topic: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, topic } = await params
  const site = await findSite(lang)
  if (!site) return {}
  const found = await orNotFound(getTopic(lang, topic))
  return isNotAvailable(found)
    ? {}
    : { title: found.name, alternates: alternates(site, `/topics/${found.slug}`) }
}

/** How many of each country's latest claims a topic page lists. */
const PER_COUNTRY = 10

const slugParam = (value: unknown): string | undefined =>
  typeof value === 'string' && /^[a-z0-9-]+$/.test(value) ? value : undefined

/** A link with the redesign's trailing arrow, such as "Next page →". */
function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="text-[12.5px] leading-normal font-medium tracking-[.03em] text-link hover:opacity-70"
    >
      {children}{' '}
      <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
        →
      </span>
    </Link>
  )
}

/**
 * A topic's page (section 10.2), in the redesign's layout: the hero with the
 * topic's figures, a card for each country, and the claims on the subject.
 * `?country=ke` lists one country's claims, and `?rating=` one rating's.
 */
export default async function TopicPage({ params, searchParams }: Props) {
  const { lang, topic: slug } = await params
  const { country: asked, rating: rawRating, cursor: rawCursor } = await searchParams
  const shell = await loadShell(lang)
  const topic = await orNotFound(getTopic(lang, slug))
  if (isNotAvailable(topic)) {
    return (
      <PageShell {...shell} logo={LOGO}>
        <NotAvailableNotice site={shell.site} notAvailable={topic} path={`/topics/${slug}`} />
      </PageShell>
    )
  }
  const site = shell.site
  const t = site.strings
  const country = topic.countries.find((c) => c.country.code === asked)?.country.code ?? null
  const rating = ratingChoices(site).find((r) => r.value === slugParam(rawRating))?.value
  const shown = country
    ? topic.countries.filter((c) => c.country.code === country)
    : topic.countries
  // One country's claims page through with a cursor. Every country's together
  // show each one's latest, with a link to the rest.
  const cursor =
    country && typeof rawCursor === 'string' && /^\d+$/.test(rawCursor) ? rawCursor : undefined
  const [lists, latest] = await Promise.all([
    Promise.all(
      shown.map(({ country: c }) =>
        orNotFound(
          getClaims(lang, c.code, {
            topic: slug,
            rating,
            limit: country ? undefined : PER_COUNTRY,
            cursor,
          }),
        ),
      ),
    ),
    // Each country's latest claims, unfiltered, for the photographs on its card and the hero.
    Promise.all(
      topic.countries.map(({ country: c }) =>
        orNotFound(getClaims(lang, c.code, { topic: slug, limit: PER_COUNTRY })),
      ),
    ),
  ])
  const claims: ClaimSummary[] = lists.flatMap((list) => list.items)
  const total = lists.reduce((n, list) => n + list.total, 0)
  const photoOf = (i: number) => latest[i]?.items.find((c) => c.image)?.image ?? null
  const filters = { ...(country ? { country } : {}), ...(rating ? { rating } : {}) }
  const nextCursor = country ? lists[0]?.nextCursor : null
  const next = nextCursor
    ? `${topicPath(lang, topic.slug)}?${new URLSearchParams({ ...filters, cursor: nextCursor })}`
    : null
  // Without a country, a country with more claims than shown links to all of them.
  const more = country
    ? []
    : shown.filter((_, i) => (lists[i]?.total ?? 0) > PER_COUNTRY).map((c) => c.country)

  return (
    <PageShell {...shell} logo={LOGO}>
      <TopicHero
        site={site}
        topic={topic}
        image={topic.countries.map((_, i) => photoOf(i)).find(Boolean) ?? null}
      />
      {topic.countries.length > 0 && (
        <section aria-labelledby="by-country">
          <Container className="pt-11 pb-8">
            <SectionLabel id="by-country">{t.figuresByCountry}</SectionLabel>
            <CountryCards
              site={site}
              topic={topic.slug}
              countries={topic.countries.map((c, i) => ({ ...c, image: photoOf(i) }))}
            />
          </Container>
        </section>
      )}
      <OfficialBand id="claims" title={t.claimsOnTopic} aside={<CountBadge n={total} />}>
        <ClaimFilters
          site={site}
          compact
          fields={[
            {
              name: 'country',
              label: t.filterCountry,
              choices:
                topic.countries.length > 1
                  ? topic.countries.map((c) => ({ value: c.country.code, label: c.country.name }))
                  : [],
            },
            { name: 'rating', label: t.filterRating, choices: ratingChoices(site) },
          ]}
          selected={{ country: country ?? '', rating: rating ?? '' }}
        />
        {claims.length === 0 ? (
          <p className="rounded-lg bg-surface p-6 text-[14px] text-ink-2">{t.noClaims}</p>
        ) : (
          <ClaimTable site={site} claims={claims} />
        )}
        {next && (
          <p className="mt-[18px]">
            <MoreLink href={next}>{t.nextPage}</MoreLink>
          </p>
        )}
        {more.length > 0 && (
          <ul className="mt-[18px] flex flex-wrap gap-x-5 gap-y-2">
            {more.map((c) => (
              <li key={c.code}>
                <MoreLink
                  href={`${topicPath(lang, topic.slug)}?${new URLSearchParams({ ...filters, country: c.code })}`}
                >
                  {c.name}
                </MoreLink>
              </li>
            ))}
          </ul>
        )}
      </OfficialBand>
    </PageShell>
  )
}
