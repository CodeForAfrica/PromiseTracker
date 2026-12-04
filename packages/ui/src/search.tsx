import type {
  Actor,
  ClaimSummary,
  CountrySummary,
  Figures,
  Holder,
  PlaceResult,
  SearchItem,
  SearchResults,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { actorPath } from './actors'
import { Container } from './Container'
import { addFigures } from './claims'
import { cn } from './cn'
import { firstTierShare } from './editorial'
import { counted, fill } from './fill'
import { HeroKicker, HeroTitle, PhotoHero } from './hero'
import { ClaimTable } from './official'
import { localePath } from './paths'
import { TierBar } from './ratings'
import { Dots, SectionLabel, Tag } from './Text'

/** The search page: `/{lang}/search?q=` (section 11.1). */
export const searchPath = (locale: string, q?: string): string =>
  localePath(locale, q ? `/search?${new URLSearchParams({ q })}` : '/search')

export function SearchIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m21 21-4.34-4.34" />
      <circle cx="11" cy="11" r="8" />
    </svg>
  )
}

/** The search box. A plain form, so it works before any script loads. */
export function SearchForm({
  site,
  query = '',
  onPhoto = false,
}: {
  site: SiteInfo
  query?: string
  /** Over a dark photograph, where the white box needs no border. */
  onPhoto?: boolean
}) {
  const t = site.strings
  return (
    <search>
      <form
        action={searchPath(site.locale)}
        className={cn(
          'flex h-14 items-center gap-2.5 rounded-full bg-white py-1.5 ps-5 pe-1.5',
          !onPhoto && 'border border-line',
        )}
      >
        <SearchIcon className="flex-none text-ink" />
        <label htmlFor="q" className="sr-only">
          {t.searchLabel}
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder={t.searchPlaceholder}
          minLength={2}
          maxLength={100}
          required
          className="min-w-0 flex-1 bg-transparent text-[16px] leading-none font-medium text-ink outline-none placeholder:font-normal placeholder:text-muted"
        />
        <button
          type="submit"
          className="flex h-11 flex-none cursor-pointer items-center rounded-full bg-ink px-5 text-[11px] leading-none font-medium tracking-[.06em] text-white uppercase hover:opacity-85"
        >
          {t.search}
        </button>
      </form>
    </search>
  )
}

function ItemList({ site, items }: { site: SiteInfo; items: readonly SearchItem[] }) {
  return (
    <ul className="divide-y divide-line-soft border-y border-line-soft">
      {items.map((item) => (
        <li key={item.url}>
          <Link
            href={localePath(site.locale, item.url)}
            className="block py-3.5 text-[16px] leading-[1.35] font-medium text-ink hover:text-ink hover:opacity-70"
          >
            {item.title}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Where an actor's record is kept in `records`: their country and slug. */
export const recordKey = (country: string, slug: string): string => `${country}/${slug}`

/** Everyone who answers for a place, each once. */
const holdersOf = (place: PlaceResult) =>
  place.representatives
    .flatMap((seat) => seat.holders.map((holder) => ({ seat, holder })))
    .filter(
      (entry, i, all) => all.findIndex((other) => other.holder.slug === entry.holder.slug) === i,
    )

/** A place's figures: the records of everyone who answers for it, added together. */
function placeFigures(place: PlaceResult, records: ReadonlyMap<string, Figures>): Figures | null {
  const sum = addFigures(
    holdersOf(place).flatMap(
      ({ holder }) => records.get(recordKey(place.country, holder.slug)) ?? [],
    ),
  )
  return sum.total > 0 ? sum : null
}

/** "142 claims" and "58% promise kept", for a card's foot. */
function recordLine(site: SiteInfo, record: Figures) {
  const t = site.strings
  const share = firstTierShare(site, record)
  return {
    share,
    claims: counted(record.total, t.claimCountOne, t.claimCount),
    kept: share ? `${share.share} ${share.tier.toLocaleLowerCase(site.locale)}` : null,
  }
}

/** The place as one dark card, leading to its page. */
function PlaceCard({
  site,
  place,
  records,
}: {
  site: SiteInfo
  place: PlaceResult
  records: ReadonlyMap<string, Figures>
}) {
  const t = site.strings
  const figures = placeFigures(place, records)
  const line = figures ? recordLine(site, figures) : null
  return (
    <Link
      href={localePath(site.locale, `/${place.country}/${place.area.slug}`)}
      className="flex flex-wrap items-center gap-x-6 gap-y-5 rounded-[10px] bg-ink px-[22px] py-6 text-white hover:text-white hover:opacity-95"
    >
      <span className="min-w-0">
        <span className="block text-[22px] leading-[1.2] font-semibold">{place.area.name}</span>
        <span className="mt-1.5 block text-[12px] leading-normal text-line-2">
          <Dots
            parts={[
              line?.claims,
              line?.kept,
              fill(t.answeredBy, { n: String(holdersOf(place).length) }),
            ]}
          />
        </span>
      </span>
      <span className="flex-1" />
      <span className="rounded-lg bg-white px-5 py-3.5 text-[12px] leading-none font-medium tracking-[.06em] text-ink uppercase max-sm:w-full max-sm:text-center">
        {fill(t.openPlace, { place: place.area.name })}
      </span>
    </Link>
  )
}

/** A person as the redesign's portrait card: square photograph, seat, name and record. */
function PortraitCard({
  site,
  code,
  holder,
  seat,
  record,
}: {
  site: SiteInfo
  code: string
  holder: Pick<Holder, 'slug' | 'name' | 'image'>
  /** The seat they hold, such as "Governor · Nairobi County". */
  seat: readonly (string | null | undefined)[]
  record: Figures | null | undefined
}) {
  const line = record && record.total > 0 ? recordLine(site, record) : null
  return (
    <Link
      href={actorPath(site.locale, code, holder.slug)}
      className="group flex flex-col text-ink hover:text-ink"
    >
      <span className="relative block aspect-square overflow-hidden rounded-[10px] bg-tile">
        {holder.image ? (
          // biome-ignore lint/performance/noImgElement: portraits come from the media store at many sizes
          <img
            src={holder.image.url}
            alt=""
            loading="lazy"
            className="size-full object-cover grayscale transition-[filter,transform] duration-500 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-full items-center justify-center text-[40px] font-semibold text-ink-2"
          >
            {initials(holder.name)}
          </span>
        )}
      </span>
      <span className="grid gap-2 pt-4">
        <Tag>
          <Dots parts={seat} />
        </Tag>
        <span className="text-[19px] leading-[1.25] font-semibold tracking-[-.01em] decoration-[1.5px] underline-offset-4 group-hover:underline">
          {holder.name}
        </span>
        {line?.share && record?.form === 'percentages' && (
          <TierBar
            scale={line.share.scale}
            counts={line.share.figures.byRating}
            className="mt-1.5 h-2 gap-[3px] rounded-[4px]"
          />
        )}
        {line && (
          <span className="flex justify-between gap-2 text-[12.5px] leading-[1.4] text-ink-2">
            <span>{line.claims}</span>
            {line.kept && <span className="font-semibold text-ink">{line.kept}</span>}
          </span>
        )}
      </span>
    </Link>
  )
}

/** Up to two initials, for a person or party with no photograph. */
const initials = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')

const PORTRAITS = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-4'

/** A section of results under a ruled label. */
function ResultBand({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <Container className="pt-7 pb-8">
        <SectionLabel rule id={id}>
          {title}
        </SectionLabel>
        {children}
      </Container>
    </section>
  )
}

/**
 * What a search found, in the redesign's layout: a dark band with the search
 * box, each place as a card, everyone who represents it from the president
 * down, then people, claims and topics (section 10.2). Before a search, the
 * band holds the box and a line on what to search for.
 */
export function SearchView({
  site,
  query,
  results,
  countries = [],
  people = [],
  claims = [],
}: {
  site: SiteInfo
  query: string
  results: SearchResults | null
  /** The countries' names, for places and the president's seat. */
  countries?: readonly CountrySummary[]
  /** The people found and those who represent each place, read in full for their records. */
  people?: readonly { country: string; actor: Actor }[]
  /** The claims found, read in full for their photographs and ratings. */
  claims?: readonly ClaimSummary[]
}) {
  const t = site.strings
  const lede = !results
    ? t.searchIntro
    : results.total === 0
      ? fill(t.searchNothing, { q: query })
      : fill(t.searchFound, {
          q: query,
          places: String(results.places.length),
          people: String(results.actors.length),
          claims: String(results.claims.length),
          topics: String(results.topics.length),
        })
  const countryName = (code: string) => countries.find((c) => c.code === code)?.name ?? null
  const records = new Map(people.map((p) => [recordKey(p.country, p.actor.slug), p.actor.record]))
  const actorAt = (url: string) => people.find((p) => url === `/${p.country}/e/${p.actor.slug}`)
  const claimAt = (url: string) => claims.find((c) => url === `/${c.country}/p/${c.slug}`)
  const places = results?.places ?? []
  const [first] = places
  const firstFigures = first ? placeFigures(first, records) : null
  const fullActors = (results?.actors ?? []).flatMap((item) => actorAt(item.url) ?? [])
  const fullClaims = (results?.claims ?? []).flatMap((item) => claimAt(item.url) ?? [])
  // Any result not read in full is still listed, by its title.
  const otherActors = (results?.actors ?? []).filter((item) => !actorAt(item.url))
  const otherClaims = (results?.claims ?? []).filter((item) => !claimAt(item.url))
  return (
    <>
      <PhotoHero
        className="min-h-[400px]"
        aside={
          <>
            <SearchForm site={site} query={query} onPhoto />
            {first && (
              <p className="mt-3.5 text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
                <Dots
                  parts={[
                    first.area.name,
                    countryName(first.country),
                    counted(holdersOf(first).length, t.officialCountOne, t.officialCount),
                    firstFigures
                      ? counted(firstFigures.total, t.claimCountOne, t.claimCount)
                      : null,
                  ]}
                />
              </p>
            )}
          </>
        }
      >
        <HeroKicker>{results ? t.searchResults : t.search}</HeroKicker>
        <HeroTitle>{results ? query : t.searchTitle}</HeroTitle>
        <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-line-2" aria-live="polite">
          {lede}
        </p>
      </PhotoHero>

      {places.length > 0 && (
        <ResultBand id="search-places" title={places.length === 1 ? t.placeItself : t.searchPlaces}>
          <div className="grid gap-4">
            {places.map((place) => (
              <PlaceCard
                key={`${place.country}/${place.area.slug}`}
                site={site}
                place={place}
                records={records}
              />
            ))}
          </div>
        </ResultBand>
      )}

      {places.map((place) => {
        const holders = holdersOf(place)
        const id = `represents-${place.country}-${place.area.slug}`
        return (
          <ResultBand key={id} id={id} title={fill(t.whoRepresents, { place: place.area.name })}>
            {holders.length === 0 ? (
              <p className="text-[15px] text-ink-2">{t.noHolder}</p>
            ) : (
              <ul className={PORTRAITS}>
                {holders.map(({ seat, holder }) => (
                  <li key={holder.slug}>
                    <PortraitCard
                      site={site}
                      code={place.country}
                      holder={holder}
                      seat={[seat.office.name, seat.area?.name ?? countryName(place.country)]}
                      record={records.get(recordKey(place.country, holder.slug))}
                    />
                  </li>
                ))}
              </ul>
            )}
          </ResultBand>
        )
      })}

      {(fullActors.length > 0 || otherActors.length > 0) && (
        <ResultBand id="search-people" title={t.searchPeople}>
          {fullActors.length > 0 && (
            <ul className={cn(PORTRAITS, otherActors.length > 0 && 'mb-6')}>
              {fullActors.map(({ country, actor }) => {
                const [seat] = actor.seats
                return (
                  <li key={recordKey(country, actor.slug)}>
                    <PortraitCard
                      site={site}
                      code={country}
                      holder={actor}
                      seat={
                        seat
                          ? [seat.office.name, seat.area?.name ?? countryName(country)]
                          : [countryName(country)]
                      }
                      record={actor.record}
                    />
                  </li>
                )
              })}
            </ul>
          )}
          {otherActors.length > 0 && <ItemList site={site} items={otherActors} />}
        </ResultBand>
      )}

      {(fullClaims.length > 0 || otherClaims.length > 0) && (
        <ResultBand id="search-claims" title={fill(t.claimsMentioning, { q: query })}>
          {fullClaims.length > 0 && <ClaimTable site={site} claims={fullClaims} />}
          {otherClaims.length > 0 && (
            <div className={fullClaims.length > 0 ? 'mt-6' : undefined}>
              <ItemList site={site} items={otherClaims} />
            </div>
          )}
        </ResultBand>
      )}

      {results && results.topics.length > 0 && (
        <ResultBand id="search-topics" title={t.searchTopics}>
          <ItemList site={site} items={results.topics} />
        </ResultBand>
      )}
    </>
  )
}
