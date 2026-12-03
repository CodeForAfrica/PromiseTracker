import { isNotAvailable } from '@promisetracker/sdk'
import {
  AnalysisFeature,
  analysisRule,
  ClaimFacts,
  ClaimHero,
  EvidenceTable,
  LatestAnalysis,
  localePath,
  NotAvailableNotice,
  PageShell,
  RatingPath,
  shows,
  UpdateBand,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { findSite, followRedirect, getClaim, getPage, LOGO, loadShell, orNull } from '@/data'
import { alternates, jsonLd } from '@/seo'
import { claimReview } from '@/structured'

type Props = { params: Promise<{ lang: string; cc: string; claim: string }> }

export function generateStaticParams(): never[] {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc, claim } = await params
  const site = await findSite(lang)
  if (!site) return {}
  const found = await orNull(getClaim(lang, cc, claim))
  return found && !isNotAvailable(found)
    ? {
        title: found.title,
        description: found.summary ?? found.statement ?? null,
        alternates: alternates(site, `/${cc}/p/${found.slug}`),
      }
    : {}
}

/**
 * A claim's page (section 10.2): the claim with who, where, when and by when,
 * its rating, how the rating changed, the evidence, the analysis, and a way to
 * send an update. A renamed slug leads here permanently. The page is rendered
 * on the server and ships no JavaScript of its own, to stay well under the
 * 150 KB budget (section 17).
 */
export default async function ClaimPage({ params }: Props) {
  const { lang, cc, claim: slug } = await params
  const shell = await loadShell(lang)
  const claim = await orNull(getClaim(lang, cc, slug))
  if (!claim) {
    await followRedirect(lang, `/${cc}/p/${slug}`)
    notFound()
  }
  if (isNotAvailable(claim)) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <NotAvailableNotice site={shell.site} notAvailable={claim} path={`/${cc}/p/${slug}`} />
      </PageShell>
    )
  }
  const site = shell.site
  const review = claimReview(site, claim)
  const page = await orNull(getPage(lang, 'methodology'))
  const methodology = page && !isNotAvailable(page) ? localePath(lang, `/${page.path}`) : null
  const analysis = shows(
    'claim.latest-analysis',
    site.sections,
    analysisRule(claim.analysis.length),
  )
  return (
    <PageShell {...shell} logo={LOGO} active={cc}>
      {review && (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: escaped by jsonLd
          dangerouslySetInnerHTML={{ __html: jsonLd(review) }}
        />
      )}
      <ClaimHero
        site={site}
        claim={claim}
        countryName={shell.countries.find((c) => c.code === cc)?.name}
      />
      <ClaimFacts site={site} claim={claim} methodology={methodology} />
      <RatingPath site={site} claim={claim} />
      <EvidenceTable site={site} claim={claim} />
      {analysis && <AnalysisFeature site={site} articles={claim.analysis} />}
      {/* The redesign gives the newest article the width; any others follow as a list. */}
      {analysis && claim.analysis.length > 1 && (
        <LatestAnalysis site={site} articles={claim.analysis.slice(1)} />
      )}
      <UpdateBand site={site} claim={claim} />
    </PageShell>
  )
}
