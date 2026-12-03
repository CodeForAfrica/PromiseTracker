import type { Actor, Area, Figures, SeatRef, SiteInfo } from '@promisetracker/contract'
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
 * The area's hero, from the redesign's county page: the place, how many
 * people answer for it, and the share of all their claims in the first tier,
 * added up across them. One person, or too few claims, and the share is left
 * out: the people below carry their own records (section 10.4).
 */
export function AreaHero({ people, ...props }: Props & { people: readonly Actor[] }) {
  const { site, area } = props
  const t = site.strings
  const figures = combinedRecord(people)
  const share = figures.total > 0 ? firstTierShare(site, figures) : null
  const snapshot = people.length > 1 && figures.form === 'percentages' ? share : null
  return (
    <section className="relative isolate flex min-h-[460px] items-end overflow-hidden bg-ink text-white">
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
          {people.length > 0 && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-line-2">
              {people.length === 1
                ? t.trackingOne
                : `${fill(t.answeredBy, { n: String(people.length) })}.`}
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
 * Everyone who answers for the place today, from the president down to the
 * seats inside it, each with their record (section 7.11). Vacant seats are
 * left out: there is no one to show.
 */
export function Representatives({
  site,
  code,
  country,
  area,
  people,
}: {
  site: SiteInfo
  code: string
  country: string
  area: Area
  /** The holders, read in full for their records. */
  people: readonly Actor[]
}) {
  const bySlug = new Map(people.map((p) => [p.slug, p]))
  const cards = area.representatives.flatMap((seat) =>
    seat.holders.flatMap((holder) => {
      const actor = bySlug.get(holder.slug)
      return actor ? [{ seat, actor }] : []
    }),
  )
  if (cards.length === 0) return null
  return (
    <section aria-labelledby="represents">
      <Container className="pt-7 pb-8">
        <SectionLabel id="represents">{site.strings.answersFor}</SectionLabel>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-4">
          {cards.map(({ seat, actor }) => (
            <li key={`${seat.office.slug}-${actor.slug}`} className="flex">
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
