import type {
  ActorSummary,
  AreaCard,
  Claim,
  CountrySummary,
  Overview,
  SisterTool,
  SiteInfo,
  Theme,
} from '@promisetracker/contract'
import Link from 'next/link'
import { Container } from './Container'
import { CountyCard } from './CountyCard'
import { cn } from './cn'
import { Flag } from './Flag'
import { fill } from './fill'
import { longDate, num, pct, shortPartialDate } from './format'
import { LangToggle } from './LangToggle'
import { OfficialCard } from './OfficialCard'
import { Photo } from './Photo'
import { PromiseCard } from './PromiseCard'
import { claimPath, localePath } from './paths'
import { RibbonGradient } from './RibbonGradient'
import { isPale, RatingChip, swatchStyle, TierBar, tierCount, tierRatings } from './ratings'
import { recordTally, words } from './rows'
import type { ShellData } from './SiteHeader'
import { Logo, NavLinks, SearchPill, SiteHeader, SiteMenu } from './SiteHeader'
import { StickyBar } from './StickyBar'
import { SearchIcon, searchPath } from './search'
import { ArrowLink, Dots, Kicker, SectionLabel, Tag } from './Text'

/** Someone In focus names, with the country they answer in, since a theme spans countries. */
export type FocusPerson = ActorSummary & { country: string }

/** The place an editor picked, with its country. */
export type FocusPlace = { area: AreaCard; country: { code: string; name: string } }

/** Three things to search for, taken from the homepage's picks: a place, a person and a topic. */
export function searchExamples(picks: {
  place: FocusPlace | null
  people: readonly FocusPerson[]
  claim: Claim | null
}): string[] {
  const person = picks.people[0]?.name.split(/\s+/).at(-1)
  return [picks.place?.area.name, person, picks.claim?.topic?.name.toLowerCase()].filter(
    (example): example is string => Boolean(example),
  )
}

/**
 * The ribbon's colours, from the first rating scale (D22): each tier's
 * ratings from the last to the first, leaving out pale ones that would vanish
 * into the white. For the default scale that is the redesign's ribbon.
 */
export function ribbonColours(site: SiteInfo): string[] {
  const scale = site.ratingScales[0]
  if (!scale) return []
  return scale.tiers
    .flatMap((tier) => tierRatings(scale, tier.slug).reverse())
    .filter((r) => !r.retired && !isPale(r.colour))
    .map((r) => r.colour)
}

/**
 * The homepage's hero: the masthead over the ribbon, the headline and the
 * search. Once the search scrolls away, a condensed bar takes its place. No
 * reader counter (D28).
 */
export function HomeHero({ examples, ...data }: ShellData & { examples: readonly string[] }) {
  const { site } = data
  const t = site.strings
  const [a, b, c] = examples
  return (
    <div className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(61deg,rgba(255,255,255,0)_60%,rgba(127,196,232,.55)_70%,rgba(27,79,216,.45)_77%,rgba(107,91,149,.45)_83%,rgba(201,59,44,.4)_89%,rgba(245,211,58,.15)_95%,rgba(255,255,255,0)_100%)] rtl:-scale-x-100"
      />
      <RibbonGradient colours={ribbonColours(site)} />
      <SiteHeader {...data} search={false} overlay />

      <StickyBar watchId="hero-search">
        <Container className="flex h-full items-center gap-4 sm:gap-7">
          <div className="flex-none">
            <Logo site={site} logo={data.logo} height={24} />
          </div>
          <nav
            aria-label={t.countriesNav}
            className="hidden min-w-0 flex-1 gap-5 overflow-hidden text-[11px] leading-none tracking-[.13em] whitespace-nowrap uppercase nav:flex"
          >
            <NavLinks site={site} countries={data.countries} active={data.active} compact />
          </nav>
          <div className="ms-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <SearchPill site={site} />
            <LangToggle locale={site.locale} languages={site.languages} label={t.language} />
            <SiteMenu {...data} />
          </div>
        </Container>
      </StickyBar>

      <Container className="relative pt-8 pb-10">
        <h1 className="mb-[26px] max-w-[26ch] text-[40px] leading-[1.06] font-semibold tracking-[-.03em] text-balance sm:text-[52px] lg:text-[64px]">
          {t.headline} <span className="text-slate">{t.headlineTail}</span>
        </h1>
        <p className="max-w-[58ch] text-[16px] leading-[1.6] text-ink-2 sm:text-[18px]">{t.lede}</p>

        <search>
          <form
            id="hero-search"
            data-hero-search
            action={searchPath(site.locale)}
            className="mt-7 flex max-w-[560px] items-stretch gap-2.5"
          >
            <label className="flex min-w-0 flex-1 items-center gap-[11px] rounded-full border border-ink bg-white py-3.5 ps-5 pe-4 focus-within:ring-2 focus-within:ring-ink/20">
              <SearchIcon className="text-ink" />
              <span className="sr-only">{t.searchLabel}</span>
              <input
                name="q"
                type="search"
                placeholder={t.searchPlaceholder}
                minLength={2}
                maxLength={100}
                required
                className="min-w-0 flex-1 bg-transparent text-[16px] leading-[1.3] text-ink outline-none placeholder:text-muted"
              />
            </label>
            <button
              type="submit"
              className="flex min-h-11 flex-none cursor-pointer items-center rounded-full bg-ink px-5 text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:opacity-85 sm:px-7"
            >
              {t.search}
            </button>
          </form>
        </search>
        {a && b && c && (
          <div className="mt-2.5 text-[12px] leading-[1.6] text-muted">
            <Link href={searchPath(site.locale, a)} className="text-muted hover:text-ink">
              {fill(t.homeTry, { a, b, c })}
            </Link>
          </div>
        )}
      </Container>
    </div>
  )
}

/** "2 sources · Last reviewed 24 November 2026", leaving out what the claim lacks. */
function reviewedParts(site: SiteInfo, claim: Claim): string[] {
  const t = site.strings
  return [
    claim.sources === 0
      ? ''
      : claim.sources === 1
        ? t.cardSource
        : fill(t.cardSources, { n: String(claim.sources) }),
    claim.lastReviewedAt
      ? fill(t.homeReviewed, { date: longDate(claim.lastReviewedAt, site.locale) })
      : '',
  ].filter(Boolean)
}

/** The claim an editor picked for the homepage, with where its evidence comes from. */
export function FeaturedPromise({
  site,
  claim,
  countryName,
}: {
  site: SiteInfo
  claim: Claim
  /** Named as the place of a national claim. */
  countryName: string
}) {
  const t = site.strings
  const href = claimPath(site.locale, claim.country, claim.slug)
  const reviewed = reviewedParts(site, claim)
  return (
    <section aria-labelledby="featured-claim" className="bg-rose">
      <Container className="pt-7 pb-8">
        <SectionLabel id="featured-claim">{t.realClaim}</SectionLabel>
        {/* Without a photo the text takes its place, rather than an empty tile (section 10.3). */}
        <div
          className={cn(
            'grid items-start gap-10',
            claim.image
              ? 'lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)_minmax(0,.9fr)]'
              : 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]',
          )}
        >
          {claim.image && (
            <Photo
              image={{ ...claim.image, alt: '' }}
              priority
              sizes="(min-width: 1024px) 470px, 100vw"
              className="aspect-[3/2] rounded-lg"
            />
          )}
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-[9px]">
              {claim.rating && <RatingChip rating={claim.rating} />}
              <Tag>
                <Dots parts={[claim.topic?.name, claim.place ?? countryName]} />
              </Tag>
            </div>
            <h3 className="mb-4 text-[28px] leading-[1.1] font-semibold tracking-[-.025em] sm:text-[32px]">
              <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
                {claim.title}
              </Link>
            </h3>
            {claim.summary && (
              <p className="mb-[22px] text-[15px] leading-[1.65] text-ink-2">{claim.summary}</p>
            )}
            <div className="flex flex-wrap items-center gap-[22px]">
              <Link
                href={href}
                className="rounded-lg bg-ink px-5 py-3.5 text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:text-white hover:opacity-70"
              >
                {t.seeRecord}
              </Link>
              {reviewed.length > 0 && (
                <span className="text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase">
                  {reviewed.join(' · ')}
                </span>
              )}
            </div>
          </div>
          {claim.evidence.length > 0 && (
            <aside className="flex flex-col self-stretch rounded-lg bg-white/60 p-[22px]">
              <Kicker>{t.evidenceFrom}</Kicker>
              <ul className="mt-1.5 grid gap-4">
                {claim.evidence.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    <div className="text-[13px] leading-[1.45] font-medium">{e.title}</div>
                    <div className="mt-0.5 text-[10.5px] leading-normal tracking-[.04em] text-muted uppercase">
                      <Dots
                        parts={[e.publisher, e.date && shortPartialDate(site.locale, e.date)]}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </Container>
    </section>
  )
}

/**
 * In focus: the editor's theme with its claims, then the people its claims
 * name and the place they picked. Each part only when it has something to show.
 */
export function InFocus({
  site,
  theme,
  people,
  place,
  countryNames,
}: {
  site: SiteInfo
  theme: Theme
  people: readonly FocusPerson[]
  place: FocusPlace | null
  /** Country names by code, for national seats. */
  countryNames: Readonly<Record<string, string>>
}) {
  const t = site.strings
  const href = localePath(site.locale, `/themes/${theme.slug}`)
  const [only] = theme.countries
  const title =
    theme.countries.length === 1 && only
      ? fill(t.withinCountry, { theme: theme.title, country: only.name })
      : fill(t.acrossCountries, {
          theme: theme.title,
          n: words(theme.countries.length, site.locale),
        })
  const total = theme.claims.length
  // A place no one answers for has nothing to show (section 10.3).
  const shownPlace = place && place.area.officials > 0 ? place : null
  const hasPeople = people.length > 0 || shownPlace
  return (
    <section aria-labelledby="in-focus">
      <Container className="pt-9 pb-10">
        <div className="mb-9 flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <h2
            id="in-focus"
            className="text-[32px] leading-[1.1] font-semibold tracking-[-.025em] sm:text-[40px]"
          >
            {t.inFocus}
          </h2>
          <span className="text-[14px] leading-normal text-muted">{t.chosenByEditor}</span>
        </div>

        {total > 0 && (
          <>
            <SectionLabel as="h3">{t.themeLabel}</SectionLabel>
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
              <h3 className="text-[24px] leading-[1.25] font-semibold tracking-[-.015em]">
                <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
                  {title}
                </Link>
              </h3>
              <ArrowLink href={href}>
                {total === 1 ? t.homeOneOnTopic : fill(t.allOnTheme, { n: String(total) })}
              </ArrowLink>
            </div>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {theme.claims.slice(0, 4).map((claim) => (
                <PromiseCard key={`${claim.country}/${claim.slug}`} site={site} claim={claim} />
              ))}
            </div>
          </>
        )}

        {hasPeople && (
          <div className={cn(total > 0 && 'mt-[52px]')}>
            <SectionLabel as="h3">{t.peopleLabel}</SectionLabel>
            <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {people.map((actor) => (
                <OfficialCard
                  key={`${actor.country}/${actor.slug}`}
                  site={site}
                  code={actor.country}
                  actor={actor}
                  countryName={countryNames[actor.country] ?? actor.country.toUpperCase()}
                />
              ))}
              {shownPlace && (
                <CountyCard site={site} area={shownPlace.area} country={shownPlace.country} />
              )}
            </div>
          </div>
        )}
      </Container>
    </section>
  )
}

/**
 * The dark band: how ratings are decided, from the rating scale, with what
 * we have tracked across every country. Below the threshold the bar and
 * percentages are left out and counts are shown (section 10.4). The figures
 * are their own section, which an editor can turn off (section 10.3).
 */
export function RatingsExplainer({
  site,
  overview,
  methodology,
}: {
  site: SiteInfo
  /** What we have tracked, or null when that section is left out. */
  overview: Overview | null
  /** The methodology page, when it is published. */
  methodology: string | null
}) {
  const t = site.strings
  const locale = site.locale
  const figures = overview?.figures ?? { total: 0, form: 'counts', byRating: {}, byTier: {} }
  const counts = figures.byRating
  const scale =
    site.ratingScales.find((s) => s.ratings.some((r) => (counts[r.slug] ?? 0) > 0)) ??
    site.ratingScales[0]
  if (!scale) return null
  const n = figures.total
  const proportions = figures.form === 'percentages'
  const ratings = scale.ratings.filter((r) => !r.retired)
  return (
    <section aria-labelledby="how-ratings-work" className="bg-ink text-white">
      <Container className="pt-9 pb-10">
        <SectionLabel id="how-ratings-work" className="text-white">
          {t.howRatingDecided}
        </SectionLabel>
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-9">
          <div className="max-w-[560px] flex-[1_1_380px]">
            <h3 className="mb-3.5 text-[30px] leading-[1.12] font-semibold tracking-[-.02em] sm:text-[36px]">
              {fill(t.howRatingTitle, {
                ratings: words(ratings.length, locale, true),
                tiers: words(scale.tiers.length, locale),
              })}
            </h3>
            <p className="mb-[18px] text-[15px] leading-[1.65] text-on-dark">{t.howRatingBody}</p>
            {methodology && (
              <ArrowLink
                href={methodology}
                className="text-white underline underline-offset-[3px] hover:text-white"
              >
                {t.readMethodology}
              </ArrowLink>
            )}
          </div>
          {overview && n > 0 && (
            <div className="flex-none">
              <div className="flex items-baseline gap-3.5">
                <span className="text-[64px] leading-[.9] font-semibold tracking-[-.035em] sm:text-[88px]">
                  {num(n, locale)}
                </span>
                <span className="text-[11.5px] leading-normal tracking-[.06em] text-on-dark uppercase">
                  {t.trackedClaims}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-normal text-on-dark">
                <span>
                  <b className="font-semibold text-white">{num(overview.actors, locale)}</b>{' '}
                  {t.trackedActors}
                </span>
                <span>
                  <b className="font-semibold text-white">{num(overview.countries, locale)}</b>{' '}
                  {t.trackedCountries}
                </span>
                {overview.sources > 0 && (
                  <span>
                    <b className="font-semibold text-white">{num(overview.sources, locale)}</b>{' '}
                    {t.trackedSources}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {proportions && (
          <TierBar
            scale={scale}
            counts={counts}
            className="mt-11 h-10 gap-2"
            groupClassName="gap-[3px]"
            segmentClassName="rounded-md shadow-none!"
          />
        )}

        <div
          className={cn(
            'grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-x-8 gap-y-7',
            proportions ? 'mt-8' : 'mt-11',
          )}
        >
          {scale.tiers.map((tier) => {
            const tc = tierCount(scale, counts, tier.slug)
            const tierList = tierRatings(scale, tier.slug).filter(
              (r) => !r.retired || (counts[r.slug] ?? 0) > 0,
            )
            return (
              <div key={tier.slug}>
                <div className="flex items-baseline justify-between gap-3 border-b border-on-dark pb-3.5 text-[17px] leading-[1.3] font-semibold">
                  <span>
                    {tier.label}
                    {proportions && (
                      <span className="ms-2 font-normal text-faint">{pct(tc, n)}%</span>
                    )}
                  </span>
                  <span>{n > 0 ? tc : ''}</span>
                </div>
                {tierList.map((r, i) => (
                  <div
                    key={r.slug}
                    className={cn(
                      'py-4',
                      i < tierList.length - 1 ? 'border-b border-dark-line' : 'pb-0',
                    )}
                  >
                    <div className="flex items-center gap-2.5 text-[14px] leading-[1.3] font-medium">
                      <i
                        aria-hidden="true"
                        className="block size-2.5 flex-none rounded-[3px] shadow-none!"
                        style={swatchStyle(r)}
                      />
                      <span className="min-w-0 flex-1">{r.label}</span>
                      <span>{n > 0 ? (counts[r.slug] ?? 0) : ''}</span>
                    </div>
                    {r.definition && (
                      <p className="ms-5 mt-2 text-[13px] leading-[1.6] text-on-dark">
                        {r.definition}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

/**
 * Choose a country (section 10.3): each with its figures, or a line saying
 * there are too few for a proportion. With one country it is a single link,
 * unless an editor forced the list on. With none it is left out.
 */
export function CountryPicker({
  site,
  countries,
  asList = countries.length > 1,
}: {
  site: SiteInfo
  countries: readonly CountrySummary[]
  asList?: boolean
}) {
  const t = site.strings
  const [only] = countries
  if (!only) return null
  const href = (c: CountrySummary) => localePath(site.locale, `/${c.code}`)
  if (!asList) {
    return (
      <section>
        <Container className="pt-7 pb-8">
          <Link
            href={href(only)}
            className="inline-flex items-center gap-[9px] text-[20px] leading-[1.2] font-semibold text-ink hover:text-ink hover:opacity-70"
          >
            <Flag code={only.code} />
            {only.name}
          </Link>
        </Container>
      </section>
    )
  }
  return (
    <section aria-labelledby="choose-country">
      <Container className="pt-7 pb-8">
        <SectionLabel id="choose-country">{t.chooseCountry}</SectionLabel>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-px overflow-hidden rounded-lg bg-tile sm:-mx-[22px]">
          {countries.map((c) => (
            <li key={c.code} className="bg-white px-[22px] py-5">
              <Link
                href={href(c)}
                className="mb-2 flex items-center gap-[9px] text-ink hover:text-ink hover:opacity-70"
              >
                <Flag code={c.code} />
                <span className="text-[20px] leading-[1.2] font-semibold">{c.name}</span>
              </Link>
              <div className="text-[12px] leading-normal text-muted">
                <Dots
                  parts={[
                    c.figures.total > 0 ? recordTally(site, c.figures).promises : '',
                    c.officials === 0
                      ? ''
                      : c.officials === 1
                        ? t.officialOne
                        : fill(t.officialMany, { n: String(c.officials) }),
                  ]}
                />
              </div>
              {c.figures.form === 'counts' && c.figures.total > 0 && (
                <div className="mt-3.5 text-[11px] leading-normal text-muted">{t.tooFew}</div>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

/**
 * Other tools from PesaCheck, as the redesign's link tiles. Each leaves the
 * site, and says so.
 */
export function SisterTools({ site, tools }: { site: SiteInfo; tools: readonly SisterTool[] }) {
  const t = site.strings
  return (
    <section aria-labelledby="sister-tools">
      <Container className="pt-7 pb-8">
        <SectionLabel id="sister-tools">{t.otherTools}</SectionLabel>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-px overflow-hidden rounded-lg bg-tile sm:-mx-[22px]">
          {tools.map((tool) => (
            <li key={tool.url} className="bg-white px-[22px] py-5">
              <a
                href={tool.url}
                rel="noopener"
                className="mb-2 flex items-baseline gap-[9px] text-ink hover:text-ink hover:opacity-70"
              >
                <span className="text-[20px] leading-[1.2] font-semibold">{tool.name}</span>
                <span aria-hidden="true" className="text-[14px] text-muted">
                  ↗
                </span>
                <span className="sr-only">({t.leavesSite})</span>
              </a>
              {tool.description && (
                <p className="text-[12px] leading-normal text-muted">{tool.description}</p>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
