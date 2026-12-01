import { isNotAvailable } from '@promisetracker/sdk'
import {
  analysisRule,
  Container,
  EvidenceList,
  NotAvailableNotice,
  PageShell,
  PromiseAnalysis,
  PromiseFacts,
  PromiseHero,
  RatingTimeline,
  Section,
  shows,
  UpdateTeaser,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { findSite, followRedirect, getClaim, LOGO, loadShell, orNull } from '@/data'
import { alternates, jsonLd, publicOrigin } from '@/seo'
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
 * its rating and how it was checked, how the rating changed, the evidence,
 * any analysis and the way to send an update. A renamed slug leads here
 * permanently. The page is rendered on the server and ships no JavaScript of its own, to stay well under the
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
  const { site } = shell
  const review = claimReview(site, claim)
  const countryName = shell.countries.find((c) => c.code === cc)?.name ?? cc.toUpperCase()
  return (
    <PageShell {...shell} logo={LOGO} active={cc}>
      {review && (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: escaped by jsonLd
          dangerouslySetInnerHTML={{ __html: jsonLd(review) }}
        />
      )}
      <PromiseHero site={site} claim={claim} countryName={countryName} />
      <Container className="pt-9 pb-8">
        <PromiseFacts site={site} claim={claim} />
      </Container>
      <Section id="timeline">
        <RatingTimeline site={site} claim={claim} />
      </Section>
      <Container className="pt-7 pb-8">
        <EvidenceList site={site} claim={claim} origin={publicOrigin()} />
      </Container>
      {shows('claim.latest-analysis', site.sections, analysisRule(claim.analysis.length)) && (
        <Section id="analysis">
          <PromiseAnalysis site={site} claim={claim} />
        </Section>
      )}
      <Section id="submit-update">
        <UpdateTeaser site={site} claim={claim} />
      </Section>
    </PageShell>
  )
}
