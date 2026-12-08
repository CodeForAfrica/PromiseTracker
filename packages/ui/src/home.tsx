import type { CountrySummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { Container } from './Container'
import { Flag } from './Flag'
import { counted } from './fill'
import { localePath } from './paths'
import { RibbonGradient } from './RibbonGradient'
import { orderedRatings } from './ratings'
import { ribbonColours } from './ribbonShader'
import type { ShellData } from './SiteHeader'
import { Logo, NavLinks, SearchPill, SiteMenu } from './SiteHeader'
import { StickyBar } from './StickyBar'
import { SearchIcon, searchPath } from './search'
import { Dots, SectionLabel } from './Text'

const HERO_SEARCH = 'hero-search'

/** "Try Kibra, Achieng' Wekesa or housing", each a search. */
function SearchHint({ site, examples }: { site: SiteInfo; examples: readonly string[] }) {
  if (examples.length === 0) return null
  const [before, after = ''] = site.strings.searchTry.split('{examples}')
  const parts = new Intl.ListFormat(site.locale, { type: 'disjunction' }).formatToParts(examples)
  return (
    <p className="mt-2.5 text-[12px] leading-[1.6] text-muted">
      {before}
      {parts.map((part, i) =>
        part.type === 'element' ? (
          <Link
            // biome-ignore lint/suspicious/noArrayIndexKey: the parts are in a fixed order
            key={i}
            href={searchPath(site.locale, part.value)}
            className="text-muted hover:text-ink"
          >
            {part.value}
          </Link>
        ) : (
          part.value
        ),
      )}
      {after}
    </p>
  )
}

/**
 * What PromiseTracker is: the heading, a paragraph and the search box, over
 * the ribbon. It sits at the top of `<main>`, and the masthead, rendered
 * before it with `overlay`, lies over its first 74 pixels so the ribbon runs
 * behind both. A condensed bar takes over once the search box scrolls away.
 */
export function HomeHero({
  examples = [],
  explainer,
  ...shell
}: ShellData & {
  /** Names to suggest searching for, from the editor's picks. */
  examples?: readonly string[]
  /** The site's short explanation, under the masthead. */
  explainer?: ReactNode
}) {
  const { site } = shell
  const t = site.strings
  const [scale] = site.ratingScales
  const ribbon = scale ? ribbonColours(orderedRatings(scale).map((r) => r.colour)) : null
  return (
    <div className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(61deg,rgba(255,255,255,0)_60%,rgba(127,196,232,.55)_70%,rgba(27,79,216,.45)_77%,rgba(107,91,149,.45)_83%,rgba(201,59,44,.4)_89%,rgba(245,211,58,.15)_95%,rgba(255,255,255,0)_100%)] rtl:-scale-x-100"
      />
      {ribbon && <RibbonGradient colours={ribbon} />}
      {/* Room for the overlaid masthead. */}
      <div aria-hidden="true" className="h-[74px]" />
      {explainer}

      <StickyBar watchId={HERO_SEARCH} accent={ribbon}>
        {/* The bar runs edge to edge; its contents keep the redesign's wider band. */}
        <div className="mx-auto flex h-full max-w-[1366px] items-center gap-4 px-5 sm:gap-7 sm:px-10">
          <div className="flex-none">
            <Logo site={site} logo={shell.logo} height={24} />
          </div>
          <nav
            aria-label={t.countriesNav}
            // Not clipped, so the More menu can open below the bar, and never
            // squeezed: the search box shrinks instead.
            className="hidden flex-none items-stretch gap-5 self-stretch text-[11.5px] leading-none tracking-[.13em] whitespace-nowrap uppercase nav:flex"
          >
            <NavLinks site={site} countries={shell.countries} compact />
          </nav>
          <div className="ms-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <search className="hidden w-[384px] min-w-0 shrink nav:block">
              <form
                action={searchPath(site.locale)}
                className="flex h-10 items-center gap-2.5 rounded-full border border-line-2 bg-surface ps-4 pe-1 focus-within:border-ink"
              >
                <SearchIcon size={15} className="flex-none text-ink" />
                <label className="min-w-0 flex-1">
                  <span className="sr-only">{t.searchLabel}</span>
                  <input
                    name="q"
                    type="search"
                    placeholder={t.searchPlaceholder}
                    minLength={2}
                    maxLength={100}
                    required
                    className="w-full min-w-0 bg-transparent text-[14px] leading-none text-ink outline-none placeholder:text-muted"
                  />
                </label>
                <button
                  type="submit"
                  className="flex h-8 flex-none cursor-pointer items-center rounded-full bg-ink px-4 text-[11px] leading-none font-medium tracking-[.06em] text-white uppercase hover:opacity-85"
                >
                  {t.search}
                </button>
              </form>
            </search>
            {/* Below the nav breakpoint: the search page and the menu, which holds the language switch. */}
            <SearchPill site={site} className="nav:hidden" />
            {(shell.countries.length > 0 || site.navigation.length > 0) && <SiteMenu {...shell} />}
          </div>
        </div>
      </StickyBar>

      <section aria-labelledby="home-title" className="relative">
        <Container className="pt-11 pb-10">
          <h1
            id="home-title"
            className="mb-[26px] max-w-[26ch] text-[40px] leading-[1.06] font-semibold tracking-[-.03em] text-balance sm:text-[52px] lg:text-[64px]"
          >
            {t.headline} <span className="text-slate">{t.headlineTail}</span>
          </h1>
          <p className="max-w-[58ch] text-[16px] leading-[1.6] text-ink-2 sm:text-[18px]">
            {t.lede}
          </p>

          <search>
            <form
              id={HERO_SEARCH}
              action={searchPath(site.locale)}
              className="mt-7 flex max-w-[560px] items-stretch gap-2.5"
            >
              <label className="flex min-w-0 flex-1 items-center gap-[11px] rounded-full border border-ink bg-white py-3.5 ps-5 pe-4 focus-within:ring-2 focus-within:ring-ink/20">
                <SearchIcon className="flex-none text-ink" />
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
          <SearchHint site={site} examples={examples} />
        </Container>
      </section>
    </div>
  )
}

/** How much a country holds, for its line in Choose a country. */
export type CountryTally = {
  claims: number
  officials: number
  /** Below the threshold for percentages (section 10.4). */
  thin: boolean
}

/**
 * Choose a country (section 10.3). With one country it is a single link,
 * unless an editor forced the list on. With none it is left out.
 */
export function CountryPicker({
  site,
  countries,
  asList = countries.length > 1,
  tallies = {},
}: {
  site: SiteInfo
  countries: readonly CountrySummary[]
  asList?: boolean
  tallies?: Readonly<Record<string, CountryTally>>
}) {
  const t = site.strings
  const [only] = countries
  if (!only) return null
  if (!asList) {
    return (
      <section>
        <Container className="pt-7 pb-8">
          <Link
            href={localePath(site.locale, `/${only.code}`)}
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
          {countries.map((c) => {
            const tally = tallies[c.code]
            return (
              <li key={c.code} className="bg-white px-[22px] py-5">
                <Link
                  href={localePath(site.locale, `/${c.code}`)}
                  className="mb-2 flex items-center gap-[9px] text-ink hover:text-ink hover:opacity-70"
                >
                  <Flag code={c.code} />
                  <span className="text-[20px] leading-[1.2] font-semibold">{c.name}</span>
                </Link>
                {tally && (
                  <>
                    <p className="text-[12px] leading-normal text-muted">
                      <Dots
                        parts={[
                          tally.claims > 0
                            ? counted(tally.claims, t.claimCountOne, t.claimCount)
                            : null,
                          tally.officials > 0
                            ? counted(tally.officials, t.officialCountOne, t.officialCount)
                            : null,
                        ]}
                      />
                    </p>
                    {tally.thin && tally.claims > 0 && (
                      <p className="mt-3.5 text-[11px] leading-normal text-muted">
                        {t.tooFewForShare}
                      </p>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
