import type {
  ActorSummary,
  Area,
  ClaimSummary,
  SeatHolders,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'

import { seatLabel } from './actors'
import { Container } from './Container'
import { scalesOf } from './claims'
import { fill } from './fill'
import { pct } from './format'
import { Photo } from './Photo'
import { PortraitCard } from './PortraitCard'
import { PromiseTable } from './PromiseTable'
import { areaPath, localePath } from './paths'
import { TierBar } from './ratings'
import { keptCount, promiseTableLabels, toRowData, words } from './rows'
import { SectionLabel } from './Text'

type Place = { site: SiteInfo; country: { code: string; name: string }; area: Area }

const SEPARATOR = '  ›  '

/** The country, then each area above this one. The whole-country area is the country. */
function Breadcrumb({ site, country, area }: Place) {
  const above = area.ancestors.filter((a) => a.type !== 'country')
  return (
    <nav
      aria-label={site.strings.breadcrumb}
      className="mb-3 text-[11px] leading-[1.6] font-medium tracking-[.12em] uppercase"
    >
      <Link
        href={localePath(site.locale, `/${country.code}`)}
        className="text-white hover:text-white hover:opacity-80"
      >
        {country.name}
      </Link>
      {above.map((a) => (
        <span key={a.slug}>
          {SEPARATOR}
          <Link
            href={areaPath(site.locale, country.code, a.slug)}
            className="text-white hover:text-white hover:opacity-80"
          >
            {a.name}
          </Link>
        </span>
      ))}
      {SEPARATOR}
      <span aria-current="page">{area.name}</span>
    </nav>
  )
}

/**
 * The area's hero, from the redesign's county page. The combined figures
 * show when two or more people answer for it, with a note that they add up
 * several people's claims (section 10.2). Below the threshold the figure is
 * a count and there is no bar (section 10.4).
 */
export function AreaHero(props: Place) {
  const { site, area } = props
  const t = site.strings
  const n = area.figures.total
  const k = keptCount(site, area.figures)
  const part = scalesOf(site, area.figures)[0]
  const combined = area.officials >= 2 && n > 0
  const lede =
    area.description ?? (area.officials === 1 ? fill(t.areaOnePerson, { area: area.name }) : null)
  return (
    <section className="relative isolate flex min-h-[460px] items-end overflow-hidden bg-ink text-white">
      {area.image && (
        <Photo
          image={{ ...area.image, alt: '' }}
          priority
          sizes="100vw"
          className="absolute! inset-0 -z-20"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-end gap-x-16 gap-y-7 pt-16 pb-10">
        <div className="min-w-0">
          <Breadcrumb {...props} />
          <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance text-white sm:text-[64px]">
            {area.name}
          </h1>
          {lede && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] whitespace-pre-line text-line-2">
              {lede}
            </p>
          )}
        </div>
        {combined && (
          <div className="min-w-0">
            <div className="mb-3 text-[10.5px] leading-[1.4] font-medium tracking-[.12em] uppercase">
              {t.areaSnapshot}
            </div>
            <div className="mb-3.5 flex items-baseline gap-3">
              <span className="text-[48px] leading-none font-semibold tracking-[-.025em] sm:text-[56px]">
                {area.figures.form === 'percentages' ? `${pct(k, n)}%` : k}
              </span>
              <span className="max-w-[20ch] text-[14px] leading-normal text-line-2">
                {fill(area.officials > 1 ? t.cardAreaKept : t.cardAreaKeptOne, {
                  promises: n === 1 ? t.cardPromise : fill(t.cardPromises, { n: String(n) }),
                  k: words(area.officials, site.locale),
                })}
              </span>
            </div>
            {part && area.figures.form === 'percentages' && (
              <TierBar
                scale={part.scale}
                counts={part.figures.byRating}
                className="h-3.5 gap-[3px] rounded-[4px]"
                segmentClassName="shadow-none!"
              />
            )}
            <p className="mt-3 max-w-[60ch] text-[12.5px] leading-[1.55] text-line-2">
              {t.areaNote}
            </p>
          </div>
        )}
      </Container>
    </section>
  )
}

/** People as the redesign's portrait cards, in a grid. */
function Portraits({
  site,
  code,
  actors,
  countryName,
}: {
  site: SiteInfo
  code: string
  actors: readonly ActorSummary[]
  countryName: string
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-4">
      {actors.map((actor) => (
        <PortraitCard
          key={actor.slug}
          site={site}
          code={code}
          actor={actor}
          countryName={countryName}
        />
      ))}
    </div>
  )
}

/** Who represents the area: everyone holding one of its seats today. */
export function AreaPeople({
  site,
  code,
  countryName,
  actors,
  title,
}: {
  site: SiteInfo
  code: string
  countryName: string
  actors: readonly ActorSummary[]
  title: string
}) {
  if (actors.length === 0) return null
  return (
    <section aria-labelledby="area-people">
      <Container className="pt-7 pb-8">
        <SectionLabel id="area-people">{title}</SectionLabel>
        <Portraits site={site} code={code} actors={actors} countryName={countryName} />
      </Container>
    </section>
  )
}

/** The claims of everyone holding the area's seats, as the filterable table. */
export function AreaPromises({
  site,
  area,
  claims,
  total,
  countryName,
}: {
  site: SiteInfo
  area: Area
  claims: readonly ClaimSummary[]
  total: number
  countryName: string
}) {
  const t = site.strings
  if (claims.length === 0) return null
  return (
    <section aria-labelledby="area-promises">
      <Container className="pt-7 pb-8">
        <div className="mb-[18px] flex flex-wrap items-baseline justify-between gap-4 border-t border-line pt-4">
          <SectionLabel id="area-promises" className="mb-0">
            {fill(t.areaPromisesFor, { area: area.name })}
          </SectionLabel>
          <span className="text-[12.5px] font-medium tracking-[.03em] text-muted">
            {fill(t.areaAllN, { n: String(total) })}
          </span>
        </div>
        <PromiseTable
          rows={claims.map((claim) => toRowData(site, claim, { countryName }))}
          labels={promiseTableLabels(site)}
        />
      </Container>
    </section>
  )
}

/** A page title for the seat and area pages that have no hero. */
function PlainTitle({ children }: { children: string }) {
  return (
    <Container className="pt-7 pb-2">
      <h1 className="text-[30px] leading-[1.1] font-semibold tracking-[-.016em] sm:text-[36px]">
        {children}
      </h1>
    </Container>
  )
}

/**
 * A seat's page (section 11.2): its holders as portrait cards, or a line
 * saying no one holds it.
 */
export function SeatView({
  site,
  code,
  seat,
  holders,
  countryName,
}: {
  site: SiteInfo
  code: string
  seat: SeatHolders
  /** The seat's holders today, with their records. */
  holders: readonly ActorSummary[]
  countryName: string
}) {
  return (
    <>
      <PlainTitle>{seatLabel(seat)}</PlainTitle>
      <Container className="pt-7 pb-8">
        {holders.length === 0 ? (
          <p className="text-[15px] text-ink-2">{site.strings.noHolder}</p>
        ) : (
          <Portraits site={site} code={code} actors={holders} countryName={countryName} />
        )}
      </Container>
    </>
  )
}

/**
 * An area without a page of its own lists the people holding its seats
 * under a plain heading (section 11.2).
 */
export function AreaSeatsOnly({
  site,
  code,
  area,
  actors,
  countryName,
}: {
  site: SiteInfo
  code: string
  area: Area
  actors: readonly ActorSummary[]
  countryName: string
}) {
  return (
    <>
      <PlainTitle>{area.name}</PlainTitle>
      <section aria-labelledby="area-seats">
        <Container className="pt-7 pb-8">
          <SectionLabel id="area-seats">
            {fill(site.strings.seatsInArea, { area: area.name })}
          </SectionLabel>
          {/* Each seat is named, held or not, since the area has no page beyond its seats (section 11.2). */}
          <div className="grid gap-8">
            {area.seats.map((seat) => {
              const holders = actors.filter((actor) =>
                seat.holders.some((holder) => holder.slug === actor.slug),
              )
              return (
                <div key={seat.office.slug}>
                  <h2 className="mb-4 text-[19px] leading-[1.25] font-semibold tracking-[-.01em]">
                    {seat.office.name}
                  </h2>
                  {holders.length === 0 ? (
                    <p className="text-[15px] text-ink-2">{site.strings.noHolder}</p>
                  ) : (
                    <Portraits site={site} code={code} actors={holders} countryName={countryName} />
                  )}
                </div>
              )
            })}
          </div>
        </Container>
      </section>
    </>
  )
}
