import type { ClaimSummary } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  ArchivedBanner,
  ArchivedIntro,
  analysisRule,
  ClosingSummary,
  Container,
  closingRule,
  Disclosure,
  FinalList,
  KeyPromise,
  LatestAnalysis,
  lastTerm,
  latestReview,
  listRule,
  NotAvailableNotice,
  OfficialHero,
  PageShell,
  PromiseTable,
  promiseTableLabels,
  RecentChanges,
  RecordSoFar,
  Section,
  SectionLabel,
  shows,
  toRowData,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import {
  findSite,
  followRedirect,
  getActor,
  getClaims,
  LOGO,
  loadShell,
  orNotFound,
  orNull,
} from '@/data'
import { alternates, jsonLd } from '@/seo'
import { actorData } from '@/structured'

type Props = { params: Promise<{ lang: string; cc: string; actor: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc, actor } = await params
  const site = await findSite(lang)
  if (!site) return {}
  const found = await orNull(getActor(lang, cc, actor))
  return found && !isNotAvailable(found)
    ? { title: found.name, alternates: alternates(site, `/${cc}/e/${found.slug}`) }
    : {}
}

/** Every claim the actor made, following each page. The list filters them in the browser. */
async function allClaims(lang: string, cc: string, actor: string): Promise<ClaimSummary[]> {
  const items: ClaimSummary[] = []
  let cursor: string | undefined
  do {
    const page = await orNotFound(getClaims(lang, cc, { actor, limit: 100, cursor }))
    items.push(...page.items)
    cursor = page.nextCursor ?? undefined
  } while (cursor)
  return items
}

/**
 * An actor's page (sections 10.2 and 11.2). Its address never changes: a
 * past office holder keeps it and shows the archived record. A renamed slug
 * leads here permanently.
 */
export default async function ActorPage({ params }: Props) {
  const { lang, cc, actor: slug } = await params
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
  const { site } = shell
  const t = site.strings
  const forced = site.sections
  const countryName = shell.countries.find((c) => c.code === cc)?.name ?? cc.toUpperCase()
  const claims = actor.record.total > 0 ? await allClaims(lang, cc, actor.slug) : []
  const data = (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: escaped by jsonLd
      dangerouslySetInnerHTML={{ __html: jsonLd(actorData(site, cc, actor)) }}
    />
  )

  if (actor.stage === 'past') {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        {data}
        <ArchivedBanner site={site} code={cc} actor={actor} />
        <Section id="who-this-is">
          <ArchivedIntro site={site} code={cc} actor={actor} countryName={countryName} />
        </Section>
        {shows(
          'actor.closing-summary',
          forced,
          closingRule(true, lastTerm(actor)?.closingSummary),
        ) && (
          <Section id="closing-summary">
            <ClosingSummary site={site} actor={actor} />
          </Section>
        )}
        {claims.length > 0 && (
          <Section id="final-list">
            <FinalList site={site} claims={claims} total={actor.record.total} />
          </Section>
        )}
      </PageShell>
    )
  }

  return (
    <PageShell {...shell} logo={LOGO} active={cc}>
      {data}
      <OfficialHero site={site} code={cc} actor={actor} countryName={countryName} />
      <Container className="pt-6">
        <Disclosure summary={t.whatIsPromise}>{t.whatIsPromiseBody}</Disclosure>
      </Container>
      {actor.keyClaim && (
        <Section id="key-promise" className="pt-7 pb-5">
          <KeyPromise
            site={site}
            claim={actor.keyClaim.claim}
            note={actor.keyClaim.note}
            total={actor.record.total}
          />
        </Section>
      )}
      {actor.record.total > 0 && (
        <Section id="record">
          <RecordSoFar
            site={site}
            record={actor.record}
            changedLastYear={actor.changedLastYear}
            lastReviewed={latestReview(claims)}
          />
        </Section>
      )}
      {claims.length > 0 && (
        <Section id="promise-list">
          <div className="mb-[18px] flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
            <SectionLabel id="promise-list" className="mb-0">
              {t.promiseList}
            </SectionLabel>
            <span className="rounded-full bg-surface px-[9px] py-[5px] text-[11px] leading-none font-semibold tracking-[.04em]">
              {actor.record.total}
            </span>
          </div>
          <PromiseTable
            rows={claims.map((claim) => toRowData(site, claim, { countryName }))}
            labels={promiseTableLabels(site)}
            column="topic"
          />
        </Section>
      )}
      {shows('actor.latest-changes', forced, listRule(actor.latestChanges.length)) && (
        <Section id="latest">
          <RecentChanges site={site} changes={actor.latestChanges} />
        </Section>
      )}
      {shows('actor.latest-analysis', forced, analysisRule(actor.analysis.length)) && (
        <Section id="analysis">
          <LatestAnalysis site={site} articles={actor.analysis} />
        </Section>
      )}
    </PageShell>
  )
}
