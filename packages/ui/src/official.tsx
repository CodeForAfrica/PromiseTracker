import type {
  Actor,
  ActorRef,
  Claim,
  ClaimChange,
  ClaimSummary,
  Figures,
  SiteInfo,
  Term,
} from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { actorPath } from './actors'
import { Container } from './Container'
import { cn } from './cn'
import { dateOf, monthYear, shortDate } from './country'
import { ArrowLink, firstTierShare, longDate, mainScale, Photo } from './editorial'
import { fill } from './fill'
import { claimPath, localePath } from './paths'
import { RatingChip, RatingLegend, TierBar, tierCount } from './ratings'
import { Dots, Kicker, SectionLabel, Tag } from './Text'

/**
 * An official's page in the redesign's layout (section 10.2): a photograph
 * hero with their record for someone in office, or the archived record of a
 * past term, with its closing summary and final ratings (section 11.2).
 */

/** A small rounded label in the hero's row: "In office", "Governor". */
function Pill({
  children,
  tone = 'glass',
}: {
  children: ReactNode
  tone?: 'solid' | 'glass' | 'muted' | 'past'
}) {
  const tones = {
    solid: 'bg-ink font-medium text-white',
    glass: 'bg-white/16 text-white',
    muted: 'bg-surface text-ink',
    past: 'bg-muted font-medium text-white',
  }
  return (
    <span
      className={cn(
        'rounded-lg px-[9px] py-1.5 text-[9.5px] leading-none tracking-[.1em] uppercase',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

/** "Term Aug 2022 – Aug 2027", or to the present while the term runs. */
const termSpan = (site: SiteInfo, term: Pick<Term, 'startsOn' | 'endsOn'>): string => {
  const from = monthYear(site.locale, new Date(term.startsOn))
  const to = term.endsOn ? monthYear(site.locale, new Date(term.endsOn)) : site.strings.present
  return fill(site.strings.termSpan, { span: `${from} – ${to}` })
}

/** Two labels joined as the redesign's section labels join them, with room round the dot. */
export const labelPair = (first: string, second: string): string =>
  `${first}\u00a0\u00a0·\u00a0\u00a0${second}`

/** The seat's pills: office, area (linking to its page) and the term. */
function SeatPills({
  site,
  code,
  term,
  tone,
}: {
  site: SiteInfo
  code: string
  term: Term
  tone: 'glass' | 'muted'
}) {
  return (
    <>
      <Pill tone={tone}>{term.office.name}</Pill>
      {term.area && (
        <Link
          href={localePath(site.locale, `/${code}/${term.area.slug}`)}
          className="hover:opacity-70"
        >
          <Pill tone={tone}>{term.area.name}</Pill>
        </Link>
      )}
      <Pill tone={tone}>{termSpan(site, term)}</Pill>
    </>
  )
}

/** "PROMISE KEPT / 82 OF 142": the first tier's name and its count, for the record's headline figure. */
function ShareCaption({ site, record }: { site: SiteInfo; record: Figures }) {
  const share = firstTierShare(site, record)
  const part = mainScale(site, record)
  const tier = part?.scale.tiers[0]
  if (!share || !part || !tier) return null
  const n = tierCount(part.scale, part.figures.byRating, tier.slug)
  return (
    <>
      {share.tier}
      <br />
      {fill(site.strings.figureOf, { count: String(n), total: String(part.figures.total) })}
    </>
  )
}

/**
 * The hero of someone in office: their photograph, seat, term and party,
 * their biography, and the share of their claims in the first tier with the
 * tier bar. Below the threshold, the count in the first tier (section 10.4).
 */
export function OfficialHero({
  site,
  code,
  actor,
}: {
  site: SiteInfo
  code: string
  actor: Actor
}) {
  const t = site.strings
  const term = actor.terms.find((tm) => tm.stage === 'current')
  const share = actor.record.total > 0 ? firstTierShare(site, actor.record) : null
  const part = share ? mainScale(site, actor.record) : null
  const tier = part?.scale.tiers[0]
  const kept = part && tier ? tierCount(part.scale, part.figures.byRating, tier.slug) : 0
  return (
    <section className="relative isolate flex min-h-[520px] items-end overflow-hidden bg-ink text-white">
      {actor.image && (
        // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
        <img
          src={actor.image.url}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover object-[center_30%] grayscale"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-end gap-x-16 gap-y-7 pt-16 pb-10">
        <div className="min-w-0">
          <div className="mb-3.5 flex flex-wrap gap-2">
            {term && <Pill tone="solid">{t.inOffice}</Pill>}
            {term && <SeatPills site={site} code={code} term={term} tone="glass" />}
            {actor.party && <Pill>{actor.party.name}</Pill>}
          </div>
          <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance text-white sm:text-[64px]">
            {actor.honorific ? `${actor.honorific} ${actor.name}` : actor.name}
          </h1>
          {actor.biography && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] whitespace-pre-line text-line-2">
              {actor.biography}
            </p>
          )}
          {actor.image?.credit && (
            <p className="mt-3 text-[11px] text-line-2/80">
              {fill(t.photoCredit, { credit: actor.image.credit })}
            </p>
          )}
        </div>
        {share && part && (
          <div className="min-w-0">
            <div className="mb-3.5 flex items-baseline gap-3.5">
              <span className="text-[52px] leading-none font-semibold tracking-[-.03em] sm:text-[64px]">
                {actor.record.form === 'percentages' ? share.share : kept}
              </span>
              <span className="text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
                <ShareCaption site={site} record={actor.record} />
              </span>
            </div>
            {actor.record.form === 'percentages' && (
              <TierBar
                scale={part.scale}
                counts={part.figures.byRating}
                className="h-3.5 gap-[3px] rounded-[4px]"
              />
            )}
          </div>
        )}
      </Container>
    </section>
  )
}

/** A band of the official's page, with a ruled label. */
export function OfficialBand({
  id,
  title,
  aside,
  asideEnd = false,
  children,
}: {
  id: string
  title: string
  /** Shown beside the label, such as a count. */
  aside?: ReactNode
  /** Puts the aside at the far end of the row, as the archived list's total. */
  asideEnd?: boolean
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <Container className="pt-7 pb-8">
        <div
          className={cn(
            'mb-6 flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-line pt-4',
            asideEnd && 'justify-between',
          )}
        >
          {/* The label's own bottom margin would double the row's, and a plain mb-0 loses to it. */}
          <SectionLabel id={id} className="mb-0!">
            {title}
          </SectionLabel>
          {aside}
        </div>
        {children}
      </Container>
    </section>
  )
}

/** What a claim is on this site, collapsed. `bare` leaves out the page column, to sit inside another. */
export function WhatIsAClaim({ site, bare = false }: { site: SiteInfo; bare?: boolean }) {
  const details = (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 py-[13px] text-[13px] leading-[1.4] font-medium [&::-webkit-details-marker]:hidden">
        <span>{site.strings.whatIsClaim}</span>
        <span className="flex-1" />
        <span
          aria-hidden="true"
          className="text-[15px] leading-none text-muted transition-transform group-open:rotate-45"
        >
          +
        </span>
      </summary>
      <p className="max-w-[70ch] pb-4 text-[14px] leading-[1.65] text-ink-2">
        {site.strings.whatIsClaimBody}
      </p>
    </details>
  )
  return bare ? details : <Container className="pt-6">{details}</Container>
}

/** The claim's deadline as a list shows it: met, overdue or due, with the month. */
export function deadlineStatus(
  site: SiteInfo,
  claim: ClaimSummary,
  now = new Date(),
): { text: string; alert: boolean } | null {
  if (!claim.deadline) return null
  const t = site.strings
  const due = dateOf(claim.deadline, true)
  const date = monthYear(site.locale, due)
  const scale = site.ratingScales.find((s) => s.id === claim.ratingScale)
  if (claim.rating && scale && claim.rating.value === scale.bestValue) {
    return { text: fill(t.metOn, { date }), alert: false }
  }
  if (now > due && claim.rating && claim.rating.tier === scale?.tiers.at(-1)?.slug) {
    return { text: fill(t.overdueOn, { date }), alert: true }
  }
  return { text: fill(t.dueOn, { date }), alert: false }
}

/**
 * The key claim an editor picked: its photograph, rating, topic, place and
 * deadline, its summary, and the editor's reason in a box beside it.
 */
export function KeyClaimFeature({
  site,
  claim,
  note,
}: {
  site: SiteInfo
  claim: Claim
  note: string | null
}) {
  const t = site.strings
  const href = claimPath(site.locale, claim.country, claim.slug)
  const status = deadlineStatus(site, claim)
  const place = claim.area ?? claim.seat?.area ?? null
  return (
    <OfficialBand id="key-claim" title={labelPair(t.keyClaim, t.chosenByEditor)}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-start gap-x-12 gap-y-7">
        {claim.image && (
          <Link href={href} aria-label={claim.title}>
            <Photo image={claim.image} className="aspect-[4/3] rounded-[10px]" />
          </Link>
        )}
        <div className="grid content-start gap-[22px]">
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-[9px]">
              {claim.rating && <RatingChip rating={claim.rating} />}
              <Tag>
                <Dots parts={[claim.topic?.name, place?.name, status?.text]} />
              </Tag>
            </div>
            <h3 className="mb-3.5 max-w-[30ch] text-[26px] leading-[1.12] font-semibold tracking-[-.02em] sm:text-[30px]">
              <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
                {claim.title}
              </Link>
            </h3>
            {claim.summary && (
              <p className="mb-5 max-w-[58ch] text-[15px] leading-[1.65] text-ink-2">
                {claim.summary}
              </p>
            )}
            <Link
              href={href}
              className="inline-block rounded-lg bg-ink px-5 py-3.5 text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:text-white hover:opacity-70"
            >
              {t.openClaim}
            </Link>
          </div>
          {note && (
            <div className="rounded-lg bg-surface px-[22px] py-5">
              <Kicker>{t.whyThisOne}</Kicker>
              <p className="text-[13.5px] leading-[1.65] text-ink-2">{note}</p>
            </div>
          )}
        </div>
      </div>
    </OfficialBand>
  )
}

/** Each tier's name and count under a tier bar, sized like its segment. */
function TierLabels({ site, record }: { site: SiteInfo; record: Figures }) {
  const part = mainScale(site, record)
  if (!part) return null
  return (
    <p
      aria-hidden="true"
      className="flex gap-1 text-[9.5px] leading-[1.4] font-medium tracking-[.09em] text-muted uppercase"
    >
      {part.scale.tiers.map((tier) => {
        const n = tierCount(part.scale, part.figures.byRating, tier.slug)
        return n === 0 ? null : (
          <span key={tier.slug} style={{ flex: `${n} 1 0%` }}>
            {tier.label}
            {'  '}
            {n}
          </span>
        )
      })}
    </p>
  )
}

/** The record's tier bar with its tier labels, when the figures may carry a bar. */
function RecordBar({
  site,
  record,
  className,
}: {
  site: SiteInfo
  record: Figures
  className?: string
}) {
  const part = mainScale(site, record)
  if (!part || record.form !== 'percentages') return null
  return (
    <div className={className}>
      <TierBar
        scale={part.scale}
        counts={part.figures.byRating}
        className="mb-2.5 h-[30px] gap-1"
        groupClassName="gap-[3px]"
        segmentClassName="rounded-md"
      />
      <TierLabels site={site} record={record} />
    </div>
  )
}

/**
 * The record so far: the tier bar with its tier labels, and every rating's
 * count with the day it was last reviewed. Below the threshold, only the
 * ratings that have claims, and why there is no bar (section 10.4).
 */
export function RecordSoFar({
  site,
  record,
  lastReviewedAt = null,
}: {
  site: SiteInfo
  record: Figures
  lastReviewedAt?: string | null
}) {
  const t = site.strings
  const part = mainScale(site, record)
  if (!part) return null
  const thin = record.form === 'counts'
  const live = part.scale.ratings.filter((r) => !r.retired)
  const empty = live.filter((r) => !part.figures.byRating[r.slug]).length
  const facts = [
    thin ? t.tooFewForShare : null,
    lastReviewedAt
      ? fill(t.countryReviewed, { date: longDate(site.locale, lastReviewedAt) }).replace(/\.$/, '')
      : null,
  ].filter((fact): fact is string => Boolean(fact))
  const foot = (
    <p className="mt-1.5 text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase">
      {/* "n" is the statistician's letter and stays lower case. */}
      <span className="normal-case">n={part.figures.total}</span>
      {facts.map((fact) => (
        <span key={fact}>
          <span aria-hidden="true">{'\u00a0\u00a0·\u00a0\u00a0'}</span>
          {fact}
        </span>
      ))}
    </p>
  )
  return (
    <OfficialBand id="record" title={t.recordSoFar}>
      <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {thin ? (
          <>
            <div>
              <RatingLegend scale={part.scale} counts={part.figures.byRating} hideEmpty leader />
              {foot}
            </div>
            {empty > 0 && (
              <p className="max-w-[46ch] text-[13px] leading-[1.6] text-ink-2">
                {fill(t.snapshotThinNote, {
                  empty: String(empty),
                  ratings: String(live.length),
                  n: String(part.figures.total),
                })}
              </p>
            )}
          </>
        ) : (
          <>
            <RecordBar site={site} record={record} />
            <div>
              <RatingLegend scale={part.scale} counts={part.figures.byRating} leader />
              {foot}
            </div>
          </>
        )}
      </div>
    </OfficialBand>
  )
}

/** The claim table's columns on wider screens, by its third column and whether rows have thumbnails. */
const TABLE_COLS = {
  'topic-thumbs': 'md:grid-cols-[72px_150px_minmax(0,1fr)_120px_140px]',
  'topic-plain': 'md:grid-cols-[150px_minmax(0,1fr)_120px_150px]',
  'actor-thumbs': 'md:grid-cols-[72px_150px_minmax(0,1fr)_190px_130px]',
  'actor-plain': 'md:grid-cols-[150px_minmax(0,1fr)_190px_130px]',
  'place-thumbs': 'md:grid-cols-[72px_150px_minmax(0,1fr)_200px_140px]',
  'place-plain': 'md:grid-cols-[150px_minmax(0,1fr)_200px_140px]',
} as const

/** A claim in a table: a summary, with its place when the full claim was read. */
export type ClaimTableItem = ClaimSummary & Partial<Pick<Claim, 'area' | 'seat'>>

/**
 * Claims as table rows: thumbnail, rating, title, then the topic, who made it
 * or where it applies, and where each stands against its deadline, or a fixed
 * label such as "Final Sep 2022".
 */
export function ClaimTable({
  site,
  code,
  claims,
  status,
  thumbs: withThumbs = true,
  column = 'topic',
}: {
  site: SiteInfo
  /** The country, for links to whoever made each claim. Needed for the actor column. */
  code?: string
  claims: readonly ClaimTableItem[]
  /** The last column for every row. Defaults to each claim's deadline. */
  status?: string | undefined
  /** Thumbnails, when any claim has a photograph. An archived list has none. */
  thumbs?: boolean
  /**
   * What the column before the deadline shows: the topic, who made the claim,
   * or where it applies. A place needs the full claims; a summary has none.
   */
  column?: 'topic' | 'actor' | 'place'
}) {
  const thumbs = withThumbs && claims.some((c) => c.image)
  const cols = TABLE_COLS[`${column}-${thumbs ? 'thumbs' : 'plain'}`]
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg bg-tile">
      {claims.map((claim) => {
        const due = status ? null : deadlineStatus(site, claim)
        return (
          <li
            key={`${claim.country}-${claim.slug}`}
            className={cn(
              'grid items-center gap-x-5 gap-y-2 bg-white',
              thumbs
                ? cn('grid-cols-[72px_minmax(0,1fr)] py-3 ps-3 pe-[18px]', cols)
                : cn('grid-cols-1 px-[18px] py-[15px]', cols),
            )}
          >
            {thumbs && (
              <span className="row-span-3 block h-[54px] w-[72px] overflow-hidden rounded-md bg-tile md:row-span-1">
                {claim.image && <Photo image={claim.image} className="size-full" />}
              </span>
            )}
            <span className="justify-self-start">
              {claim.rating && <RatingChip rating={claim.rating} />}
            </span>
            <Link
              href={claimPath(site.locale, claim.country, claim.slug)}
              className="text-[14.5px] leading-[1.4] font-medium text-ink hover:text-ink hover:opacity-70"
            >
              {claim.title}
            </Link>
            {column === 'actor' ? (
              <Link
                href={actorPath(site.locale, code ?? claim.country, claim.actor.slug)}
                className="text-[12px] leading-[1.4] text-muted hover:text-muted hover:opacity-70 max-md:hidden"
              >
                {claim.actor.name}
              </Link>
            ) : (
              <span className="text-[10px] leading-[1.3] font-medium tracking-[.1em] text-muted uppercase max-md:hidden">
                {column === 'place' ? (claim.area ?? claim.seat?.area)?.name : claim.topic?.name}
              </span>
            )}
            <span
              className={cn(
                'text-[11px] leading-normal tracking-[.04em] uppercase',
                due?.alert ? 'text-alert' : 'text-muted',
              )}
            >
              {status ?? due?.text ?? site.strings.noDeadline}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** The latest rating changes as cards: photograph, a rule in the rating's colour, and when. */
export function ChangeCards({
  site,
  changes,
}: {
  site: SiteInfo
  changes: readonly ClaimChange[]
}) {
  const t = site.strings
  return (
    <OfficialBand id="latest-changes" title={t.latestChanges}>
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,255px),1fr))] gap-[26px]">
        {changes.map(({ claim, update }) => (
          <li key={update.id}>
            {claim.image && (
              <Photo image={claim.image} className="mb-3.5 aspect-[3/2] rounded-lg" />
            )}
            <div
              className="border-t-2 border-line pt-3.5"
              style={update.rating ? { borderTopColor: update.rating.colour } : undefined}
            >
              <div className="mb-[11px] flex flex-wrap items-center gap-[9px]">
                {update.rating && <RatingChip rating={update.rating} />}
                {update.kind === 'correction' && <Tag>{t.correction}</Tag>}
              </div>
              <h3 className="mb-2 text-[17px] leading-[1.3] font-semibold">
                <Link
                  href={claimPath(site.locale, claim.country, claim.slug)}
                  className="text-ink hover:text-ink hover:opacity-70"
                >
                  {claim.title}
                </Link>
              </h3>
              {/* The design shows the rating it moved from here, which the API doesn't give
                  yet, so the update's own title says what changed. */}
              <p className="mb-2 text-[13px] leading-normal text-ink-2">{update.title}</p>
              <Tag>
                {fill(t.changedOn, {
                  date:
                    update.date.precision === 'day'
                      ? shortDate(site.locale, update.date.value)
                      : monthYear(site.locale, dateOf(update.date)),
                })}
              </Tag>
            </div>
          </li>
        ))}
      </ol>
    </OfficialBand>
  )
}

/** The latest term that has ended. */
export const lastPastTerm = (actor: Actor): Term | undefined =>
  actor.terms.find((term) => term.stage === 'past')

/** The strip above an archived record: when the term ended, and who holds the seat now. */
export function ArchivedBanner({
  site,
  code,
  actor,
}: {
  site: SiteInfo
  code: string
  actor: Actor
}) {
  const t = site.strings
  const term = lastPastTerm(actor)
  const next: ActorRef | null = term?.successor ?? null
  return (
    <div className="border-b border-line-soft bg-surface">
      {/* The strip runs the width of the page, outside the content column, as the design has it. */}
      <div className="flex flex-wrap items-center gap-3.5 px-5 py-3.5 sm:px-7">
        <span className="text-[9.5px] leading-none font-semibold tracking-[.14em] text-ink-2 uppercase">
          {t.archivedRecord}
        </span>
        {term?.endsOn && (
          <span className="text-[13px] leading-normal text-ink-2">
            {fill(t.archivedLine, { date: longDate(site.locale, term.endsOn) })}
          </span>
        )}
        <span className="flex-1" />
        {next && (
          <ArrowLink href={actorPath(site.locale, code, next.slug)}>{t.whoHoldsNow}</ArrowLink>
        )}
      </div>
    </div>
  )
}

/** Who held the seat: portrait, their last term, biography, and their final share. */
export function ArchivedIntro({
  site,
  code,
  actor,
}: {
  site: SiteInfo
  code: string
  actor: Actor
}) {
  const t = site.strings
  const term = lastPastTerm(actor)
  const share = actor.record.total > 0 ? firstTierShare(site, actor.record) : null
  const part = share ? mainScale(site, actor.record) : null
  const tier = part?.scale.tiers[0]
  // Below the threshold the headline is the count, not a share (section 10.4).
  const figure =
    actor.record.form === 'percentages' || !part || !tier
      ? share?.share
      : String(tierCount(part.scale, part.figures.byRating, tier.slug))
  return (
    <section aria-labelledby="who-this-is">
      <Container className="pt-7 pb-8">
        <SectionLabel id="who-this-is" rule>
          {t.whoThisIs}
        </SectionLabel>
        <div className="flex flex-wrap items-start gap-8">
          <span className="relative size-32 flex-none overflow-hidden rounded-full border-[3px] border-line bg-tile">
            {actor.image && <Photo image={actor.image} className="size-full grayscale" />}
          </span>
          <div className="min-w-[min(100%,300px)] flex-1">
            <div className="mb-3.5 flex flex-wrap gap-2">
              <Pill tone="past">{t.pastBadge}</Pill>
              {term && <SeatPills site={site} code={code} term={term} tone="muted" />}
            </div>
            <h1 className="mb-3.5 text-[38px] leading-[1.02] font-semibold tracking-[-.02em] sm:text-[48px]">
              {actor.honorific ? `${actor.honorific} ${actor.name}` : actor.name}
            </h1>
            {actor.biography && (
              <p className="max-w-[62ch] text-[15.5px] leading-[1.65] whitespace-pre-line text-ink-2">
                {actor.biography}
              </p>
            )}
          </div>
          {share && (
            <div className="flex-none sm:min-w-[150px] sm:text-end">
              <div className="text-[46px] leading-none font-semibold tracking-[-.02em]">
                {figure}
              </div>
              <div className="mt-1.5 text-[10.5px] leading-[1.6] tracking-[.05em] text-muted uppercase">
                <ShareCaption site={site} record={actor.record} />
                {'  ·  '}
                {t.finalLabel}
              </div>
            </div>
          )}
        </div>
      </Container>
    </section>
  )
}

/**
 * How the term closed: the summary's first sentence as its headline and the
 * rest below, with the final tier bar and why the summary is there.
 */
export function ArchivedClosing({ site, actor }: { site: SiteInfo; actor: Actor }) {
  const t = site.strings
  const summary = lastPastTerm(actor)?.closingSummary
  if (!summary) return null
  const paragraphs = summary
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  const [first = '', ...rest] = paragraphs
  // The headline is the first sentence; the rest of its paragraph follows it.
  const cut = first.search(/[.!?](\s|$)/)
  const headline = cut > 0 ? first.slice(0, cut + 1) : first
  const remainder = cut > 0 ? first.slice(cut + 1).trim() : ''
  const body = [remainder, ...rest].filter(Boolean)
  return (
    <OfficialBand id="closing-summary" title={t.closingSummary}>
      <div className="grid items-start gap-12 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <h2 className="mb-4 max-w-[32ch] text-[24px] leading-[1.12] font-semibold tracking-[-.02em] sm:text-[28px]">
            {headline}
          </h2>
          {body.map((p) => (
            <p
              key={p.slice(0, 40)}
              className="mb-3.5 max-w-[60ch] text-[15px] leading-[1.65] text-ink-2 last:mb-0"
            >
              {p}
            </p>
          ))}
        </div>
        <div className="pt-1.5">
          <RecordBar site={site} record={actor.record} className="mb-5" />
          <Kicker>{t.whySummary}</Kicker>
          <p className="text-[13px] leading-[1.6] text-ink-2">{t.whySummaryBody}</p>
        </div>
      </div>
    </OfficialBand>
  )
}

/** "Final Sep 2022": the label every row of an archived record's list carries. */
export const finalStatus = (site: SiteInfo, actor: Actor): string | undefined => {
  const end = lastPastTerm(actor)?.endsOn
  return end
    ? fill(site.strings.finalOn, { date: monthYear(site.locale, new Date(end)) })
    : undefined
}

/** A count beside a section label, as a small rounded badge. */
export function CountBadge({ n }: { n: number }) {
  return (
    <span className="rounded-full bg-surface px-[9px] py-[5px] text-[11px] leading-none font-semibold tracking-[.04em]">
      {n}
    </span>
  )
}
