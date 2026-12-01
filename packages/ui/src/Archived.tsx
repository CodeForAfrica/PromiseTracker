import type { Actor, ClaimSummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { Container } from './Container'
import { scalesOf } from './claims'
import { Pill } from './Disclosure'
import { fill } from './fill'
import { longDate, monthYear, pct } from './format'
import { cardSeat } from './OfficialCard'
import { ActorLinks, PlacePill, termPill } from './OfficialHero'
import { TierLabels } from './OfficialSections'
import { initials, Photo } from './Photo'
import { claimPath } from './paths'
import { RatingChip, RatingLegend, TierBar } from './ratings'
import { keptCount } from './rows'
import { ArrowLink, Kicker, SectionLabel } from './Text'

/** The latest term that has ended: the one an archived page closes. */
export const lastTerm = (actor: Actor) => actor.terms.find((term) => term.stage === 'past')

/** The strip under the header saying the record is closed, and who holds the seat now. */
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
  const last = lastTerm(actor)
  return (
    <div className="border-b border-line-soft bg-surface">
      <Container className="flex flex-wrap items-center gap-3.5 py-3.5">
        <span className="text-[9.5px] leading-none font-semibold tracking-[.14em] text-ink-2 uppercase">
          {t.archivedRecord}
        </span>
        {last?.endsOn && (
          <span className="text-[13px] leading-normal text-ink-2">
            {fill(t.archivedLine, { date: longDate(last.endsOn, site.locale) })}
          </span>
        )}
        <span className="flex-1" />
        {last?.successor && (
          <ArrowLink href={actorPath(site.locale, code, last.successor.slug)}>
            {t.successor}
          </ArrowLink>
        )}
      </Container>
    </div>
  )
}

/** Who this was: portrait, seat, term and their final figure. */
export function ArchivedIntro({
  site,
  code,
  actor,
  countryName,
}: {
  site: SiteInfo
  code: string
  actor: Actor
  countryName: string
}) {
  const t = site.strings
  const seat = cardSeat(actor)
  const term = termPill(site, actor.term)
  const n = actor.record.total
  const k = keptCount(site, actor.record)
  const sep = '  ·  '
  return (
    <>
      <SectionLabel id="who-this-is">{t.whoThisIs}</SectionLabel>
      <div className="flex flex-wrap items-start gap-8">
        <span className="relative size-32 flex-none overflow-hidden rounded-full border-[3px] border-line">
          <Photo
            image={actor.image && { ...actor.image, alt: actor.name }}
            sizes="128px"
            className="size-full"
            imgClassName="grayscale"
            fallback={<span className="text-[36px]">{initials(actor.name)}</span>}
          />
        </span>
        <div className="min-w-[min(100%,300px)] flex-1">
          <div className="mb-3.5 flex flex-wrap gap-2">
            <Pill tone="past">{t.archivedPast}</Pill>
            {seat && <Pill tone="muted">{seat.office.name}</Pill>}
            {seat && (
              <PlacePill
                site={site}
                code={code}
                actor={actor}
                countryName={countryName}
                tone="muted"
              />
            )}
            {term && <Pill tone="muted">{term}</Pill>}
          </div>
          <h1 className="mb-3.5 text-[38px] leading-[1.02] font-semibold tracking-[-.02em] sm:text-[48px]">
            {actor.honorific ? `${actor.honorific} ${actor.name}` : actor.name}
          </h1>
          {actor.biography && (
            <p className="max-w-[62ch] text-[15.5px] leading-[1.65] whitespace-pre-line text-ink-2">
              {actor.biography}
            </p>
          )}
          <ActorLinks actor={actor} className="text-[12.5px] font-medium tracking-[.03em]" />
          {actor.image?.credit && (
            <p className="mt-3 text-[11px] text-muted">
              {fill(t.photoCredit, { credit: actor.image.credit })}
            </p>
          )}
        </div>
        {n > 0 && (
          <div className="flex-none sm:min-w-[150px] sm:text-end">
            <div className="text-[46px] leading-none font-semibold tracking-[-.02em]">
              {actor.record.form === 'percentages' ? `${pct(k, n)}%` : k}
            </div>
            <div className="mt-1.5 text-[10.5px] leading-[1.6] tracking-[.05em] text-muted uppercase">
              {actor.record.form === 'percentages' ? (
                <>
                  {t.keptLine}
                  <br />
                  {fill(t.keptOf, { k: String(k), n: String(n) })}
                </>
              ) : (
                fill(t.ofPromisesKept, { n: String(n) })
              )}
              {sep}
              {t.archivedFinal}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/**
 * How the term closed, beside the final figures. Left out when the editors
 * wrote no summary (section 10.3).
 */
export function ClosingSummary({ site, actor }: { site: SiteInfo; actor: Actor }) {
  const t = site.strings
  const summary = lastTerm(actor)?.closingSummary
  if (!summary) return null
  const parts = scalesOf(site, actor.record)
  return (
    <>
      <SectionLabel rule id="closing-summary">
        {t.closingSummary}
      </SectionLabel>
      <div className="grid items-start gap-12 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          {summary
            .split(/\n\s*\n/)
            .filter(Boolean)
            .map((paragraph) => (
              <p
                key={paragraph}
                className="mb-3.5 max-w-[60ch] text-[15px] leading-[1.65] text-ink-2 last:mb-0"
              >
                {paragraph}
              </p>
            ))}
        </div>
        <div className="pt-1.5">
          {parts.map(({ scale, figures }) =>
            actor.record.form === 'percentages' ? (
              <div key={scale.id}>
                <TierBar
                  scale={scale}
                  counts={figures.byRating}
                  className="mb-2.5 h-7 gap-1 rounded-lg"
                  groupClassName="rounded-lg"
                />
                <div className="mb-5">
                  <TierLabels scale={scale} counts={figures.byRating} />
                </div>
              </div>
            ) : (
              <RatingLegend
                key={scale.id}
                scale={scale}
                counts={figures.byRating}
                hideEmpty
                leader
                className="mb-5"
              />
            ),
          )}
          <Kicker>{t.whySummary}</Kicker>
          <p className="text-[13px] leading-[1.6] text-ink-2">{t.whySummaryBody}</p>
        </div>
      </div>
    </>
  )
}

/** Every claim of the closed record with its final rating. Left out with none. */
export function FinalList({
  site,
  claims,
  total,
}: {
  site: SiteInfo
  claims: readonly ClaimSummary[]
  total: number
}) {
  const t = site.strings
  if (claims.length === 0) return null
  return (
    <>
      <div className="mb-[18px] flex flex-wrap items-baseline justify-between gap-4 border-t border-line pt-4">
        <SectionLabel id="final-list" className="mb-0">
          {t.finalList}
        </SectionLabel>
        <span className="text-[20px] leading-[1.2] font-medium">{total}</span>
      </div>
      <ul className="grid gap-px overflow-hidden rounded-lg bg-tile">
        {claims.map((claim) => (
          <li
            key={claim.slug}
            className="grid items-center gap-x-5 gap-y-2 bg-white px-[18px] py-[15px] md:grid-cols-[150px_minmax(0,1fr)_120px_150px]"
          >
            {claim.rating ? (
              <RatingChip rating={claim.rating} className="justify-self-start" />
            ) : (
              <span />
            )}
            <Link
              href={claimPath(site.locale, claim.country, claim.slug)}
              className="text-[14.5px] leading-[1.4] font-medium text-ink hover:text-ink hover:opacity-70"
            >
              {claim.title}
            </Link>
            <span className="text-[10px] leading-[1.3] font-medium tracking-[.1em] text-muted uppercase">
              {claim.topic?.name}
            </span>
            <span className="text-[11px] leading-normal tracking-[.04em] text-muted uppercase">
              {claim.lastReviewedAt &&
                fill(t.finalDate, { date: monthYear(claim.lastReviewedAt, site.locale) })}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
