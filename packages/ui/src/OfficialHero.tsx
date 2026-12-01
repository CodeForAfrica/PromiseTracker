import type { Actor, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { Container } from './Container'
import { scalesOf } from './claims'
import { Pill } from './Disclosure'
import { fill } from './fill'
import { monthYear, pct } from './format'
import { cardSeat } from './OfficialCard'
import { Photo } from './Photo'
import { areaPath } from './paths'
import { TierBar } from './ratings'
import { keptCount } from './rows'

/** "Term Aug 2022 – Aug 2027", or "– present" for a term with no end date. */
export function termPill(site: SiteInfo, term: Actor['term']): string | null {
  if (!term) return null
  return fill(site.strings.cardTerm, {
    from: monthYear(term.startsOn, site.locale),
    to: term.endsOn ? monthYear(term.endsOn, site.locale) : site.strings.present,
  })
}

/** The seat's area as a pill linking to its page, or the country for a national seat. */
export function PlacePill({
  site,
  code,
  actor,
  countryName,
  tone,
}: {
  site: SiteInfo
  code: string
  actor: Actor
  countryName: string
  tone?: 'muted'
}) {
  const area = cardSeat(actor)?.area
  const pill = (label: string) => (tone ? <Pill tone={tone}>{label}</Pill> : <Pill>{label}</Pill>)
  return area ? (
    <Link href={areaPath(site.locale, code, area.slug)} className="hover:opacity-70">
      {pill(area.name)}
    </Link>
  ) : (
    pill(countryName)
  )
}

/** The links an actor's record lists, such as their website, under the biography. */
export function ActorLinks({ actor, className }: { actor: Actor; className: string }) {
  if (actor.links.length === 0) return null
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
      {actor.links.map((link) => (
        <li key={link.url}>
          <a href={link.url} rel="noopener noreferrer" className={className}>
            {link.type === 'website' ? new URL(link.url).hostname : link.type}
          </a>
        </li>
      ))}
    </ul>
  )
}

/**
 * The top of an office holder's page: their portrait as the band, who they
 * are, and their record so far. The record is a percentage and a bar, or a
 * count below the threshold (section 10.4), and is left out with no claims.
 */
export function OfficialHero({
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
  const parts = scalesOf(site, actor.record)
  // One bar per scale would mislead beside one combined figure, so the bar needs a single scale.
  const only = parts.length === 1 ? parts[0] : undefined
  return (
    <section className="relative isolate flex min-h-[520px] items-end overflow-hidden bg-ink text-white">
      {/* Without a photograph the band is plain ink, not the empty tile. */}
      {actor.image && (
        <>
          {/* The redesign's photos are wide; real portraits are tall, so on a wide screen the
              portrait takes the end half of the band, fading into it, rather than being cropped
              to a strip across the face. */}
          <Photo
            image={{ ...actor.image, alt: '' }}
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="absolute! inset-y-0 end-0 -z-20 w-full md:w-1/2"
            imgClassName="grayscale object-[50%_20%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 end-0 -z-10 hidden w-1/2 bg-[linear-gradient(90deg,var(--color-ink)_0%,rgba(22,24,28,0)_45%)] md:block rtl:bg-[linear-gradient(270deg,var(--color-ink)_0%,rgba(22,24,28,0)_45%)]"
          />
        </>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-end gap-x-16 gap-y-7 pt-16 pb-10">
        <div className="min-w-0">
          <div className="mb-3.5 flex flex-wrap gap-2">
            {actor.stage === 'current' && <Pill tone="solid">{t.cardInOffice}</Pill>}
            {seat && <Pill>{seat.office.name}</Pill>}
            {seat && <PlacePill site={site} code={code} actor={actor} countryName={countryName} />}
            {term && <Pill>{term}</Pill>}
            {actor.party && (
              <Link
                href={actorPath(site.locale, code, actor.party.slug)}
                className="hover:opacity-70"
              >
                <Pill>{actor.party.name}</Pill>
              </Link>
            )}
          </div>
          <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance text-white sm:text-[64px]">
            {actor.honorific ? `${actor.honorific} ${actor.name}` : actor.name}
          </h1>
          {actor.biography && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] whitespace-pre-line text-line-2">
              {actor.biography}
            </p>
          )}
          <ActorLinks
            actor={actor}
            className="text-[12.5px] font-medium tracking-[.03em] text-white underline underline-offset-2 hover:text-white hover:opacity-80"
          />
          {actor.image?.credit && (
            <p className="mt-3 text-[11px] text-line-2">
              {fill(t.photoCredit, { credit: actor.image.credit })}
            </p>
          )}
        </div>
        {n > 0 &&
          (actor.record.form === 'percentages' ? (
            <div className="min-w-0">
              <div className="mb-3.5 flex items-baseline gap-3.5">
                <span className="text-[52px] leading-none font-semibold tracking-[-.03em] sm:text-[64px]">
                  {pct(k, n)}%
                </span>
                <span className="text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
                  {t.keptLine}
                  <br />
                  {fill(t.keptOf, { k: String(k), n: String(n) })}
                </span>
              </div>
              {only && (
                <TierBar
                  scale={only.scale}
                  counts={only.figures.byRating}
                  className="h-3.5 gap-[3px] rounded-[4px]"
                  segmentClassName="shadow-none!"
                />
              )}
            </div>
          ) : (
            <div className="min-w-0">
              <div className="flex items-baseline gap-3.5">
                <span className="text-[52px] leading-none font-semibold tracking-[-.03em] sm:text-[64px]">
                  {k}
                </span>
                <span className="text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
                  {fill(t.ofPromisesKept, { n: String(n) })}
                </span>
              </div>
            </div>
          ))}
      </Container>
    </section>
  )
}
