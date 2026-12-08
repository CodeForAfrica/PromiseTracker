import type {
  Actor,
  Area,
  Figures,
  Representative,
  SeatRef,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath, HolderCard } from './actors'
import { Container } from './Container'
import { firstTierShare, mainScale, Photo } from './editorial'
import { counted, fill } from './fill'
import { localePath } from './paths'
import { TierBar, tierCount } from './ratings'
import { Dots, SectionLabel, Tag } from './Text'

type Props = { site: SiteInfo; country: { code: string; name: string }; area: Area }

/** The country, then each area above this one. The whole-country area is the country. */
function Breadcrumb({ site, country, area }: Props) {
  const above = area.ancestors.filter((a) => a.type !== 'country')
  const separator = <span aria-hidden="true">{'  ›  '}</span>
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
          {separator}
          <Link
            href={localePath(site.locale, `/${country.code}/${a.slug}`)}
            className="text-white hover:text-white hover:opacity-80"
          >
            {a.name}
          </Link>
        </span>
      ))}
      {separator}
      <span aria-current="page">{area.name}</span>
    </nav>
  )
}

/** Where a seat answers from: the place itself, a place inside it, or one it sits in. */
export type Reach = 'here' | 'inside' | 'above'

/** A person who answers for the place, with their seat and where it answers from. */
export type Answering = { seat: Representative; actor: Actor; reach: Reach }

const REACH_ORDER: Readonly<Record<Reach, number>> = { here: 0, inside: 1, above: 2 }

/**
 * Everyone who answers for the place, as the redesign orders them: the seats
 * of the place itself, then those inside it, then those of the places it sits
 * in, the country last. Within each, the API's order, highest office first.
 * Holders whose records could not be read are left out.
 */
export function answeringFor(area: Area, people: readonly Actor[]): Answering[] {
  const bySlug = new Map(people.map((p) => [p.slug, p]))
  const above = new Set(area.ancestors.map((a) => a.slug))
  const reachOf = (seat: Representative): Reach =>
    seat.area === null || above.has(seat.area.slug)
      ? 'above'
      : seat.area.slug === area.slug
        ? 'here'
        : 'inside'
  return area.representatives
    .flatMap((seat) =>
      seat.holders.flatMap((holder) => {
        const actor = bySlug.get(holder.slug)
        return actor ? [{ seat, actor, reach: reachOf(seat) }] : []
      }),
    )
    .sort((a, b) => REACH_ORDER[a.reach] - REACH_ORDER[b.reach])
}

/** The people who answer for the place itself or for places inside it, each once. */
export function localPeople(answering: readonly Answering[]): Actor[] {
  const out = new Map<string, Actor>()
  for (const { actor, reach } of answering) if (reach !== 'above') out.set(actor.slug, actor)
  return [...out.values()]
}

/** Everyone's figures added together, for the place's snapshot. */
export function combinedRecord(people: readonly Actor[]): Figures {
  const add = (key: 'byRating' | 'byTier') => {
    const out: Record<string, number> = {}
    for (const person of people)
      for (const [slug, n] of Object.entries(person.record[key])) out[slug] = (out[slug] ?? 0) + n
    return out
  }
  return {
    total: people.reduce((n, p) => n + p.record.total, 0),
    // Each record already passed the threshold or not; if one did, the sum does too.
    form: people.some((p) => p.record.form === 'percentages') ? 'percentages' : 'counts',
    byRating: add('byRating'),
    byTier: add('byTier'),
  }
}

/**
 * How many people answer for the place, and how many more answer for the
 * places it sits in, such as the country.
 */
function lede(site: SiteInfo, area: Area, country: string, answering: readonly Answering[]) {
  const t = site.strings
  const local = localPeople(answering).length
  const aboveAll = answering.filter((a) => a.reach === 'above')
  const above = new Set(aboveAll.map((a) => a.actor.slug)).size
  const places = [...new Set(aboveAll.map((a) => a.seat.area?.name ?? country))].join(', ')
  const here =
    local === 0
      ? ''
      : local === 1
        ? fill(t.areaLedeHereOne, { place: area.name })
        : fill(t.areaLedeHere, { n: String(local), place: area.name })
  const more =
    above === 0
      ? ''
      : above === 1
        ? fill(t.areaLedeAboveOne, { place: places })
        : fill(t.areaLedeAbove, { n: String(above), place: places })
  return [here, more].filter(Boolean).join(' ')
}

/**
 * The area's hero, from the redesign's county page: the place over its
 * photograph, who answers for it, and the share of their claims in the first
 * tier, added up across the people who answer for the place itself and the
 * places inside it. One person, or too few claims, and the share is left out:
 * the people below carry their own records (section 10.4).
 */
export function AreaHero({ answering, ...props }: Props & { answering: readonly Answering[] }) {
  const { site, area, country } = props
  const t = site.strings
  const people = localPeople(answering)
  const figures = combinedRecord(people)
  const share = figures.total > 0 ? firstTierShare(site, figures) : null
  const snapshot = people.length > 1 && figures.form === 'percentages' ? share : null
  const intro = lede(site, area, country.name, answering)
  return (
    <section className="relative isolate flex min-h-[460px] items-end overflow-hidden bg-ink text-white">
      {area.image && (
        // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
        <img
          src={area.image.url}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover"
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
          {intro && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-line-2">{intro}</p>
          )}
          {area.image?.credit && (
            <p className="mt-3 text-[11px] text-line-2/80">
              {fill(t.photoCredit, { credit: area.image.credit })}
            </p>
          )}
        </div>
        {snapshot && (
          <div className="min-w-0">
            <div className="mb-3 text-[10.5px] leading-[1.4] font-medium tracking-[.12em] uppercase">
              {t.areaSnapshot}
            </div>
            <div className="mb-3.5 flex items-baseline gap-3">
              <span className="text-[48px] leading-none font-semibold tracking-[-.025em] sm:text-[56px]">
                {snapshot.share}
              </span>
              <span className="max-w-[20ch] text-[14px] leading-normal text-line-2">
                {fill(t.areaShare, { tier: snapshot.tier, n: String(figures.total) })}
              </span>
            </div>
            <TierBar
              scale={snapshot.scale}
              counts={snapshot.figures.byRating}
              className="h-3.5 gap-[3px] rounded-[4px]"
            />
            <p className="mt-3 max-w-[60ch] text-[12.5px] leading-[1.55] text-line-2">
              {fill(t.areaFigureNote, { n: String(people.length) })}
            </p>
          </div>
        )}
      </Container>
    </section>
  )
}

/** A person who answers for the place: portrait, seat, name, and their record in a line. */
function RepresentativeCard({
  site,
  code,
  country,
  actor,
  seat,
}: {
  site: SiteInfo
  code: string
  country: string
  actor: Actor
  seat: SeatRef
}) {
  const t = site.strings
  const record = actor.record
  const part = record.total > 0 ? mainScale(site, record) : null
  const tier = part?.scale.tiers[0]
  const kept = part && tier ? tierCount(part.scale, part.figures.byRating, tier.slug) : 0
  const share = part ? firstTierShare(site, record) : null
  const shares = record.form === 'percentages' && part && share
  return (
    <Link
      href={actorPath(site.locale, code, actor.slug)}
      className="group flex w-full flex-col text-ink hover:text-ink"
    >
      <span className="block aspect-square overflow-hidden rounded-[10px] bg-tile">
        {actor.image && (
          <Photo
            image={actor.image}
            className="size-full grayscale transition-[filter,transform] duration-500 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
          />
        )}
      </span>
      <span className="grid gap-2 pt-4">
        <Tag>
          <Dots parts={[seat.office.name, seat.area?.name ?? country]} />
        </Tag>
        <span className="text-[19px] leading-[1.25] font-semibold tracking-[-.01em] decoration-[1.5px] underline-offset-4 group-hover:underline">
          {actor.name}
        </span>
        {shares && (
          <TierBar
            scale={part.scale}
            counts={part.figures.byRating}
            className="mt-1.5 h-2 gap-[3px] rounded-[4px]"
          />
        )}
        {part && (
          <span className="flex justify-between gap-2 text-[12.5px] leading-[1.4] text-ink-2">
            <span>{counted(record.total, t.claimCountOne, t.claimCount)}</span>
            <span className="font-semibold text-ink">
              {shares
                ? `${share.share} ${t.colKept.toLocaleLowerCase(site.locale)}`
                : fill(t.keptOf, { count: String(kept), total: String(record.total) })}
            </span>
          </span>
        )}
      </span>
    </Link>
  )
}

/**
 * Everyone who answers for the place today, the place's own seats first and
 * the country's last, each with their record (section 7.11). Vacant seats are
 * left out: there is no one to show.
 */
export function Representatives({
  site,
  code,
  country,
  answering,
}: {
  site: SiteInfo
  code: string
  country: string
  answering: readonly Answering[]
}) {
  if (answering.length === 0) return null
  return (
    <section aria-labelledby="represents">
      <Container className="pt-7 pb-8">
        <SectionLabel id="represents">{site.strings.answersFor}</SectionLabel>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-4">
          {answering.map(({ seat, actor }) => (
            <li key={`${seat.office.slug}-${seat.area?.slug ?? ''}-${actor.slug}`} className="flex">
              <RepresentativeCard
                site={site}
                code={code}
                country={country}
                actor={actor}
                seat={seat}
              />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

/**
 * The seats that answer for an area, with their holders today (section 10.2).
 * Figures join them with claims.
 */
export function SeatList({
  site,
  code,
  area,
  title,
}: {
  site: SiteInfo
  code: string
  area: Area
  title: string
}) {
  if (area.seats.length === 0) return null
  return (
    <section aria-labelledby="seats">
      <Container className="pt-7 pb-8">
        <SectionLabel id="seats">{title}</SectionLabel>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-px overflow-hidden rounded-lg bg-tile">
          {area.seats.map((seat) => (
            <li key={seat.office.slug} className="bg-white px-[22px] py-5">
              <div className="text-[18px] leading-[1.25] font-semibold text-ink">
                {seat.office.name}
              </div>
              {seat.holders.length > 0 ? (
                <ul className="mt-4 flex flex-col gap-4">
                  {seat.holders.map((holder) => (
                    <li key={holder.slug}>
                      <HolderCard site={site} code={code} holder={holder} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[13px] leading-normal text-muted">
                  {site.strings.noHolder}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

/**
 * An area without a page of its own lists its seats under a plain heading
 * (section 11.2).
 */
export function AreaSeatsOnly({ site, code, area }: { site: SiteInfo; code: string; area: Area }) {
  return (
    <>
      <Container className="pt-12">
        <h1 className="text-[36px] leading-[1.1] font-semibold tracking-[-.02em]">{area.name}</h1>
      </Container>
      <SeatList
        site={site}
        code={code}
        area={area}
        title={fill(site.strings.seatsInArea, { area: area.name })}
      />
    </>
  )
}
