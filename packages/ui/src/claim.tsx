import type {
  ArticleSummary,
  Claim,
  ClaimHistory,
  ClaimUpdate,
  Evidence,
  PartialDate,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { actorPath } from './actors'
import { Container } from './Container'
import { CopyCitation } from './CopyCitation'
import { Verification } from './claims'
import { cn } from './cn'
import { dateOf, monthYear, shortDate, timing } from './country'
import { ArrowLink, articlePath, dateLocale, longDate, Photo } from './editorial'
import { counted, fill } from './fill'
import { historyPath } from './history'
import { WhatIsAClaim } from './official'
import { formatPartialDate } from './partialDate'
import { claimPath, localePath } from './paths'
import { RatingChip } from './ratings'
import { Dots, Kicker, SectionLabel, Tag } from './Text'

/**
 * A claim's page and its rating history in the redesign's layout (section
 * 10.2): the photograph hero, the facts beside the rating, the rating's path
 * from when the claim was made to its deadline, the evidence with a citation,
 * the analysis, and a way to send an update.
 */

const crumb = 'text-white hover:text-white hover:opacity-80'
const SEP = '  ›  '

/** Where the claim applies: its own area, or its seat's. */
const placeOf = (claim: Claim) => claim.area ?? claim.seat?.area ?? null

/** The claim's rating tier, by name, from the site's scales. */
function tierLabel(site: SiteInfo, claim: Claim): string | null {
  const scale = site.ratingScales.find((s) => s.id === claim.ratingScale)
  return scale?.tiers.find((tier) => tier.slug === claim.rating?.tier)?.label ?? null
}

/**
 * The hero: the claim's photograph, the way back to its country, place and
 * topic, its rating and tier, and its title.
 */
export function ClaimHero({
  site,
  claim,
  countryName,
}: {
  site: SiteInfo
  claim: Claim
  countryName?: string | undefined
}) {
  const t = site.strings
  const place = placeOf(claim)
  const tier = tierLabel(site, claim)
  const where = claim.topic || place ? <Dots parts={[claim.topic?.name, place?.name]} /> : null
  return (
    // On a phone the redesign drops the photograph: the hero is text on white, under a label.
    <section className="relative isolate flex items-end overflow-hidden md:min-h-[520px] md:bg-ink md:text-white">
      {claim.image && (
        // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
        <img
          src={claim.image.url}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover max-md:hidden"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)] max-md:hidden"
      />
      <Container className="pt-[18px] md:pt-16 md:pb-10">
        <p
          aria-hidden="true"
          className="mb-[22px] border-t border-line pt-4 text-[12px] leading-none font-semibold tracking-[.18em] text-ink uppercase md:hidden"
        >
          {t.theClaim}
        </p>
        <nav
          aria-label={t.breadcrumb}
          className="mb-3 text-[11px] leading-[1.6] font-medium tracking-[.12em] uppercase max-md:hidden"
        >
          <Link href={localePath(site.locale, `/${claim.country}`)} className={crumb}>
            {countryName ?? claim.country.toUpperCase()}
          </Link>
          {place && (
            <>
              {SEP}
              <Link
                href={localePath(site.locale, `/${claim.country}/${place.slug}`)}
                className={crumb}
              >
                {place.name}
              </Link>
            </>
          )}
          {claim.topic && (
            <>
              {SEP}
              <Link href={localePath(site.locale, `/topics/${claim.topic.slug}`)} className={crumb}>
                {claim.topic.name}
              </Link>
            </>
          )}
        </nav>
        <div className="mb-3.5 flex flex-wrap items-center gap-[9px] md:mb-4">
          {claim.rating && (
            <>
              <span className="sr-only">{t.claimRating}:</span>
              <RatingChip rating={claim.rating} />
            </>
          )}
          {tier && (
            <span className="rounded-lg bg-surface px-2.5 py-1.5 text-[9.5px] leading-none font-medium tracking-[.09em] text-ink uppercase">
              {tier}
            </span>
          )}
          {where && (
            <span className="max-md:hidden">
              <Tag className="text-line-2!">{where}</Tag>
            </span>
          )}
        </div>
        <h1 className="max-w-[24ch] text-[30px] leading-[1.1] font-semibold tracking-[-.025em] text-balance text-ink md:text-[52px] md:leading-[1.06] md:text-white">
          {claim.title}
        </h1>
        {where && <Tag className="mt-2.5 md:hidden">{where}</Tag>}
        {claim.image?.credit && (
          <p className="mt-3 text-[11px] text-line-2/80 max-md:hidden">
            {fill(t.photoCredit, { credit: claim.image.credit })}
          </p>
        )}
      </Container>
    </section>
  )
}

/** A fact beside its label on a phone, under it on wider screens. */
function Fact({
  label,
  value,
  note,
}: {
  label: string
  value: ReactNode
  note?: string | null | undefined
}) {
  return (
    <div className="flex justify-between gap-4 md:block">
      <dt className="text-[13.5px] leading-[1.4] text-ink-2 md:mb-2.5 md:text-[10px] md:leading-none md:font-semibold md:tracking-[.14em] md:text-muted md:uppercase">
        {label}
      </dt>
      <dd className="text-end md:text-start">
        <span className="block text-[13.5px] leading-[1.4] font-medium md:text-[14.5px]">
          {value}
        </span>
        {note && <Tag className="mt-[3px]">{note}</Tag>}
      </dd>
    </div>
  )
}

/**
 * The facts: who made it, where and when, by when, and the summary, with
 * how it was checked. Beside them, the rating with its definition and dates.
 */
export function ClaimFacts({
  site,
  claim,
  methodology,
}: {
  site: SiteInfo
  claim: Claim
  /** The methodology page, when there is one. */
  methodology: string | null
}) {
  const t = site.strings
  const seat = claim.seat
    ? [claim.seat.office.name, claim.seat.area?.name].filter(Boolean).join(', ')
    : null
  const when = timing(site, claim)
  const first = claim.firstPublishedAt
  return (
    <Container className="pt-6 pb-8 md:pt-9">
      <div className="grid items-start gap-[52px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div>
          <dl className="grid gap-[18px] border-y border-line-soft py-5 md:grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] md:gap-[22px]">
            <Fact
              label={t.madeBy}
              value={
                <>
                  <Link
                    href={actorPath(site.locale, claim.country, claim.actor.slug)}
                    className="text-ink hover:text-ink hover:opacity-70"
                  >
                    {claim.actor.name}
                  </Link>
                  {claim.coActors.map((co) => (
                    <span key={co.slug}>
                      {', '}
                      <Link
                        href={actorPath(site.locale, claim.country, co.slug)}
                        className="text-ink hover:text-ink hover:opacity-70"
                      >
                        {co.name}
                      </Link>
                    </span>
                  ))}
                </>
              }
              note={seat}
            />
            <Fact
              label={t.whereSaid}
              value={
                claim.saidAt ??
                (claim.saidOn ? formatPartialDate(dateLocale(site.locale), claim.saidOn) : '—')
              }
              note={
                claim.saidAt && claim.saidOn
                  ? formatPartialDate(dateLocale(site.locale), claim.saidOn)
                  : null
              }
            />
            {(claim.deadline || claim.deadlineText) && (
              <Fact
                label={t.claimByWhen}
                value={
                  claim.deadline
                    ? formatPartialDate(dateLocale(site.locale), claim.deadline)
                    : (claim.deadlineText ?? '')
                }
                note={claim.deadline ? (claim.deadlineText ?? when?.text) : when?.text}
              />
            )}
          </dl>
          {claim.statement && (
            <figure className="mt-5">
              <figcaption className="mb-2">
                <Kicker>{t.claimSaid}</Kicker>
              </figcaption>
              <blockquote className="border-s-4 border-line ps-4 text-[17px] leading-[1.5] whitespace-pre-line text-ink">
                {claim.statement}
              </blockquote>
            </figure>
          )}
          {claim.summary && (
            <p className="mt-5 max-w-[62ch] text-[15px] leading-[1.65] whitespace-pre-line text-ink-2 md:text-[16px]">
              {claim.summary}
            </p>
          )}
          <div className="mt-6 grid gap-4">
            <Verification site={site} claim={claim} />
            {claim.sourceUrl && (
              <p className="text-[14px]">
                {t.claimSource}:{' '}
                <a href={claim.sourceUrl} rel="noopener noreferrer nofollow" className="underline">
                  {new URL(claim.sourceUrl).hostname}
                </a>
                {claim.sourceLocator && <span className="text-ink-2">, {claim.sourceLocator}</span>}
              </p>
            )}
          </div>
          <div className="mt-6 border-t border-line-soft">
            <WhatIsAClaim site={site} bare />
          </div>
        </div>
        {claim.rating && (
          <aside
            aria-label={t.ratingAndDate}
            className="rounded-lg bg-surface px-6 py-[22px] lg:sticky lg:top-[72px]"
          >
            <Kicker>{t.ratingAndDate}</Kicker>
            <p className="mb-1.5 text-[19px] leading-[1.3] font-medium">{claim.rating.label}</p>
            {claim.rating.definition && (
              <p className="mb-[18px] text-[13.5px] leading-[1.65] text-ink-2">
                {claim.rating.definition}
              </p>
            )}
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,110px),1fr))] gap-x-5 gap-y-4 border-t border-line-2 pt-4">
              {[
                claim.lastReviewedAt
                  ? { k: t.lastReviewedShort, v: longDate(site.locale, claim.lastReviewedAt) }
                  : null,
                first ? { k: t.firstPublished, v: longDate(site.locale, first) } : null,
                { k: t.ratingChanges, v: String(claim.changeCount) },
              ]
                .filter((d): d is { k: string; v: string } => d !== null)
                .map((d) => (
                  <div key={d.k} className="flex flex-col-reverse gap-[5px]">
                    <dd className="text-[14px] leading-[1.35] font-medium text-ink">{d.v}</dd>
                    <dt className="text-[10.5px] leading-[1.3] tracking-[.06em] text-muted uppercase">
                      {d.k}
                    </dt>
                  </div>
                ))}
            </dl>
            {methodology && (
              <div className="mt-[18px] border-t border-line-2 pt-4">
                <ArrowLink href={methodology}>{t.howRatingDecided}</ArrowLink>
              </div>
            )}
          </aside>
        )}
      </div>
    </Container>
  )
}

/**
 * One section of the claim page: a rule, its label with anything beside it,
 * then the content. `gap` is the space under the label, which differs by
 * section in the redesign.
 */
function Band({
  id,
  title,
  aside,
  gap = 'mb-6',
  children,
}: {
  id: string
  title: string
  aside?: ReactNode
  gap?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <Container className="pt-7 pb-8">
        <div
          className={cn(
            'flex flex-wrap items-baseline justify-between gap-4 border-t border-line pt-4',
            gap,
          )}
        >
          <SectionLabel id={id} className="mb-0">
            {title}
          </SectionLabel>
          {aside}
        </div>
        {children}
      </Container>
    </section>
  )
}

type Step =
  | { kind: 'made'; date: Date; note: string | null }
  | { kind: 'rating'; update: ClaimUpdate; current: boolean }
  | { kind: 'deadline'; date: Date; note: string | null }

/**
 * The ratings for the path, oldest first. A correction fixes the record rather
 * than moving the rating, so it is not a step of its own: it puts its rating on
 * the step it corrects, which keeps the last step the claim's current rating.
 * A correction with nothing before it in view stands as a step.
 */
export function ratingSteps(timeline: readonly ClaimUpdate[]): ClaimUpdate[] {
  const steps: ClaimUpdate[] = []
  for (const update of [...timeline].reverse()) {
    if (!update.rating) continue
    const last = steps.at(-1)
    if (update.kind === 'correction' && last)
      steps[steps.length - 1] = { ...last, rating: update.rating }
    else steps.push(update)
  }
  return steps
}

/**
 * How the rating changed, drawn left to right: when the claim was made, each
 * rating it has had, and its deadline, with a line up to today's rating. On a
 * phone it is a list down the page. It stays a real ordered list (section 10.5).
 */
export function RatingPath({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const ratings = ratingSteps(claim.timeline)
  const more = claim.updateCount > 0
  if (ratings.length === 0) return null
  const steps: Step[] = [
    ...(claim.saidOn
      ? [{ kind: 'made' as const, date: dateOf(claim.saidOn), note: claim.saidAt }]
      : []),
    ...ratings.map((update, i) => ({
      kind: 'rating' as const,
      update,
      current: i === ratings.length - 1,
    })),
    ...(claim.deadline
      ? [
          {
            kind: 'deadline' as const,
            date: dateOf(claim.deadline, true),
            // "End of term. 11 months left": the deadline's own words, then the time left.
            note:
              [claim.deadlineText, timing(site, claim)?.text].filter(Boolean).join('. ') || null,
          },
        ]
      : []),
  ]
  const current = steps.findIndex((s) => s.kind === 'rating' && s.current)
  // Each step is an equal column with its dot at the start, so the line runs to the
  // start of the current step's column.
  const progress = (current / steps.length) * 100
  return (
    <Band
      id="timeline"
      title={t.timelineTitle}
      gap="mb-0"
      aside={
        more ? (
          <span className="max-md:hidden">
            <ArrowLink href={historyPath(site.locale, claim.country, claim.slug)}>
              {t.fullHistory}
            </ArrowLink>
          </span>
        ) : undefined
      }
    >
      <div className="relative pt-6 pb-2.5 md:pt-[30px]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-[69px] hidden h-0.5 bg-line-soft md:block"
        />
        <div
          aria-hidden="true"
          className="absolute start-0 top-[69px] hidden h-0.5 bg-ink md:block"
          style={{ width: `${progress}%` }}
        />
        <ol className="relative grid gap-[18px] md:flex md:justify-between md:gap-3">
          {steps.map((step, i) => {
            const isCurrent = step.kind === 'rating' && step.current
            const date =
              step.kind === 'rating'
                ? monthYear(site.locale, dateOf(step.update.date))
                : monthYear(site.locale, step.date)
            const note = step.kind === 'rating' ? step.update.title : step.note
            const label =
              step.kind === 'rating' ? null : step.kind === 'made' ? t.claimMade : t.deadlineStep
            const dot = (
              <i
                aria-hidden="true"
                className={cn(
                  'block rounded-full',
                  step.kind === 'made' && 'size-3 bg-ink',
                  step.kind === 'deadline' && 'size-3 border-2 border-ink bg-white',
                  step.kind === 'rating' &&
                    (isCurrent ? 'size-4 border-[3px] border-ink' : 'size-3 border-2 border-ink'),
                )}
                style={
                  step.kind === 'rating' && step.update.rating
                    ? { backgroundColor: step.update.rating.colour }
                    : undefined
                }
              />
            )
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: the steps are in a fixed order
                key={i}
                className="relative ps-[30px] md:min-w-0 md:flex-1 md:ps-0"
                aria-current={isCurrent ? 'step' : undefined}
              >
                {/* On a phone the path runs down the page: a dot per step, joined by a line. */}
                {i < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute start-[5px] top-[9px] -bottom-[27px] w-0.5 bg-line-soft md:hidden"
                  />
                )}
                <span
                  className={cn(
                    'absolute flex size-4 items-center justify-center md:hidden',
                    step.kind === 'rating' ? 'top-[3px] -start-0.5' : 'top-px -start-0.5',
                  )}
                >
                  {dot}
                </span>
                <div
                  className={cn(
                    'mb-2 flex items-end md:mb-2.5 md:h-[22px]',
                    label && 'max-md:hidden',
                  )}
                >
                  {step.kind === 'rating' && step.update.rating ? (
                    <RatingChip rating={step.update.rating} />
                  ) : (
                    <span className="text-[10.5px] leading-normal tracking-[.06em] text-ink uppercase">
                      {label}
                    </span>
                  )}
                </div>
                <div className="mb-3 flex h-4 items-center max-md:hidden">{dot}</div>
                <p className="text-[12.5px] leading-[1.4] font-medium">
                  {isCurrent ? fill(t.toNow, { date }) : date}
                  {label && (
                    <span className="tracking-[.04em] uppercase md:hidden">
                      <span aria-hidden="true">{'  ·  '}</span>
                      {label}
                    </span>
                  )}
                </p>
                {note && (
                  <p className="mt-[3px] pe-3 text-[11.5px] leading-[1.55] text-ink-2">{note}</p>
                )}
              </li>
            )
          })}
        </ol>
        {/* On a phone the link to the full history follows the path. */}
        {more && (
          <p className="mt-6 md:hidden">
            <ArrowLink href={historyPath(site.locale, claim.country, claim.slug)}>
              {t.fullHistory}
            </ArrowLink>
          </p>
        )}
      </div>
    </Band>
  )
}

const KIND_LABEL = {
  document: 'evidenceDocument',
  dataset: 'evidenceDataset',
  'social-post': 'evidenceSocialPost',
  article: 'evidenceArticle',
} as const satisfies Record<Evidence['kind'], keyof SiteInfo['strings']>

/** What following the link does, by the kind of evidence: "Download the data". */
const OPEN_LABEL = {
  document: 'openDocument',
  dataset: 'openDataset',
  'social-post': 'openSocialPost',
  article: 'readArticle',
} as const satisfies Record<Evidence['kind'], keyof SiteInfo['strings']>

/** "12 Jul 2026", or a month or year when the date is only that precise. */
const shortPartial = (locale: string, date: PartialDate): string =>
  date.precision === 'day'
    ? shortDate(locale, date.value)
    : formatPartialDate(dateLocale(locale), date)

/**
 * The citation as the redesign sets it, with the rating in bold. The rating
 * is looked for after the title, so a title that names a rating is left alone.
 */
function CitationText({ claim }: { claim: Claim }) {
  const { text } = claim.citation
  const label = claim.rating?.label
  const from = text.indexOf(claim.title)
  const at = label ? text.indexOf(label, from < 0 ? 0 : from + claim.title.length) : -1
  if (!label || at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <strong className="font-semibold">{label}</strong>
      {text.slice(at + label.length)}
    </>
  )
}

/**
 * The evidence as table rows: thumbnail, kind, title with its publisher and
 * date, and what it shows. Then how to cite the claim.
 */
export function EvidenceTable({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const n = claim.evidence.length
  // The thumbnail column shows only when some evidence has a thumbnail.
  const thumbs = claim.evidence.some((e) => e.thumbnail)
  return (
    <Band
      id="evidence"
      title={t.evidenceTitle}
      gap="mb-5"
      aside={
        n > 0 ? (
          <span className="text-[11px] leading-normal tracking-[.05em] text-muted uppercase">
            {counted(n, t.sourceCitedOne, t.sourcesCited)}
          </span>
        ) : undefined
      }
    >
      {n > 0 && (
        <ul className="grid gap-px overflow-hidden rounded-lg bg-tile">
          {claim.evidence.map((e) => {
            const inner = (
              <>
                {thumbs && (
                  <span className="relative hidden h-[72px] w-24 overflow-hidden rounded-md bg-tile shadow-[inset_0_0_0_1px_var(--color-line-2)] sm:block">
                    {e.thumbnail && <Photo image={e.thumbnail} className="size-full" />}
                  </span>
                )}
                <Tag>{t[KIND_LABEL[e.kind]]}</Tag>
                <span>
                  <span className="mb-1 block text-[15px] leading-[1.45] font-medium">
                    {e.title}
                  </span>
                  <span className="text-[11.5px] leading-normal tracking-[.04em] text-muted uppercase">
                    <Dots
                      parts={[e.publisher, e.date ? shortPartial(site.locale, e.date) : null]}
                    />
                  </span>
                  {e.url && (
                    <span className="block text-[12.5px] leading-normal font-medium tracking-[.03em] text-link max-sm:hidden">
                      {t[OPEN_LABEL[e.kind]]}{' '}
                      <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
                        →
                      </span>
                    </span>
                  )}
                </span>
                {e.finding && (
                  <span className="text-[11px] leading-normal tracking-[.04em] text-muted uppercase max-sm:hidden">
                    {e.finding}
                  </span>
                )}
              </>
            )
            const row = cn(
              'grid items-center gap-x-[22px] gap-y-2 bg-white py-3.5 ps-3.5 pe-5 text-ink',
              thumbs
                ? 'sm:grid-cols-[96px_110px_minmax(0,1fr)] lg:grid-cols-[96px_110px_minmax(0,1fr)_180px]'
                : 'sm:grid-cols-[110px_minmax(0,1fr)] lg:grid-cols-[110px_minmax(0,1fr)_180px]',
            )
            return (
              <li key={e.id}>
                {e.url ? (
                  <a
                    href={e.url}
                    rel="noopener noreferrer nofollow"
                    className={cn(row, 'hover:bg-surface hover:text-ink')}
                  >
                    {inner}
                  </a>
                ) : (
                  <div className={row}>{inner}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div
        className={cn('border-s-2 border-verified bg-surface px-[22px] py-5', n > 0 && 'mt-[26px]')}
      >
        <Kicker className="text-verified-ink">{t.citeThis}</Kicker>
        <p className="mb-2.5 max-w-[86ch] text-[13px] leading-[1.75] text-ink">
          <CitationText claim={claim} />
        </p>
        <CopyCitation
          url={claim.citation.url}
          text={claim.citation.text}
          label={t.copyCitation}
          done={t.citationCopied}
        />
      </div>
    </Band>
  )
}

/** The newest article about the claim, given the width: its photograph and standfirst. */
export function AnalysisFeature({
  site,
  articles,
}: {
  site: SiteInfo
  articles: readonly ArticleSummary[]
}) {
  const [first] = articles
  if (!first) return null
  const href = articlePath(site.locale, first.country, first.slug)
  return (
    <Band id="analysis" title={site.strings.analysisTitle}>
      <div
        className={cn(
          'grid items-center gap-12',
          first.image && 'md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]',
        )}
      >
        {first.image && <Photo image={first.image} className="aspect-video rounded-[10px]" />}
        <div>
          <h3 className="mb-3 max-w-[30ch] text-[24px] leading-[1.25] font-semibold tracking-[-.02em] sm:text-[26px]">
            <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
              {first.title}
            </Link>
          </h3>
          {first.standfirst && (
            <p className="mb-4 max-w-[60ch] text-[15px] leading-[1.65] text-ink-2">
              {first.standfirst}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <ArrowLink href={href}>{site.strings.readArticle}</ArrowLink>
            <Tag>
              <Dots
                parts={[
                  longDate(site.locale, first.date),
                  first.byline ? fill(site.strings.byline, { name: first.byline }) : null,
                ]}
              />
            </Tag>
          </div>
        </div>
      </div>
    </Band>
  )
}

const field =
  'w-full rounded-lg border border-line bg-white px-[15px] py-[13px] text-[13.5px] leading-normal text-ink outline-none placeholder:text-subtle focus:border-ink'

/**
 * The way to send an update, as the redesign draws it: the three kinds, the
 * first one chosen, a place to attach something and a box for what was seen.
 * It is a plain form that opens the full update form with the kind and the
 * text carried over, so the page still ships no JavaScript of its own. Files,
 * the captcha and the rest are on the full form.
 */
export function UpdateBand({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const base = localePath(site.locale, `/${claim.country}/p/${claim.slug}/update`)
  const kinds = [
    ['evidence', t.kindEvidence],
    ['correction', t.kindCorrection],
    ['changed', t.kindChanged],
  ] as const
  return (
    <Band id="send-update" title={t.submitUpdate}>
      <form
        action={base}
        method="get"
        className="grid items-start gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      >
        <div>
          <h3 className="mb-2.5 max-w-[360px] text-[20px] leading-[1.25] font-semibold tracking-[-.02em] md:text-[24px]">
            {t.seen}
          </h3>
          <p className="mb-5 max-w-[52ch] text-[14px] leading-[1.65] text-ink-2 md:text-[14.5px]">
            {t.updateBandLede}
          </p>
          {/* On a phone each kind is a link to the full form, as the redesign draws it. */}
          <ul className="grid gap-2 md:hidden">
            {kinds.map(([kind, label], i) => (
              <li key={kind}>
                <Link
                  href={`${base}?kind=${kind}`}
                  className={cn(
                    'block rounded-lg border px-4 py-[13px] text-center text-[12.5px] leading-[1.4] font-medium',
                    i === 0
                      ? 'border-verified text-verified hover:text-verified'
                      : 'border-line text-ink-2 hover:border-ink hover:text-ink',
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-[18px] text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase md:hidden">
            {t.noAccount}
          </p>
          <fieldset className="max-md:hidden">
            <legend className="sr-only">{t.whatSending}</legend>
            <div className="flex flex-wrap gap-2">
              {kinds.map(([kind, label]) => (
                <label
                  key={kind}
                  className="cursor-pointer rounded-lg border border-line bg-white px-[15px] py-[13px] text-[11.5px] leading-none font-medium text-ink-2 hover:border-ink hover:text-ink has-[:checked]:border-verified has-[:checked]:text-verified has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-verified/40"
                >
                  <input
                    type="radio"
                    name="kind"
                    value={kind}
                    defaultChecked={kind === 'evidence'}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="max-md:hidden">
          <Link
            href={base}
            className="mb-3.5 block rounded-lg border border-dashed border-verified bg-verified-bg px-[18px] py-[22px] text-center hover:opacity-85"
          >
            <span className="block text-[14px] leading-normal font-medium text-verified-ink">
              {t.addFileOrLink}
            </span>
            <span className="mt-[3px] block text-[11px] leading-[1.6] tracking-[.02em] text-ink-2 uppercase">
              {t.upTo}
            </span>
          </Link>
          <label htmlFor="send-update-text" className="sr-only">
            {t.whatSaw}
          </label>
          <textarea
            id="send-update-text"
            name="text"
            rows={3}
            maxLength={5000}
            placeholder={t.whatSawPlaceholder}
            className={cn(field, 'mb-3.5 block resize-y')}
          />
          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-verified px-[22px] py-[15px] text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:opacity-85"
            >
              {t.send}
            </button>
            <span className="text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase">
              {t.noAccount}
            </span>
          </div>
        </div>
      </form>
    </Band>
  )
}

/**
 * A slim bar above the update form: the claim's rating and title, and who
 * made it where. It runs the full width, as the redesign draws it.
 */
export function ClaimContextBar({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const place = placeOf(claim)
  return (
    <div className="border-b border-line-soft bg-surface">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 px-5 py-4 sm:px-7">
        {claim.rating && <RatingChip rating={claim.rating} />}
        <Link
          href={claimPath(site.locale, claim.country, claim.slug)}
          className="text-[14px] leading-[1.4] font-medium text-ink hover:text-ink hover:opacity-70"
        >
          {claim.title}
        </Link>
        <span className="flex-1" />
        <Tag>
          <Dots parts={[claim.actor.name, place?.name]} />
        </Tag>
      </div>
    </div>
  )
}

/**
 * The rating history page: a breadcrumb back through the country, actor and
 * claim, then every update as a table row with the rating it moved from, the
 * rating it moved to, why, and the source added. Notes on how to read it close
 * the page.
 */
export function RatingHistoryView({
  site,
  history,
  countryName,
}: {
  site: SiteInfo
  history: ClaimHistory
  countryName?: string | undefined
}) {
  const t = site.strings
  const { claim, updates } = history
  const link = 'text-muted hover:text-ink'
  const cols = 'md:grid-cols-[120px_150px_150px_minmax(0,1.6fr)]'
  const notes = [
    [t.historyNoteCorrectionTitle, t.historyNoteCorrection],
    [t.historyNoteSourceTitle, t.historyNoteSource],
    [t.historyNoteNamesTitle, t.historyNoteNames],
  ] as const
  return (
    <>
      <Container className="pt-7 pb-8">
        <nav
          aria-label={t.breadcrumb}
          className="mb-2.5 text-[11px] leading-[1.6] tracking-[.08em] text-muted uppercase"
        >
          <Link href={localePath(site.locale, `/${claim.country}`)} className={link}>
            {countryName ?? claim.country.toUpperCase()}
          </Link>
          {SEP}
          <Link href={actorPath(site.locale, claim.country, claim.actor.slug)} className={link}>
            {claim.actor.name}
          </Link>
          {SEP}
          <Link href={claimPath(site.locale, claim.country, claim.slug)} className={link}>
            {claim.title}
          </Link>
          {SEP}
          <span aria-current="page">{t.historyTitle}</span>
        </nav>
        <h1 className="mb-2.5 max-w-[30ch] text-[30px] leading-[1.12] font-semibold tracking-[-.016em] sm:text-[36px]">
          {t.historyHeading}
        </h1>
        <p className="mb-1 max-w-[64ch] text-[15px] leading-[1.65] text-ink-2">{t.historyLede}</p>
      </Container>
      <Container className="pt-1 pb-8">
        <table className="block w-full overflow-hidden rounded-lg bg-tile">
          <caption className="sr-only">{t.historyHeading}</caption>
          <thead className="block">
            <tr
              className={cn(
                'hidden gap-5 bg-surface px-[18px] py-[11px] text-start text-[9.5px] leading-none font-semibold tracking-[.14em] text-muted uppercase md:grid',
                cols,
              )}
            >
              <th scope="col" className="text-start font-semibold">
                {t.colDate}
              </th>
              <th scope="col" className="text-start font-semibold">
                {t.colFrom}
              </th>
              <th scope="col" className="text-start font-semibold">
                {t.colTo}
              </th>
              <th scope="col" className="text-start font-semibold">
                {t.colWhy}
              </th>
            </tr>
          </thead>
          <tbody className="grid gap-px">
            {updates.map((update, i) => {
              // The rating it moved from is the one the next older update set.
              const previous = updates.slice(i + 1).find((u) => u.rating)?.rating ?? null
              const [source] = update.evidence
              const from =
                update.kind === 'correction' ? (
                  <span className="text-[11px] leading-normal tracking-[.06em] text-muted uppercase">
                    {t.correction}
                  </span>
                ) : update.kind === 'first-rating' || !previous ? (
                  <span className="text-[11px] leading-normal tracking-[.06em] text-muted uppercase">
                    {t.firstPublished}
                  </span>
                ) : (
                  <RatingChip rating={previous} />
                )
              return (
                <tr
                  key={update.id}
                  className={cn(
                    'grid grid-cols-[auto_auto_1fr] items-baseline gap-x-5 gap-y-2 bg-white px-[18px] py-[15px]',
                    cols,
                  )}
                >
                  <td className="text-[12.5px] leading-normal font-medium max-md:col-span-3">
                    <time dateTime={update.date.value}>
                      {shortPartial(site.locale, update.date)}
                    </time>
                  </td>
                  <td className="justify-self-start">{from}</td>
                  <td className="justify-self-start">
                    {update.rating && <RatingChip rating={update.rating} />}
                  </td>
                  <td className="max-md:col-span-3">
                    <span className="mb-[5px] block text-[13px] leading-[1.6] text-ink-2">
                      {update.narrative ?? update.title}
                    </span>
                    {source &&
                      (source.url ? (
                        <a
                          href={source.url}
                          rel="noopener noreferrer nofollow"
                          className="text-[12.5px] leading-normal font-medium tracking-[.03em]"
                        >
                          {source.title}{' '}
                          <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
                            →
                          </span>
                        </a>
                      ) : (
                        <span className="text-[12.5px] leading-normal font-medium tracking-[.03em] text-ink-2">
                          {source.title}
                        </span>
                      ))}
                    {update.attribution && (
                      <span className="mt-1 block text-[12px] text-muted">
                        {fill(t.reportedBy, { name: update.attribution })}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))] gap-[26px] bg-surface px-6 py-[22px]">
          {notes.map(([title, body]) => (
            <div key={title}>
              <h2 className="mb-1.5 text-[14px] leading-[1.4] font-medium">{title}</h2>
              <p className="text-[13px] leading-[1.6] text-ink-2">{body}</p>
            </div>
          ))}
        </div>
        <p className="mt-8">
          <Link
            href={claimPath(site.locale, claim.country, claim.slug)}
            className="text-[14px] font-medium tracking-[.03em]"
          >
            {t.backToClaim}
          </Link>
        </p>
      </Container>
    </>
  )
}
