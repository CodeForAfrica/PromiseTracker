import type { Claim, ClaimUpdate, Evidence, SiteInfo } from '@promisetracker/contract'
import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import { articlePath } from './ArticleView'
import { actorPath, seatLabel } from './actors'
import { Container } from './Container'
import { CopyCitation } from './CopyCitation'
import { topicPath, updatePath } from './claims'
import { cn } from './cn'
import { Disclosure } from './Disclosure'
import { fill } from './fill'
import { formatPartialDate, longDate, shortPartialDate } from './format'
import { historyPath } from './history'
import { Photo } from './Photo'
import { areaPath, claimPath, localePath } from './paths'
import { RatingChip, swatchStyle } from './ratings'
import { cardDate, claimScale, claimTiming } from './rows'
import { ArrowLink, Dots, Kicker, SectionLabel, Tag } from './Text'

const crumb = 'text-white hover:text-white hover:opacity-80'
const sep = '  ›  '

/** The area a claim applies to: its own, or its seat's. */
const areaOf = (claim: Claim) => claim.area ?? claim.seat?.area ?? null

/** A link's host without "www.", or null for a path on this site. */
function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/**
 * The top of a claim's page: its photograph as the band, or the plain dark
 * band without one, with where it sits, its rating and its tier.
 */
export function PromiseHero({
  site,
  claim,
  countryName,
}: {
  site: SiteInfo
  claim: Claim
  countryName: string
}) {
  const area = areaOf(claim)
  const tier = claim.rating
    ? claimScale(site, claim)?.tiers.find((t) => t.slug === claim.rating?.tier)
    : undefined
  return (
    <section className="relative isolate flex min-h-[520px] items-end overflow-hidden bg-ink text-white">
      {/* Without a photograph the band is plain ink, not the empty tile. */}
      {claim.image && (
        <Photo
          image={{ ...claim.image, alt: '' }}
          priority
          sizes="100vw"
          className="absolute! inset-0 -z-20"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="pt-16 pb-10">
        <nav
          aria-label={site.strings.breadcrumb}
          className="mb-3 text-[11px] leading-[1.6] font-medium tracking-[.12em] uppercase"
        >
          <Link href={localePath(site.locale, `/${claim.country}`)} className={crumb}>
            {countryName}
          </Link>
          {area && (
            <>
              {sep}
              <Link href={areaPath(site.locale, claim.country, area.slug)} className={crumb}>
                {area.name}
              </Link>
            </>
          )}
          {claim.topic && (
            <>
              {sep}
              <Link href={topicPath(site.locale, claim.topic.slug)} className={crumb}>
                {claim.topic.name}
              </Link>
            </>
          )}
        </nav>
        <div className="mb-4 flex flex-wrap items-center gap-[9px]">
          {claim.rating && <RatingChip rating={claim.rating} />}
          {tier && (
            <span className="rounded-lg bg-surface px-2.5 py-1.5 text-[9.5px] leading-none font-medium tracking-[.09em] text-ink uppercase">
              {tier.label}
            </span>
          )}
          {/* The redesign's muted grey fails AA on the dark band (section 10.5), so it is forced light. */}
          <Tag className="text-line-2!">
            <Dots parts={[claim.topic?.name, claim.place ?? area?.name]} />
          </Tag>
        </div>
        <h1 className="max-w-[24ch] text-[34px] leading-[1.06] font-semibold tracking-[-.025em] text-balance text-white sm:text-[52px]">
          {claim.title}
        </h1>
      </Container>
    </section>
  )
}

function Fact({
  label,
  value,
  note,
  href,
  external = false,
}: {
  label: string
  value: ReactNode
  note?: string | null
  href?: string | null
  external?: boolean
}) {
  const linkClass = 'text-ink hover:text-ink hover:opacity-70'
  return (
    <div>
      <Kicker>{label}</Kicker>
      <div className="text-[14.5px] leading-[1.4] font-medium">
        {href && external ? (
          <a href={href} rel="noopener noreferrer nofollow" className={linkClass}>
            {value}
          </a>
        ) : href ? (
          <Link href={href} className={linkClass}>
            {value}
          </Link>
        ) : (
          value
        )}
      </div>
      {note && <Tag className="mt-[3px]">{note}</Tag>}
    </div>
  )
}

/**
 * How many times the rating changed. The claim carries only its latest
 * updates, so older ones are counted as changes, less the first rating.
 */
function ratingChanges(claim: Claim): number {
  const shown = claim.timeline.filter((u) => u.kind === 'change').length
  const older = claim.updateCount - claim.timeline.length
  return older > 0 ? shown + older - 1 : shown
}

/**
 * Who made the claim, where and by when, the claim itself, and its rating
 * with how and when it was checked (section 10.2, D68). Verification is
 * credited to PromiseTracker, never to a person (section 13).
 */
export function PromiseFacts({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const locale = site.locale
  const { timing } = claimTiming(site, claim)
  const said = claim.saidAt ?? (claim.sourceUrl ? hostOf(claim.sourceUrl) : null)
  const saidNote = [claim.saidOn && formatPartialDate(locale, claim.saidOn), claim.sourceLocator]
    .filter(Boolean)
    .join(' · ')
  const byWhen = claim.deadline ? formatPartialDate(locale, claim.deadline) : claim.deadlineText
  const byWhenNote = claim.deadline ? (claim.deadlineText ?? timing?.text) : timing?.text
  const first = claim.timeline.find((u) => u.kind === 'first-rating')
  const facts = [
    claim.lastReviewedAt && { k: t.reviewedLabel, v: longDate(claim.lastReviewedAt, locale) },
    first && { k: t.firstPublished, v: formatPartialDate(locale, first.date) },
    { k: t.ratingChanges, v: String(ratingChanges(claim)) },
  ].filter((d): d is { k: string; v: string } => Boolean(d))
  const { date, rationale, reportUrl } = claim.verification
  return (
    <div className="grid items-start gap-[52px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-[22px] border-y border-line-soft py-5">
          <Fact
            label={t.promisedBy}
            value={[claim.actor, ...claim.coActors].map((a, i) => (
              <span key={a.slug}>
                {i > 0 && ', '}
                <Link
                  href={actorPath(locale, claim.country, a.slug)}
                  className="text-ink hover:text-ink hover:opacity-70"
                >
                  {a.name}
                </Link>
              </span>
            ))}
            note={claim.seat ? seatLabel(claim.seat) : null}
          />
          {(said || saidNote) && (
            <Fact
              label={t.whereSaid}
              value={said ?? '—'}
              note={saidNote}
              href={claim.sourceUrl}
              external
            />
          )}
          {byWhen && <Fact label={t.claimByWhen} value={byWhen} note={byWhenNote ?? null} />}
        </div>
        {claim.statement && (
          <blockquote className="mt-5 max-w-[62ch] border-s-2 border-line ps-4 text-[16px] leading-[1.65] whitespace-pre-line text-ink">
            {claim.statement}
          </blockquote>
        )}
        {claim.summary && (
          <p className="mt-5 max-w-[62ch] text-[16px] leading-[1.65] whitespace-pre-line text-ink-2">
            {claim.summary}
          </p>
        )}
        <Disclosure summary={t.whatIsPromise} className="mt-6 border-t border-line-soft">
          {t.whatIsPromiseBody}
        </Disclosure>
      </div>
      {claim.rating && (
        <aside className="rounded-lg bg-surface px-6 py-[22px] lg:sticky lg:top-[72px]">
          <Kicker>{t.ratingAndDate}</Kicker>
          <div className="mb-1.5 text-[19px] leading-[1.3] font-medium">{claim.rating.label}</div>
          {claim.rating.definition && (
            <p className="mb-[18px] text-[13.5px] leading-[1.65] text-ink-2">
              {claim.rating.definition}
            </p>
          )}
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,110px),1fr))] gap-x-5 gap-y-4 border-t border-line-2 pt-4">
            {facts.map((d) => (
              <div key={d.k} className="flex flex-col-reverse gap-[5px]">
                <dd className="text-[14px] leading-[1.35] font-medium text-ink">{d.v}</dd>
                <dt className="text-[10.5px] leading-[1.3] tracking-[.06em] text-muted uppercase">
                  {d.k}
                </dt>
              </div>
            ))}
          </dl>
          {(date || rationale || reportUrl) && (
            <section
              aria-labelledby="verification"
              className="mt-[18px] border-t border-line-2 pt-4"
            >
              <h2
                id="verification"
                className="mb-2.5 text-[10px] leading-none font-semibold tracking-[.14em] text-muted uppercase"
              >
                {t.verifiedTitle}
              </h2>
              {date && (
                <p className="text-[14px] leading-[1.35] font-medium text-ink">
                  {fill(t.verifiedOn, { date: longDate(date, locale) })}
                </p>
              )}
              {rationale && (
                <p className="mt-1.5 text-[13.5px] leading-[1.65] whitespace-pre-line text-ink-2">
                  {rationale}
                </p>
              )}
              {reportUrl && (
                <a
                  href={reportUrl}
                  rel="noopener noreferrer nofollow"
                  className="mt-1.5 inline-block text-[12.5px] leading-normal font-medium tracking-[.03em] text-link hover:opacity-70"
                >
                  {t.verifiedReport} →
                </a>
              )}
            </section>
          )}
          <div className="mt-[18px] border-t border-line-2 pt-4">
            <ArrowLink href={localePath(locale, '/methodology')}>{t.howDecided}</ArrowLink>
          </div>
        </aside>
      )}
    </div>
  )
}

type Step = {
  key: string
  label: ReactNode
  dot: string
  dotStyle?: CSSProperties
  date: string
  current?: boolean
  correction?: boolean
  note?: string | null
}

const ratingStep = (
  site: SiteInfo,
  update: Pick<ClaimUpdate, 'id' | 'rating' | 'date' | 'kind' | 'title'>,
  current: boolean,
): Step => ({
  key: update.id,
  label: update.rating ? <RatingChip rating={update.rating} /> : null,
  dot: cn(
    'shadow-none!',
    current ? 'size-4 border-[3px] border-ink' : 'size-3 border-2 border-ink',
  ),
  ...(update.rating ? { dotStyle: swatchStyle(update.rating) } : {}),
  date: cardDate(site.locale, update.date),
  current,
  correction: update.kind === 'correction',
  note: update.title,
})

/** The claim's dated steps: made, each rating oldest first, and the deadline. */
function timelineSteps(site: SiteInfo, claim: Claim): Step[] {
  const t = site.strings
  const steps: Step[] = []
  if (claim.saidOn) {
    steps.push({
      key: 'made',
      label: t.promiseMade,
      dot: 'size-3 bg-ink',
      date: cardDate(site.locale, claim.saidOn),
      note: claim.saidAt,
    })
  }
  const updates = [...claim.timeline].reverse()
  updates.forEach((u, i) => {
    steps.push(ratingStep(site, u, i === updates.length - 1))
  })
  // A rated claim with no published update yet still shows where it stands.
  const ratedOn = claim.ratedOn ?? claim.lastReviewedAt
  if (updates.length === 0 && claim.rating && ratedOn) {
    steps.push(
      ratingStep(
        site,
        {
          id: 'rating',
          rating: claim.rating,
          date: { value: ratedOn.slice(0, 10), precision: 'day' },
          kind: 'first-rating',
          title: '',
        },
        true,
      ),
    )
  }
  if (claim.deadline) {
    const { timing } = claimTiming(site, claim)
    steps.push({
      key: 'deadline',
      label: t.timelineDeadline,
      dot: 'size-3 border-2 border-ink bg-white',
      date: cardDate(site.locale, claim.deadline),
      note: [claim.deadlineText, timing?.text].filter(Boolean).join('. '),
    })
  }
  return steps
}

/**
 * How the rating changed, as a real ordered list (section 10.5): a line
 * across on wide screens, a column on phones. The line is drawn in up to the
 * current rating.
 */
export function RatingTimeline({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const steps = timelineSteps(site, claim)
  if (steps.length === 0) return null
  // The redesign sizes five steps at 19% each. More steps share the width.
  const width = steps.length > 5 ? 95 / steps.length : 19
  const at = steps.findIndex((s) => s.current)
  const now = at <= 0 ? 0 : (at * (100 - width)) / (steps.length - 1) + 0.75
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-t border-line pt-4">
        <SectionLabel id="timeline" className="mb-0">
          {t.timelineTitle}
        </SectionLabel>
        {claim.updateCount > 0 && (
          <ArrowLink href={historyPath(site.locale, claim.country, claim.slug)}>
            {t.fullHistory}
          </ArrowLink>
        )}
      </div>
      <div className="relative pt-[30px] pb-2.5">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-[69px] hidden h-0.5 bg-line-soft md:block"
        />
        <div
          aria-hidden="true"
          className="absolute start-0 top-[69px] hidden h-0.5 bg-ink md:block"
          style={{ width: `${now}%` }}
        />
        <ol className="relative grid gap-6 border-s-2 border-line-soft ps-5 md:flex md:justify-between md:gap-3 md:border-s-0 md:ps-0">
          {steps.map((s) => (
            <li
              key={s.key}
              className={steps.length > 5 ? undefined : 'md:w-[19%]'}
              style={steps.length > 5 ? { width: `${width}%` } : undefined}
              aria-current={s.current ? 'step' : undefined}
            >
              <div className="mb-2.5 flex h-[22px] items-end">
                {typeof s.label === 'string' ? (
                  <span className="text-[10.5px] leading-normal tracking-[.06em] text-ink uppercase">
                    {s.label}
                  </span>
                ) : (
                  s.label
                )}
              </div>
              <div className="mb-3 flex h-4 items-center max-md:hidden">
                <i className={cn('block rounded-full', s.dot)} style={s.dotStyle} />
              </div>
              <div className="text-[12.5px] leading-[1.4] font-medium">
                {s.current ? fill(t.toNow, { date: s.date }) : s.date}
              </div>
              {s.correction && (
                <div className="mt-[3px] text-[10px] leading-[1.3] font-semibold tracking-[.1em] text-ink uppercase">
                  {t.correction}
                </div>
              )}
              {s.note && (
                <div className="mt-[3px] text-[11.5px] leading-[1.55] text-ink-2">{s.note}</div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}

const KIND_KEY = {
  document: 'evidenceDocument',
  dataset: 'evidenceDataset',
  'social-post': 'evidenceSocialPost',
  article: 'evidenceArticle',
} as const satisfies Record<Evidence['kind'], keyof SiteInfo['strings']>

function EvidenceRow({
  site,
  evidence: e,
  thumbs,
}: {
  site: SiteInfo
  evidence: Evidence
  thumbs: boolean
}) {
  const t = site.strings
  const meta = [e.publisher, e.date && shortPartialDate(site.locale, e.date)]
    .filter(Boolean)
    .join(' · ')
  const className = cn(
    'grid items-center gap-x-[22px] gap-y-2 bg-white py-3.5 ps-3.5 pe-5 text-ink hover:bg-surface hover:text-ink',
    thumbs
      ? 'sm:grid-cols-[96px_110px_minmax(0,1fr)] lg:grid-cols-[96px_110px_minmax(0,1fr)_180px]'
      : 'sm:grid-cols-[110px_minmax(0,1fr)] lg:grid-cols-[110px_minmax(0,1fr)_180px]',
  )
  const body = (
    <>
      {thumbs && (
        <span className="relative hidden h-[72px] w-24 overflow-hidden rounded-md bg-tile shadow-[inset_0_0_0_1px_var(--color-line-2)] sm:block">
          {e.thumbnail && (
            <Image src={e.thumbnail.url} alt="" fill sizes="96px" className="object-cover" />
          )}
        </span>
      )}
      <Tag>{t[KIND_KEY[e.kind]]}</Tag>
      <span>
        <span className="mb-1 block text-[15px] leading-[1.45] font-medium">{e.title}</span>
        {meta && (
          <span className="text-[11.5px] leading-normal tracking-[.04em] text-muted uppercase">
            {meta}
          </span>
        )}
        {e.url && (
          <span className="block text-[12.5px] leading-normal font-medium tracking-[.03em] text-link">
            {fill(t.evidenceOpen, { host: hostOf(e.url) ?? site.name })}
          </span>
        )}
      </span>
      {e.finding && (
        <span className="text-[11px] leading-normal tracking-[.04em] text-muted uppercase">
          {e.finding}
        </span>
      )}
    </>
  )
  return e.url ? (
    <a href={e.url} target="_blank" rel="noopener noreferrer nofollow" className={className}>
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  )
}

/**
 * The evidence, newest first, and how to cite the claim. With no evidence the
 * list is left out (section 10.3) and the citation stays.
 */
export function EvidenceList({
  site,
  claim,
  origin,
}: {
  site: SiteInfo
  claim: Claim
  /** The site's public address, so the citation reads as a whole address. */
  origin?: string
}) {
  const t = site.strings
  const items = claim.evidence
  // A column of empty tiles says nothing, so the thumbnails show only when one exists.
  const thumbs = items.some((e) => e.thumbnail)
  const url = origin ? new URL(claim.citation.url, origin).href : claim.citation.url
  const citation =
    claim.rating && claim.lastReviewedAt
      ? fill(t.citeText, {
          title: claim.title,
          rating: claim.rating.label,
          date: longDate(claim.lastReviewedAt, site.locale),
          url,
        })
      : claim.citation.text
  return (
    <>
      {items.length > 0 && (
        <section aria-labelledby="evidence">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4 border-t border-line pt-4">
            <SectionLabel id="evidence" className="mb-0">
              {t.evidenceTitle}
            </SectionLabel>
            <span className="text-[11px] leading-normal tracking-[.05em] text-muted uppercase">
              {items.length === 1 ? t.oneCited : fill(t.allCited, { n: String(items.length) })}
            </span>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-lg bg-tile">
            {items.map((e) => (
              <li key={e.id}>
                <EvidenceRow site={site} evidence={e} thumbs={thumbs} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section
        aria-labelledby="cite"
        className={cn(
          'border-s-2 border-verified bg-surface px-[22px] py-5',
          items.length > 0 && 'mt-[26px]',
        )}
      >
        <h2
          id="cite"
          className="mb-2.5 text-[10px] leading-none font-semibold tracking-[.14em] text-verified-ink uppercase"
        >
          {t.citeTitle}
        </h2>
        <p className="mb-2.5 max-w-[86ch] text-[13px] leading-[1.75] text-ink">{citation}</p>
        <CopyCitation
          url={claim.citation.url}
          text={citation}
          label={t.copyCitation}
          done={t.citationCopied}
        />
      </section>
    </>
  )
}

/** Published articles about the claim. Left out with none (section 10.3). */
export function PromiseAnalysis({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  if (claim.analysis.length === 0) return null
  return (
    <>
      <SectionLabel rule id="analysis">
        {t.claimAnalysis}
      </SectionLabel>
      <div className="grid gap-12">
        {claim.analysis.map((a) => (
          <div
            key={a.slug}
            className={
              a.image
                ? 'grid items-center gap-12 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]'
                : undefined
            }
          >
            {a.image && (
              <Photo
                image={{ ...a.image, alt: '' }}
                sizes="(min-width: 768px) 560px, 100vw"
                className="aspect-video rounded-[10px]"
              />
            )}
            <div>
              <h3 className="mb-3 max-w-[30ch] text-[24px] leading-[1.25] font-semibold tracking-[-.02em] sm:text-[26px]">
                {a.title}
              </h3>
              {a.standfirst && (
                <p className="mb-4 max-w-[60ch] text-[15px] leading-[1.65] text-ink-2">
                  {a.standfirst}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <ArrowLink href={articlePath(site.locale, a.country, a.slug)}>
                  {t.readArticle}
                </ArrowLink>
                <Tag>
                  <Dots
                    parts={[
                      longDate(a.date, site.locale),
                      a.byline && fill(t.byline, { name: a.byline }),
                    ]}
                  />
                </Tag>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

/** The way into the update form, with its three kinds (section 7.9). */
export function UpdateTeaser({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const kinds = [
    { key: 'evidence', label: t.kindEvidence },
    { key: 'correction', label: t.kindCorrection },
    { key: 'changed', label: t.kindChanged },
  ]
  return (
    <>
      <SectionLabel rule id="submit-update">
        {t.submitUpdate}
      </SectionLabel>
      <div className="grid items-start gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h3 className="mb-2.5 text-[24px] leading-[1.25] font-semibold tracking-[-.02em]">
            {t.seen}
          </h3>
          <p className="mb-5 max-w-[52ch] text-[14.5px] leading-[1.65] text-ink-2">{t.seenBody}</p>
        </div>
        <div>
          <div className="mb-5 flex flex-wrap gap-2">
            {kinds.map((k, i) => (
              <Link
                key={k.key}
                href={updatePath(site.locale, claim.country, claim.slug, k.key)}
                className={cn(
                  'rounded-lg border px-[15px] py-[13px] text-[11.5px] leading-none font-medium',
                  i === 0
                    ? 'border-verified bg-white text-verified hover:text-verified'
                    : 'border-line text-ink-2 hover:border-ink hover:text-ink',
                )}
              >
                {k.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3.5">
            <Link
              href={updatePath(site.locale, claim.country, claim.slug)}
              className="rounded-lg bg-verified px-[22px] py-[15px] text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:text-white hover:opacity-85"
            >
              {t.submitUpdate}
            </Link>
            <span className="text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase">
              {t.noAccount}
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

/** The slim bar naming the claim above the update form and its confirmation. */
export function PromiseContextBar({
  site,
  claim,
  countryName,
}: {
  site: SiteInfo
  claim: Claim
  countryName: string
}) {
  return (
    <div className="border-b border-line-soft bg-surface">
      <Container className="flex flex-wrap items-center gap-3.5 py-4">
        {claim.rating && <RatingChip rating={claim.rating} />}
        <Link
          href={claimPath(site.locale, claim.country, claim.slug)}
          className="text-[14px] leading-[1.4] font-medium text-ink hover:text-ink hover:opacity-70"
        >
          {claim.title}
        </Link>
        <span className="flex-1" />
        <Tag>
          <Dots parts={[claim.actor.name, areaOf(claim)?.name ?? countryName]} />
        </Tag>
      </Container>
    </div>
  )
}
