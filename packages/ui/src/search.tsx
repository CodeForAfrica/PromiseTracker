import type {
  ActorSummary,
  ClaimSummary,
  Holder,
  PlaceResult,
  Representative,
  SearchResults,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { Container } from './Container'
import { cn } from './cn'
import { fill } from './fill'
import { HeroKicker, HeroTitle, initials, Photo, PhotoHero } from './Photo'
import { PortraitCard } from './PortraitCard'
import { PromiseTable } from './PromiseTable'
import { areaPath, localePath } from './paths'
import { promiseTableLabels, toRowData } from './rows'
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
      className={cn('flex-none', className)}
    >
      <path d="m21 21-4.34-4.34" />
      <circle cx="11" cy="11" r="8" />
    </svg>
  )
}

/** The search box on the hero. A plain form, so it works before any script loads. */
function SearchForm({ site, query }: { site: SiteInfo; query: string }) {
  const t = site.strings
  return (
    <search>
      <form
        action={searchPath(site.locale)}
        className="flex h-14 items-center gap-2.5 rounded-full bg-white py-1.5 ps-5 pe-1.5"
      >
        <SearchIcon className="text-ink" />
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

const placeHref = (site: SiteInfo, place: PlaceResult): string =>
  place.area.type === 'country'
    ? localePath(site.locale, `/${place.country}`)
    : areaPath(site.locale, place.country, place.area.slug)

/** "One seat answers for it", "4 seats answer for it": the seats inside or above the place. */
const seatsLine = (site: SiteInfo, n: number): string =>
  n === 1 ? site.strings.searchSeatAnswers : fill(site.strings.searchSeatsAnswer, { n: String(n) })

/**
 * A place that matched, as the redesign's dark card leading to its page. A
 * search result carries no photograph, so the card has none.
 */
function PlaceCard({ site, place }: { site: SiteInfo; place: PlaceResult }) {
  return (
    <Link
      href={placeHref(site, place)}
      className="flex flex-wrap items-center gap-x-6 gap-y-5 rounded-[10px] bg-ink px-[22px] py-5 text-white hover:text-white"
    >
      <div>
        <div className="text-[22px] leading-[1.2] font-semibold">{place.area.name}</div>
        {place.representatives.length > 0 && (
          <div className="mt-1.5 text-[12px] leading-normal text-line-2">
            {seatsLine(site, place.representatives.length)}
          </div>
        )}
      </div>
      <span className="flex-1" />
      <span className="rounded-lg bg-white px-5 py-3.5 text-[12px] leading-none font-medium tracking-[.06em] text-ink uppercase max-sm:w-full max-sm:text-center">
        {fill(site.strings.openPlace, { place: place.area.name })}
      </span>
    </Link>
  )
}

/**
 * Someone who represents a matching place, as a portrait card. A search
 * result names the holder and seat, not their record, so there are no figures.
 */
function HolderPortrait({
  site,
  code,
  holder,
  seat,
  countryName,
}: {
  site: SiteInfo
  code: string
  holder: Holder
  seat: Representative
  countryName: string
}) {
  return (
    <Link
      href={actorPath(site.locale, code, holder.slug)}
      className="group flex flex-col text-ink hover:text-ink"
    >
      <Photo
        image={holder.image && { ...holder.image, alt: '' }}
        sizes="(min-width: 1120px) 250px, 50vw"
        portrait
        className="aspect-square rounded-[10px]"
        fallback={<span className="text-[56px] tracking-[-.02em]">{initials(holder.name)}</span>}
      />
      <div className="grid gap-2 pt-4">
        <Tag>
          <Dots parts={[seat.office.name, seat.area?.name ?? countryName]} />
        </Tag>
        <div className="text-[19px] leading-[1.25] font-semibold tracking-[-.01em] decoration-[1.5px] underline-offset-4 group-hover:underline">
          {holder.name}
        </div>
        {holder.party && (
          <div className="text-[12.5px] leading-[1.4] text-ink-2">{holder.party.name}</div>
        )}
      </div>
    </Link>
  )
}

const grid = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-4'

/**
 * What a search found (section 10.2): the place itself, who represents it
 * from the president down, the people and claims that match, then topics.
 * Before a search, the box and a few things to try.
 */
export function SearchView({
  site,
  query,
  results,
  people,
  claims,
  suggestions,
  countryNames,
}: {
  site: SiteInfo
  query: string
  results: SearchResults | null
  /** The people that matched, with their records. */
  people: readonly (ActorSummary & { country: string })[]
  /** The claims that matched. */
  claims: readonly ClaimSummary[]
  /** Shown under the box before a search. */
  suggestions: readonly string[]
  countryNames: Readonly<Record<string, string>>
}) {
  const t = site.strings
  const count = (n: number, one: string, many: string) =>
    n === 1 ? one : fill(many, { n: String(n) })
  const places = results?.places ?? []
  const lede = !results
    ? t.searchIntro
    : results.total === 0
      ? fill(t.searchNothing, { q: query })
      : fill(t.searchFound, {
          q: query,
          places: count(places.length, t.searchPlaceOne, t.searchPlaceMany),
          people: count(results.actors.length, t.searchPersonOne, t.searchPersonMany),
          claims: count(results.claims.length, t.cardPromise, t.cardPromises),
        })
  const [first] = places
  const nameOf = (code: string) => countryNames[code] ?? code.toUpperCase()
  // Everyone who answers for the places, each once.
  const seen = new Set<string>()
  const representatives = places.flatMap((place) =>
    place.representatives.flatMap((seat) =>
      seat.holders
        .filter((holder) => !seen.has(holder.slug) && seen.add(holder.slug))
        .map((holder) => ({ place, seat, holder })),
    ),
  )

  return (
    <>
      <PhotoHero
        image={null}
        minH="min-h-[400px]"
        aside={
          <>
            <SearchForm site={site} query={query} />
            {first && (
              <div className="mt-3.5 text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
                <Dots
                  parts={[
                    first.area.type === 'country'
                      ? null
                      : fill(t.searchPlaceIn, { country: nameOf(first.country) }),
                    first.representatives.length === 1
                      ? t.searchSeat
                      : fill(t.searchSeats, { n: String(first.representatives.length) }),
                  ]}
                />
              </div>
            )}
            {!results && suggestions.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-line-2">
                <span>{t.searchTry}</span>
                {suggestions.map((s) => (
                  <Link
                    key={s}
                    href={searchPath(site.locale, s)}
                    className="text-white underline underline-offset-[3px] hover:text-white hover:opacity-80"
                  >
                    {s}
                  </Link>
                ))}
              </div>
            )}
          </>
        }
      >
        <HeroKicker>{results ? t.searchResults : t.search}</HeroKicker>
        <HeroTitle>{results ? query : t.searchTitle}</HeroTitle>
        <p aria-live="polite" className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-line-2">
          {lede}
        </p>
      </PhotoHero>

      {places.length > 0 && (
        <section aria-labelledby="search-places">
          <Container className="pt-7 pb-8">
            <SectionLabel rule id="search-places">
              {t.searchPlaceItself}
            </SectionLabel>
            <div className="grid gap-4">
              {places.map((place) => (
                <PlaceCard key={`${place.country}/${place.area.slug}`} site={site} place={place} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {representatives.length > 0 && (
        <section aria-labelledby="search-represent">
          <Container className="pt-7 pb-8">
            <SectionLabel rule id="search-represent">
              {t.searchRepresent}
            </SectionLabel>
            <div className={grid}>
              {representatives.map(({ place, seat, holder }) => (
                <HolderPortrait
                  key={holder.slug}
                  site={site}
                  code={place.country}
                  holder={holder}
                  seat={seat}
                  countryName={nameOf(place.country)}
                />
              ))}
            </div>
          </Container>
        </section>
      )}

      {people.length > 0 && (
        <section aria-labelledby="search-people">
          <Container className="pt-7 pb-8">
            <SectionLabel rule id="search-people">
              {fill(t.searchPeopleMatching, { q: query })}
            </SectionLabel>
            <div className={grid}>
              {people.map((actor) => (
                <PortraitCard
                  key={`${actor.country}/${actor.slug}`}
                  site={site}
                  code={actor.country}
                  actor={actor}
                  countryName={nameOf(actor.country)}
                />
              ))}
            </div>
          </Container>
        </section>
      )}

      {claims.length > 0 && (
        <section aria-labelledby="search-claims">
          <Container className="pt-7 pb-8">
            <SectionLabel rule id="search-claims">
              {fill(t.searchMentioning, { q: query })}
            </SectionLabel>
            <PromiseTable
              rows={claims.map((claim) =>
                toRowData(site, claim, { countryName: nameOf(claim.country) }),
              )}
              labels={promiseTableLabels(site)}
              filters={[]}
            />
          </Container>
        </section>
      )}

      {results && results.topics.length > 0 && (
        <section aria-labelledby="search-topics">
          <Container className="pt-7 pb-8">
            <SectionLabel rule id="search-topics">
              {t.searchTopics}
            </SectionLabel>
            <ul className="flex flex-wrap gap-2">
              {results.topics.map((topic) => (
                <li key={topic.url}>
                  <Link
                    href={localePath(site.locale, topic.url)}
                    className="inline-flex items-center rounded-lg bg-surface px-[11px] py-[9px] text-[12.5px] leading-none text-ink hover:bg-line-2 hover:text-ink"
                  >
                    {topic.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </>
  )
}
