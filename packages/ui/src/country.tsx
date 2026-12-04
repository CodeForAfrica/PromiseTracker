import type {
  Actor,
  Claim,
  Country,
  Figures,
  PartialDate,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { actorPath, termDates } from './actors'
import { Container } from './Container'
import { cn } from './cn'
import {
  ArrowLink,
  dateLocale,
  firstTierShare,
  longDate,
  mainScale,
  Photo,
  PORTRAIT,
} from './editorial'
import { Flag } from './Flag'
import { counted, fill } from './fill'
import { claimPath } from './paths'
import { orderedRatings, RatingChip, RatingLegend, TierBar, tierCount } from './ratings'
import { Dots, Kicker, SectionLabel, Tag } from './Text'

/**
 * The country page in the redesign's layout (section 10.2): the photograph
 * hero with the country's figures, In focus as claim rows, the snapshot, and
 * who is delivering as rows with each record. A country with too few claims
 * for shares (section 10.4) gets the redesign's thin layout: a line of counts
 * in place of the figures, and no bars.
 */

/**
 * A date with a short month, in the order `dateLocale` gives. British English
 * writes September as "Sept", so English takes its three-letter months from
 * American English, as the redesign has them ("4 Sep 2026").
 */
function shortMonth(
  locale: string,
  date: Date,
  options: Pick<Intl.DateTimeFormatOptions, 'day' | 'year'>,
): string {
  const parts = new Intl.DateTimeFormat(dateLocale(locale), {
    ...options,
    month: 'short',
    timeZone: 'UTC',
  }).formatToParts(date)
  const month =
    locale === 'en'
      ? new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(date)
      : null
  return parts.map((p) => (p.type === 'month' && month ? month : p.value)).join('')
}

export const monthYear = (locale: string, date: Date): string =>
  shortMonth(locale, date, { year: 'numeric' })

export const shortDate = (locale: string, day: string): string =>
  shortMonth(locale, new Date(`${day}T00:00:00Z`), { day: 'numeric', year: 'numeric' })

/** The first day of a partial date, or the last when `end`: "2027-08" ends on 31 August. */
export function dateOf(partial: PartialDate, end = false): Date {
  const [y = 0, m = 1, d = 1] = partial.value.split('-').map(Number)
  if (!end || partial.precision === 'day') return new Date(Date.UTC(y, m - 1, d))
  return partial.precision === 'month' ? new Date(Date.UTC(y, m, 0)) : new Date(Date.UTC(y, 11, 31))
}

/** "10 months" or "2 years", rounded down, never less than a month. */
function span(locale: string, from: Date, to: Date): string {
  const months = Math.max(
    1,
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth(),
  )
  const [n, unit] = months >= 12 ? [Math.floor(months / 12), 'year'] : [months, 'month']
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(n)
}

type Timing = { text: string; tone: 'neutral' | 'good' | 'alert' }

/**
 * Where a claim stands against its deadline: time left, met on time, overdue
 * when it is rated in the scale's last tier, or simply past the deadline.
 */
export function timing(site: SiteInfo, claim: Claim, now = new Date()): Timing | null {
  if (!claim.deadline) return null
  const t = site.strings
  const due = dateOf(claim.deadline, true)
  const scale = site.ratingScales.find((s) => s.id === claim.ratingScale)
  const rating = claim.rating
  const done = rating && scale ? rating.value === scale.bestValue : false
  if (done) {
    return claim.ratedOn && new Date(claim.ratedOn) <= due
      ? { text: t.metOnTime, tone: 'good' }
      : null
  }
  if (now < due)
    return { text: fill(t.timeLeft, { time: span(site.locale, now, due) }), tone: 'neutral' }
  const lastTier = scale?.tiers.at(-1)?.slug
  if (rating && rating.tier === lastTier) {
    return { text: fill(t.overdueBy, { time: span(site.locale, due, now) }), tone: 'alert' }
  }
  return { text: t.deadlinePassed, tone: 'neutral' }
}

/** How far through its window a claim is, from when it was made to its deadline. */
function elapsed(claim: Claim, now = new Date()): number | null {
  if (!claim.saidOn || !claim.deadline) return null
  const start = dateOf(claim.saidOn).getTime()
  const end = dateOf(claim.deadline, true).getTime()
  if (end <= start) return 100
  return Math.min(100, Math.max(0, ((now.getTime() - start) / (end - start)) * 100))
}

const TONE = { neutral: 'text-ink-2', good: 'text-link', alert: 'text-alert' } as const

/** The country's photograph, darkened so the white text stays readable. */
function HeroPhoto({ url }: { url: string }) {
  return (
    // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
    <img
      src={url}
      alt=""
      className="absolute inset-0 -z-20 size-full object-cover"
      fetchPriority="high"
    />
  )
}

/**
 * The country's hero: its photograph, name and about, with the number of
 * claims, officials and the share in the first tier. Below the threshold the
 * figures become one line of counts (section 10.4).
 */
export function CountryHero({
  site,
  country,
  figures = null,
}: {
  site: SiteInfo
  country: Country
  /** Every published claim in the country. */
  figures?: Figures | null
}) {
  const t = site.strings
  const officials = country.counts.currentHolders
  const reviewed = country.lastReviewedAt ? longDate(site.locale, country.lastReviewedAt) : null
  const share = figures && figures.total > 0 ? firstTierShare(site, figures) : null
  const full = figures?.form === 'percentages' && share !== null
  const stats = full
    ? [
        { value: String(figures.total), label: t.trackedClaims },
        { value: String(officials), label: t.officials },
        { value: share.share, label: share.tier },
      ]
    : []
  return (
    <section className="relative isolate flex min-h-[460px] items-end overflow-hidden bg-ink text-white">
      {country.image && <HeroPhoto url={country.image.url} />}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-end gap-x-16 gap-y-7 pt-16 pb-10">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <Flag
              code={country.code}
              size={40}
              className="shadow-[0_0_0_2px_rgba(255,255,255,.6)]"
            />
            <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance text-white sm:text-[64px]">
              {country.name}
            </h1>
          </div>
          {country.about && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] whitespace-pre-line text-line-2">
              {country.about}
              {full && reviewed && ` ${fill(t.countryReviewed, { date: reviewed })}`}
            </p>
          )}
          {!full && figures && figures.total > 0 && (
            <p className="mt-4 text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
              <Dots
                parts={[
                  counted(figures.total, t.claimCountOne, t.claimCount),
                  officials > 0 ? counted(officials, t.officialCountOne, t.officialCount) : null,
                  reviewed ? fill(t.countryReviewed, { date: reviewed }).replace(/\.$/, '') : null,
                ]}
              />
            </p>
          )}
        </div>
        {full && (
          <dl className="grid min-w-0 grid-cols-3 gap-3 border-t border-white/35 pt-[18px] sm:gap-5">
            {stats.map((s) => (
              <div key={s.label} className="flex min-w-0 flex-col-reverse">
                <dt className="mt-2 text-[10.5px] leading-[1.4] font-medium tracking-[.1em] text-line-2 uppercase [overflow-wrap:anywhere]">
                  {s.label}
                </dt>
                <dd className="text-[30px] leading-none font-semibold tracking-[-.025em] min-[400px]:text-[36px] sm:text-[44px]">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Container>
    </section>
  )
}

const ROW =
  'grid min-w-0 grid-cols-[96px_minmax(0,1fr)] items-stretch gap-5 sm:grid-cols-[132px_minmax(0,1fr)]'

/** A square tile beside a row: a photograph, or a box of words. */
function Tile({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex h-full min-h-24 flex-col items-center justify-center gap-1 overflow-hidden rounded-lg bg-surface sm:min-h-[132px]',
        className,
      )}
    >
      {children}
    </div>
  )
}

/**
 * A claim as a row: its photograph, rating and who made it, its title, and
 * its window from when it was made to its deadline drawn as a thin line.
 */
export function ClaimRow({ site, claim }: { site: SiteInfo; claim: Claim }) {
  const t = site.strings
  const when = timing(site, claim)
  const progress = elapsed(claim)
  const office = claim.seat ? (claim.seat.office.shortName ?? claim.seat.office.name) : null
  const sources = claim.evidence.length
  return (
    <Link
      href={claimPath(site.locale, claim.country, claim.slug)}
      className={cn(ROW, 'text-ink hover:text-ink hover:opacity-80')}
    >
      {claim.image ? (
        <Photo image={claim.image} className="h-full min-h-24 rounded-lg sm:min-h-[132px]" />
      ) : (
        <Tile />
      )}
      <span className="grid min-w-0 content-center gap-2">
        <span className="flex min-w-0 items-center justify-between gap-3">
          {claim.rating ? <RatingChip rating={claim.rating} className="flex-none" /> : <span />}
          <span className="min-w-0 truncate text-[12.5px] leading-[1.4] text-ink-2 max-sm:hidden">
            {claim.actor.name}
            {office && (
              <>
                {' '}
                <span className="text-faint">·</span> {office}
              </>
            )}
          </span>
        </span>
        <span className="text-[16px] leading-[1.3] font-semibold tracking-[-.012em] sm:text-[18px]">
          {claim.title}
        </span>
        <span className="mt-1 grid gap-1.5">
          {claim.saidOn && claim.deadline && (
            <span className="flex justify-between gap-3 text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
              <span>{monthYear(site.locale, dateOf(claim.saidOn))}</span>
              <span>
                {fill(t.dueOn, { date: monthYear(site.locale, dateOf(claim.deadline, true)) })}
              </span>
            </span>
          )}
          {progress !== null && (
            <span className="flex h-1 overflow-hidden rounded-[2px] bg-line-2">
              <i
                className="block"
                style={{
                  width: `${progress}%`,
                  backgroundColor: claim.rating?.colour ?? 'currentColor',
                }}
              />
            </span>
          )}
          <span className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[12px] leading-[1.4] text-muted">
            <span className={cn('font-medium', when ? TONE[when.tone] : '')}>
              {when?.text ?? ''}
            </span>
            <span>
              <Dots
                parts={[
                  claim.lastReviewedAt
                    ? fill(t.reviewedOn, { date: shortDate(site.locale, claim.lastReviewedAt) })
                    : null,
                  sources > 0 ? counted(sources, t.sourceCountOne, t.sourceCount) : null,
                ]}
              />
            </span>
          </span>
        </span>
      </span>
    </Link>
  )
}

/** "142 CLAIMS ··· 58% PROMISE KEPT", over the record's bar when it may carry one. */
function RecordLine({ site, record }: { site: SiteInfo; record: Figures }) {
  const t = site.strings
  const share = record.total > 0 ? firstTierShare(site, record) : null
  return (
    <>
      <span className="flex justify-between gap-3 text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
        <span>{counted(record.total, t.claimCountOne, t.claimCount)}</span>
        {share && (
          <span className="text-ink">
            {share.share} {share.tier}
          </span>
        )}
      </span>
      {share && record.form === 'percentages' && (
        <TierBar
          scale={share.scale}
          counts={share.figures.byRating}
          className="h-1.5 gap-0.5 rounded-[3px]"
        />
      )}
    </>
  )
}

/** A portrait, or the initials when there is none. */
function Portrait({ actor, className = '' }: { actor: Actor; className?: string }) {
  if (actor.image) {
    return (
      <span className={cn('block overflow-hidden bg-tile', className)}>
        <Photo image={actor.image} className={cn('size-full', PORTRAIT)} />
      </span>
    )
  }
  const initials = actor.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <Tile className={className}>
      <span aria-hidden="true" className="text-[28px] font-semibold text-ink-2">
        {initials}
      </span>
    </Tile>
  )
}

/** An office holder as a row: portrait, seat and record, linking to their page. */
export function PersonRow({ site, code, actor }: { site: SiteInfo; code: string; actor: Actor }) {
  const [seat] = actor.seats
  return (
    <Link
      href={actorPath(site.locale, code, actor.slug)}
      className={cn(ROW, 'group text-ink hover:text-ink')}
    >
      <Portrait actor={actor} className="h-full min-h-24 rounded-lg sm:min-h-[132px]" />
      <span className="grid min-w-0 content-center gap-2">
        <span className="text-[18px] leading-[1.3] font-semibold tracking-[-.012em] decoration-[1.5px] underline-offset-4 group-hover:underline">
          {actor.name}
        </span>
        {seat && (
          <Tag>
            <Dots parts={[seat.office.name, seat.area?.name]} />
          </Tag>
        )}
        <span className="mt-1 grid gap-1.5">
          {actor.record.total > 0 && <RecordLine site={site} record={actor.record} />}
          <span className="text-[12.5px] leading-normal font-medium tracking-[.03em] text-link">
            {site.strings.fullRecord}{' '}
            <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
              →
            </span>
          </span>
        </span>
      </span>
    </Link>
  )
}

/** A party as a row: how many of its claims sit in the first tier, and what it is. */
export function PartyRow({
  site,
  code,
  countryName,
  party,
}: {
  site: SiteInfo
  code: string
  countryName: string
  party: Actor
}) {
  const t = site.strings
  const part = mainScale(site, party.record)
  const tier = part?.scale.tiers[0]
  const kept = part && tier ? tierCount(part.scale, part.figures.byRating, tier.slug) : null
  return (
    <div className={ROW}>
      <Tile>
        {kept !== null && tier ? (
          <>
            <span className="text-[44px] leading-none font-semibold tracking-[-.03em]">{kept}</span>
            <span className="px-2 text-center text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
              {fill(t.ofTotal, { n: String(party.record.total) })} · {tier.label}
            </span>
          </>
        ) : null}
      </Tile>
      <div className="grid min-w-0 content-center gap-2">
        <Tag>
          <Dots parts={[t.partyLabel, countryName]} />
        </Tag>
        <Link
          href={actorPath(site.locale, code, party.slug)}
          className="text-[18px] leading-[1.3] font-semibold tracking-[-.01em] text-ink hover:text-ink hover:opacity-70"
        >
          {party.name}
        </Link>
        {party.biography && (
          <p className="line-clamp-3 text-[12.5px] leading-[1.55] text-ink-2">{party.biography}</p>
        )}
      </div>
    </div>
  )
}

/** Someone who held office before, with their term's years and how it closed. */
export function PastRow({ site, code, actor }: { site: SiteInfo; code: string; actor: Actor }) {
  const t = site.strings
  const term = actor.terms.find((tm) => tm.stage === 'past')
  const year = (day: string | null) => day?.slice(0, 4) ?? ''
  return (
    <div className={ROW}>
      <Tile className="gap-1.5">
        <span className="text-[10px] leading-[1.2] font-medium tracking-[.08em] text-muted uppercase">
          {t.pastTerm}
        </span>
        {term && (
          <span className="text-[15px] leading-[1.2] font-semibold">
            {year(term.startsOn)} – {year(term.endsOn)}
          </span>
        )}
      </Tile>
      <div className="grid min-w-0 content-center gap-2">
        {/* The dots are joined by non-breaking spaces, so on a phone the line may break anywhere. */}
        <Tag className="[overflow-wrap:anywhere]">
          <Dots parts={[t.pastAdministration, term?.office.name, term?.area?.name]} />
        </Tag>
        <Link
          href={actorPath(site.locale, code, actor.slug)}
          className="text-[18px] leading-[1.3] font-semibold tracking-[-.012em] text-ink hover:text-ink hover:opacity-70"
        >
          {actor.name}
        </Link>
        {term?.closingSummary && (
          <p className="line-clamp-3 text-[12.5px] leading-[1.6] text-ink-2">
            {term.closingSummary}
          </p>
        )}
      </div>
    </div>
  )
}

/** Rows in the redesign's two columns. */
export function RowGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-x-14 gap-y-10">
      {children}
    </div>
  )
}

/** A section of the country page, with its label and an optional link on the right. */
export function CountryBand({
  id,
  title,
  more,
  tight = false,
  className,
  children,
}: {
  id: string
  title: ReactNode
  more?: { href: string; label: string } | undefined
  /** In focus sits closer to its label than the other bands, as in the redesign. */
  tight?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <Container className={tight ? 'pt-9 pb-[60px]' : 'pt-9 pb-10'}>
        <div
          className={cn(
            'flex flex-wrap items-baseline justify-between gap-4',
            tight ? 'mb-4' : 'mb-6',
          )}
        >
          {/* The label's own margin gives way to the row's, which also holds the link. */}
          <SectionLabel id={id} className="mb-0!">
            {title}
          </SectionLabel>
          {more && <ArrowLink href={more.href}>{more.label}</ArrowLink>}
        </div>
        {children}
      </Container>
    </section>
  )
}

/**
 * The one office holder of a country with a thin record, given the whole
 * width: portrait, seat and term, a line on their record and their claims.
 */
export function OfficialFeature({
  site,
  code,
  actor,
  claims,
}: {
  site: SiteInfo
  code: string
  actor: Actor
  claims: readonly Claim[]
}) {
  const t = site.strings
  const href = actorPath(site.locale, code, actor.slug)
  const [seat] = actor.seats
  const term = actor.terms.find((tm) => tm.stage === 'current')
  const share = actor.record.total > 0 ? firstTierShare(site, actor.record) : null
  return (
    <div className="grid items-start gap-x-14 gap-y-8 md:grid-cols-[minmax(220px,300px)_minmax(0,1fr)]">
      <Link href={href} aria-label={actor.name} className="group block">
        <Portrait actor={actor} className="aspect-[4/5] rounded-[10px]" />
      </Link>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <span className="rounded-lg bg-ink px-[9px] py-1.5 text-[9.5px] leading-none font-medium tracking-[.1em] text-white uppercase">
            {t.inOffice}
          </span>
          <Tag>
            <Dots
              parts={[seat?.office.name, seat?.area?.name, term ? termDates(site, term) : null]}
            />
          </Tag>
        </div>
        <h3 className="mt-4 mb-3.5 text-[36px] leading-[1.05] font-semibold tracking-[-.02em] sm:text-[44px]">
          <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
            {actor.name}
          </Link>
        </h3>
        <p className="mb-8 max-w-[58ch] text-[15px] leading-[1.65] text-ink-2">
          {seat?.area && `${fill(t.answersForPlace, { place: seat.area.name })} `}
          {actor.record.total > 0 && (
            <Dots
              parts={[
                counted(actor.record.total, t.claimCountOne, t.claimCount),
                share ? `${share.share} ${share.tier.toLocaleLowerCase(site.locale)}` : null,
              ]}
            />
          )}
        </p>
        {claims.length > 0 && (
          <>
            <Kicker>{t.claimsSoFar}</Kicker>
            <div className="mt-3.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-5">
              {claims.map((claim) => (
                <Link
                  key={claim.slug}
                  href={claimPath(site.locale, claim.country, claim.slug)}
                  className="flex min-w-0 flex-col gap-3 text-ink hover:text-ink hover:opacity-70"
                >
                  {claim.image && <Photo image={claim.image} className="aspect-[3/2] rounded-lg" />}
                  {claim.rating && (
                    <span className="flex">
                      <RatingChip rating={claim.rating} />
                    </span>
                  )}
                  <span className="text-[15px] leading-[1.4] font-medium">{claim.title}</span>
                </Link>
              ))}
            </div>
          </>
        )}
        <div className="mt-[18px]">
          <ArrowLink href={href}>{fill(t.fullRecordFor, { name: actor.name })}</ArrowLink>
        </div>
      </div>
    </div>
  )
}

/**
 * The country snapshot: the share in the first tier, the tier bar with each
 * tier's count, and every rating's count. Below the threshold it is the count
 * in the first tier, the ratings that have claims, and why there is no bar.
 */
export function CountrySnapshot({
  site,
  figures,
  id = 'snapshot',
}: {
  site: SiteInfo
  figures: Figures
  id?: string
}) {
  const t = site.strings
  const share = figures.total > 0 ? firstTierShare(site, figures) : null
  if (!share) return null
  const { scale } = share
  const counts = share.figures.byRating
  const total = share.figures.total
  const tier = scale.tiers[0]
  const firstCount = tier ? tierCount(scale, counts, tier.slug) : 0
  const thin = figures.form === 'counts'
  const live = orderedRatings(scale).filter((r) => !r.retired)
  const empty = live.filter((r) => !counts[r.slug]).length
  return (
    <section aria-labelledby={id} className={thin ? '' : 'bg-surface'}>
      <Container className="pt-7 pb-8">
        <SectionLabel id={id}>{t.countrySnapshot}</SectionLabel>
        {thin ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] items-start gap-x-14 gap-y-8">
            <p className="flex items-baseline gap-3">
              <span className="text-[52px] leading-none font-semibold tracking-[-.02em]">
                {firstCount}
              </span>
              <span className="max-w-[18ch] text-[14px] leading-normal text-ink-2">
                {fill(t.areaShare, { tier: share.tier, n: String(total) })}
              </span>
            </p>
            <RatingLegend
              scale={scale}
              counts={counts}
              hideEmpty
              leader
              className="min-w-0 sm:min-w-[230px]"
            />
            {empty > 0 && (
              <p className="max-w-[46ch] text-[13px] leading-[1.6] text-ink-2">
                {fill(t.snapshotThinNote, {
                  empty: String(empty),
                  ratings: String(live.length),
                  n: String(total),
                })}
              </p>
            )}
          </div>
        ) : (
          <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div>
              <p className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[52px] leading-none font-semibold tracking-[-.02em] sm:text-[62px]">
                  {share.share}
                </span>
                <span className="min-w-0 text-[14px] leading-normal text-ink-2">
                  {fill(t.areaShare, { tier: share.tier, n: String(total) })}
                </span>
              </p>
              <TierBar
                scale={scale}
                counts={counts}
                className="mb-2.5 h-[30px] gap-1"
                groupClassName="gap-[3px]"
                segmentClassName="rounded-md"
              />
              <p
                aria-hidden="true"
                className="flex gap-1 text-[9.5px] leading-[1.4] font-medium tracking-[.09em] text-muted uppercase"
              >
                {scale.tiers.map((tr) => {
                  const n = tierCount(scale, counts, tr.slug)
                  return n === 0 ? null : (
                    <span key={tr.slug} style={{ flex: `${n} 1 0%` }}>
                      {tr.label}
                      {'  '}
                      {n}
                    </span>
                  )
                })}
              </p>
            </div>
            <div className="pt-1.5">
              <RatingLegend scale={scale} counts={counts} />
              <p className="mt-1.5 text-[11px] leading-[1.6] tracking-[.05em] text-muted">
                n={total}
              </p>
            </div>
          </div>
        )}
      </Container>
    </section>
  )
}
