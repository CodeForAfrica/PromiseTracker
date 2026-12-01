import type {
  ArticleSummary,
  ClaimChange,
  ClaimSummary,
  Figures,
  RatingScale,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { articlePath } from './ArticleView'
import { Container } from './Container'
import { scalesOf } from './claims'
import { fill } from './fill'
import { longDate, pct, shortPartialDate } from './format'
import { Photo } from './Photo'
import { claimPath } from './paths'
import { isPale, RatingChip, RatingLegend, TierBar, tierCount } from './ratings'
import { keptCount, toRowData, words } from './rows'
import { Dots, Kicker, SectionLabel, Tag } from './Text'

/** One section of a record page, named by its label for assistive technology. */
export function Section({
  id,
  className = 'pt-7 pb-8',
  children,
}: {
  id: string
  className?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <Container className={className}>{children}</Container>
    </section>
  )
}

/**
 * The claim an editor marked as the one that matters most, with why. Left
 * out when no editor has picked one: the redesign's fallback to the first
 * claim would credit an editor with a choice nobody made.
 */
export function KeyPromise({
  site,
  claim,
  note,
  total,
}: {
  site: SiteInfo
  claim: ClaimSummary
  note: string | null
  total: number
}) {
  const t = site.strings
  const href = claimPath(site.locale, claim.country, claim.slug)
  const { dueLabel } = toRowData(site, claim)
  return (
    <>
      <SectionLabel rule id="key-promise">
        {t.keyPromise}
      </SectionLabel>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-start gap-x-12 gap-y-7">
        {claim.image && (
          <Link href={href} aria-label={claim.title}>
            <Photo
              image={{ ...claim.image, alt: '' }}
              sizes="(min-width: 1024px) 500px, 100vw"
              className="aspect-[4/3] rounded-[10px]"
            />
          </Link>
        )}
        <div className="grid content-start gap-[22px]">
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-[9px]">
              {claim.rating && <RatingChip rating={claim.rating} />}
              <Tag>
                <Dots parts={[claim.topic?.name, claim.place?.split(',')[0], dueLabel]} />
              </Tag>
            </div>
            <h3 className="mb-3.5 max-w-[30ch] text-[26px] leading-[1.12] font-semibold tracking-[-.02em] sm:text-[30px]">
              <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
                {claim.title}
              </Link>
            </h3>
            <Link
              href={href}
              className="inline-block rounded-lg bg-ink px-5 py-3.5 text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:text-white hover:opacity-70"
            >
              {t.openPromise}
            </Link>
          </div>
          <div className="rounded-lg bg-surface px-[22px] py-5">
            <Kicker>{t.whyThis}</Kicker>
            <p className="text-[13.5px] leading-[1.65] whitespace-pre-line text-ink-2">
              {note ?? fill(t.whyThin, { n: words(total, site.locale) })}
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

/** Each tier's label and count, spaced to line up under the tier bar. */
export function TierLabels({ scale, counts }: { scale: RatingScale; counts: Figures['byRating'] }) {
  return (
    <div className="flex gap-1 text-[9.5px] leading-[1.4] font-medium tracking-[.09em] text-muted uppercase">
      {scale.tiers.map((tier) => {
        const v = tierCount(scale, counts, tier.slug)
        if (v === 0) return null
        return (
          <span key={tier.slug} style={{ flex: `${v} 1 0%` }}>
            {tier.label}
            {'  '}
            {v}
          </span>
        )
      })}
    </div>
  )
}

const FOOT = 'mt-1.5 text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase'

/**
 * The record so far: a tier bar and every rating's count, or, below the
 * threshold, only the ratings that have claims and a note on why there is no
 * percentage (section 10.4).
 */
export function RecordSoFar({
  site,
  record,
  changedLastYear,
  lastReviewed,
}: {
  site: SiteInfo
  record: Figures
  changedLastYear: number
  lastReviewed: string | null
}) {
  const t = site.strings
  const n = record.total
  const k = keptCount(site, record)
  const parts = scalesOf(site, record)
  const sep = '  ·  '
  return (
    <>
      <SectionLabel rule id="record">
        {t.recordSoFar}
      </SectionLabel>
      {record.form === 'counts' ? (
        <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div>
            {parts.map(({ scale, figures }) => (
              <RatingLegend
                key={scale.id}
                scale={scale}
                counts={figures.byRating}
                hideEmpty
                leader
              />
            ))}
            <div className={FOOT}>
              n={n}
              {sep}
              {t.tooFew}
            </div>
          </div>
          <p className="max-w-[46ch] text-[13px] leading-[1.6] text-ink-2">
            {fill(t.thinRecordNote, {
              k: words(k, site.locale, true),
              n: words(n, site.locale),
              p: String(pct(k, n)),
            })}
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div>
            {parts.map(({ scale, figures }) => (
              <div key={scale.id}>
                {parts.length > 1 && (
                  <p className="mb-2 text-[13px] font-semibold text-ink">{scale.name}</p>
                )}
                <TierBar
                  scale={scale}
                  counts={figures.byRating}
                  className="mb-2.5 h-[30px] gap-1 rounded-lg"
                  groupClassName="rounded-lg"
                />
                <div className="mb-[22px]">
                  <TierLabels scale={scale} counts={figures.byRating} />
                </div>
              </div>
            ))}
            {changedLastYear > 0 && (
              <p className="max-w-[44ch] text-[13px] leading-[1.6] text-ink-2">
                {fill(t.changedNote, { n: words(changedLastYear, site.locale, true) })}
              </p>
            )}
          </div>
          <div>
            {parts.map(({ scale, figures }) => (
              <RatingLegend key={scale.id} scale={scale} counts={figures.byRating} leader />
            ))}
            <div className={FOOT}>
              n={n}
              {lastReviewed && (
                <>
                  {sep}
                  {fill(t.recordReviewed, { date: longDate(lastReviewed, site.locale) })}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/** The newest change of each claim, so a claim is listed once, as the redesign lists promises. */
const latestPerClaim = (changes: readonly ClaimChange[]): ClaimChange[] => {
  const seen = new Set<string>()
  return changes.filter(({ claim }) => {
    const key = `${claim.country}/${claim.slug}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * The latest rating changes on the actor's claims. The contract carries the
 * update's rating but not the one before it, so "Was …" is shown only for
 * the kinds that name themselves: a first rating and a correction.
 */
export function RecentChanges({
  site,
  changes,
}: {
  site: SiteInfo
  changes: readonly ClaimChange[]
}) {
  const t = site.strings
  if (changes.length === 0) return null
  return (
    <>
      <SectionLabel rule id="latest">
        {t.latestChanges}
      </SectionLabel>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,255px),1fr))] gap-[26px]">
        {latestPerClaim(changes).map(({ claim, update }) => {
          const rating = update.rating ?? claim.rating
          const border = rating && (isPale(rating.colour) ? 'var(--color-faint)' : rating.colour)
          const kind =
            update.kind === 'correction'
              ? t.correction
              : update.kind === 'first-rating'
                ? t.firstPublished
                : null
          return (
            <article key={update.id}>
              {claim.image && (
                <Photo
                  image={{ ...claim.image, alt: '' }}
                  sizes="(min-width: 1120px) 330px, 100vw"
                  className="mb-3.5 aspect-[3/2] rounded-lg"
                />
              )}
              <div
                className="border-t-2 border-line pt-3.5"
                style={border ? { borderTopColor: border } : undefined}
              >
                <div className="mb-[11px] flex items-center gap-[9px]">
                  {rating && <RatingChip rating={rating} />}
                  {kind && <Tag>{kind}</Tag>}
                </div>
                <h3 className="mb-2 text-[17px] leading-[1.3] font-semibold">
                  <Link
                    href={claimPath(site.locale, claim.country, claim.slug)}
                    className="text-ink hover:text-ink hover:opacity-70"
                  >
                    {claim.title}
                  </Link>
                </h3>
                <p className="mb-2 text-[13px] leading-[1.5] text-ink-2">{update.title}</p>
                <Tag>
                  <time dateTime={update.date.value}>
                    {fill(t.changedOn, { date: shortPartialDate(site.locale, update.date) })}
                  </time>
                </Tag>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

/** Published articles about the actor or their claims. Left out with none (section 10.3). */
export function LatestAnalysis({
  site,
  articles,
}: {
  site: SiteInfo
  articles: readonly ArticleSummary[]
}) {
  const t = site.strings
  if (articles.length === 0) return null
  return (
    <>
      <SectionLabel rule id="analysis">
        {t.latestAnalysis}
      </SectionLabel>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,460px),1fr))] gap-x-12 gap-y-8">
        {articles.map((a) => (
          <article
            key={a.slug}
            className={
              a.image ? 'grid items-start gap-6 sm:grid-cols-[200px_minmax(0,1fr)]' : undefined
            }
          >
            {a.image && (
              <Photo
                image={{ ...a.image, alt: '' }}
                sizes="200px"
                className="aspect-[3/2] rounded-lg"
              />
            )}
            <div>
              <h3 className="mb-2 text-[19px] leading-[1.3] font-semibold tracking-[-.01em]">
                <Link
                  href={articlePath(site.locale, a.country, a.slug)}
                  className="text-ink hover:text-ink hover:opacity-70"
                >
                  {a.title}
                </Link>
              </h3>
              {a.standfirst && (
                <p className="mb-3 text-[14px] leading-[1.6] text-ink-2">{a.standfirst}</p>
              )}
              <Tag>
                <Dots
                  parts={[
                    longDate(a.date, site.locale),
                    a.byline && fill(t.byline, { name: a.byline }),
                  ]}
                />
              </Tag>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

/** The latest review date among claims, for "Last reviewed" under the record. */
export const latestReview = (claims: readonly ClaimSummary[]): string | null =>
  claims
    .map((c) => c.lastReviewedAt)
    .filter((d): d is string => Boolean(d))
    .sort()
    .pop() ?? null
