import { isNotAvailable } from '@promisetracker/sdk'
import {
  ArchivedBanner,
  ArchivedClosing,
  ArchivedIntro,
  analysisRule,
  ChangeCards,
  ClaimFilters,
  ClaimTable,
  CountBadge,
  finalStatus,
  KeyClaimFeature,
  LatestAnalysis,
  labelPair,
  listRule,
  localePath,
  NotAvailableNotice,
  OfficialBand,
  OfficialHero,
  PageShell,
  RecordSoFar,
  ratingChoices,
  shows,
  TermList,
  topicChoices,
  WhatIsAClaim,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  findSite,
  followRedirect,
  getActor,
  getClaim,
  getClaims,
  getTopics,
  LOGO,
  loadShell,
  orNotFound,
  orNull,
} from '@/data'
import { alternates, jsonLd } from '@/seo'
import { actorData } from '@/structured'

type Props = {
  params: Promise<{ lang: string; cc: string; actor: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** A filter's value from the address, if it could be a slug. Anything else is ignored. */
const slugParam = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' && SLUG.test(value) ? value : undefined

const SORTS = ['deadline', 'recent', 'title'] as const
type Sort = (typeof SORTS)[number]
const sortParam = (value: string | string[] | undefined): Sort | undefined =>
  SORTS.find((sort) => sort === value)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc, actor } = await params
  const site = await findSite(lang)
  if (!site) return {}
  const found = await orNull(getActor(lang, cc, actor))
  return found && !isNotAvailable(found)
    ? { title: found.name, alternates: alternates(site, `/${cc}/e/${found.slug}`) }
    : {}
}

/**
 * An actor's page (sections 10.2 and 11.2). Its address never changes: a
 * past office holder keeps it and shows the archived record. A renamed slug
 * leads here permanently. Their claims follow, filtered by rating and topic
 * in the address.
 */
export default async function ActorPage({ params, searchParams }: Props) {
  const { lang, cc, actor: slug } = await params
  const raw = await searchParams
  const shell = await loadShell(lang)
  const actor = await orNull(getActor(lang, cc, slug))
  if (!actor) {
    await followRedirect(lang, `/${cc}/e/${slug}`)
    notFound()
  }
  if (isNotAvailable(actor)) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <NotAvailableNotice site={shell.site} notAvailable={actor} path={`/${cc}/e/${slug}`} />
      </PageShell>
    )
  }
  const archived = actor.stage === 'past'
  // An archived record lists every claim with its final rating, unfiltered (section 11.2).
  const filters = archived
    ? {}
    : { rating: slugParam(raw.rating), topic: slugParam(raw.topic), sort: sortParam(raw.sort) }
  const cursor = typeof raw.cursor === 'string' && /^\d+$/.test(raw.cursor) ? raw.cursor : undefined
  const keySlug = actor.keyClaim?.claim.slug
  const [claims, topics, key] = await Promise.all([
    actor.record.total > 0
      ? orNotFound(getClaims(lang, cc, { actor: actor.slug, sort: 'deadline', ...filters, cursor }))
      : null,
    actor.record.total > 0 && !archived ? orNotFound(getTopics(lang)) : null,
    // The key claim in full, for its photograph, place and summary.
    keySlug ? orNull(getClaim(lang, cc, keySlug)) : null,
  ])
  const site = shell.site
  const t = site.strings
  const forced = site.sections
  const next = claims?.nextCursor
    ? `${localePath(lang, `/${cc}/e/${actor.slug}`)}?${new URLSearchParams(
        Object.entries({ ...filters, cursor: claims.nextCursor }).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )}`
    : null
  const newest = actor.latestChanges[0]?.update.date
  const reviewed = newest?.precision === 'day' ? newest.value : null
  const claimList = claims && (
    <OfficialBand
      id="claims"
      title={archived ? labelPair(t.claims, t.finalRatings) : t.claims}
      aside={
        archived ? (
          // The closed record states its total plainly, at the end of the row.
          <span className="text-[20px] leading-[1.2] font-medium">{claims.total}</span>
        ) : (
          <CountBadge n={claims.total} />
        )
      }
      asideEnd={archived}
    >
      {!archived && (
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
              name: 'sort',
              label: t.sortBy,
              choices: [
                { value: 'recent', label: t.sortRecent },
                { value: 'title', label: t.sortTitle },
              ],
            },
          ]}
          selected={{
            rating: filters.rating ?? '',
            topic: filters.topic ?? '',
            sort: filters.sort === 'deadline' ? '' : (filters.sort ?? ''),
          }}
        />
      )}
      {claims.items.length === 0 ? (
        <p className="rounded-lg bg-surface p-6 text-[14px] text-ink-2">{t.noClaims}</p>
      ) : (
        <ClaimTable
          site={site}
          claims={claims.items}
          status={archived ? finalStatus(site, actor) : undefined}
          thumbs={!archived}
        />
      )}
      {next && (
        <p className="mt-6">
          <Link href={next} className="text-[14px] font-medium tracking-[.03em]">
            {t.nextPage}
          </Link>
        </p>
      )}
    </OfficialBand>
  )
  const analysis = shows('actor.latest-analysis', forced, analysisRule(actor.analysis.length)) && (
    <LatestAnalysis site={site} articles={actor.analysis} />
  )
  // The terms list only adds something when there is more than the term the hero shows.
  const terms = actor.terms.length > 1 && <TermList site={site} code={cc} actor={actor} />
  const structured = (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: escaped by jsonLd
      dangerouslySetInnerHTML={{ __html: jsonLd(actorData(site, cc, actor)) }}
    />
  )

  if (archived) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        {structured}
        <ArchivedBanner site={site} code={cc} actor={actor} />
        <ArchivedIntro site={site} code={cc} actor={actor} />
        {forced['actor.closing-summary'] !== 'off' && <ArchivedClosing site={site} actor={actor} />}
        {claimList}
        {analysis}
        {terms}
      </PageShell>
    )
  }

  return (
    <PageShell {...shell} logo={LOGO} active={cc}>
      {structured}
      <OfficialHero site={site} code={cc} actor={actor} />
      {actor.record.total > 0 && <WhatIsAClaim site={site} />}
      {key && !isNotAvailable(key) && (
        <KeyClaimFeature site={site} claim={key} note={actor.keyClaim?.note ?? null} />
      )}
      {actor.record.total > 0 && (
        <RecordSoFar site={site} record={actor.record} lastReviewedAt={reviewed} />
      )}
      {claimList}
      {shows('actor.latest-changes', forced, listRule(actor.latestChanges.length)) && (
        <ChangeCards site={site} changes={actor.latestChanges.slice(0, 3)} />
      )}
      {analysis}
      {terms}
    </PageShell>
  )
}
