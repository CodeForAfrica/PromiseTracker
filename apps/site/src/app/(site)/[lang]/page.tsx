import type { Actor, Area } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import type { CountryTally } from '@promisetracker/ui'
import {
  CountryPicker,
  chooseCountry,
  Explainer,
  FeaturedClaim,
  HomeHero,
  HowRatingsWork,
  InFocus,
  inFocusRule,
  listRule,
  localePath,
  onFirstScale,
  SisterTools,
  SiteFooter,
  SiteHeader,
  SkipLink,
  shows,
  Tracked,
} from '@promisetracker/ui'

import type { Metadata } from 'next'

import {
  findSite,
  getActor,
  getArea,
  getClaim,
  getClaims,
  getCountry,
  getOverview,
  getPage,
  getTheme,
  LOGO,
  loadShell,
  orNull,
} from '@/data'
import { alternates } from '@/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>
}): Promise<Metadata> {
  const { lang } = await params
  const site = await findSite(lang)
  return site ? { alternates: alternates(site, '/') } : {}
}

/** A read that may name something since unpublished, or never published in this language. */
const available = async <T,>(read: Promise<T>): Promise<Exclude<T, { error: string }> | null> => {
  const found = await orNull(read)
  return found && !isNotAvailable(found) ? (found as Exclude<T, { error: string }>) : null
}

/** The people who answer for a place, its own and inner seats before the national ones. */
const answeringFor = (area: Area): string[] => {
  const local = area.representatives.filter((seat) => seat.area)
  const national = area.representatives.filter((seat) => !seat.area)
  return [...new Set([...local, ...national].flatMap((seat) => seat.holders.map((h) => h.slug)))]
}

/** How much each country holds, for Choose a country. A country that fails to load gets no line. */
async function tallies(lang: string, codes: readonly string[]) {
  const entries = await Promise.all(
    codes.map(async (code): Promise<[string, CountryTally] | null> => {
      const [country, claims] = await Promise.all([
        orNull(getCountry(lang, code)),
        orNull(getClaims(lang, code, { limit: 1 })),
      ])
      if (!country || isNotAvailable(country) || !claims) return null
      return [
        code,
        {
          claims: claims.total,
          officials: country.counts.currentHolders,
          thin: claims.figures.form === 'counts',
        },
      ]
    }),
  )
  return Object.fromEntries(entries.filter((e) => e !== null))
}

/**
 * The homepage (section 10.2): what this is, a real claim, In focus, how a
 * rating is decided with what we have tracked, choose a country, who we work
 * with and other tools. Each section shows only with something to show, and
 * an editor can force any of them on or off (section 10.3). The live reader
 * counter is gone (D28).
 */
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const shell = await loadShell(lang)
  const { site, countries } = shell
  const forced = site.sections
  const { featuredClaim, inFocus, featuredArea } = site.picks
  const countryName = (code: string) => countries.find((c) => c.code === code)?.name
  const countryView = chooseCountry(forced, countries.length)
  const [claim, theme, area, overview, methodology, counts] = await Promise.all([
    featuredClaim && forced['home.featured-claim'] !== 'off'
      ? available(getClaim(lang, featuredClaim.country, featuredClaim.slug))
      : null,
    inFocus && forced['home.in-focus'] !== 'off' ? available(getTheme(lang, inFocus)) : null,
    featuredArea ? available(getArea(lang, featuredArea.country, featuredArea.slug)) : null,
    getOverview(lang),
    available(getPage(lang, 'methodology')),
    countryView === 'list'
      ? tallies(
          lang,
          countries.map((c) => c.code),
        )
      : {},
  ])
  const focus =
    theme &&
    shows(
      'home.in-focus',
      forced,
      inFocusRule({
        countries: theme.countries.length,
        claims: theme.claims.length,
        siteCountries: countries.length,
      }),
    )
  // The cards show each claim's photograph and place, which only the claim itself carries.
  const [focusClaims, people] = await Promise.all([
    focus && theme
      ? Promise.all(
          theme.claims.slice(0, 4).map(async (summary) => {
            const full = await available(getClaim(lang, summary.country, summary.slug))
            const where = full ? (full.area ?? full.seat?.area ?? null) : null
            const place = [where?.name, countryName(summary.country)].filter(Boolean).join(', ')
            return { claim: summary, image: full?.image ?? null, place: place || null }
          }),
        )
      : [],
    focus && area && featuredArea
      ? Promise.all(
          // Everyone who answers for the place, as search lists them (section 7.11): the
          // place's own seats and those inside it first, then the national ones. Read in
          // full for their records, which the place card adds up. Capped, so a place with
          // many seats, such as a council, cannot flood one render.
          answeringFor(area)
            .slice(0, 12)
            .map((slug) => available(getActor(lang, featuredArea.country, slug))),
        ).then((all) => all.filter((a): a is Actor => a !== null))
      : [],
  ])
  const tracked = shows('home.tracked', forced, listRule(overview.figures.total))
  const ratingsShown = shows('home.how-ratings-work', forced, listRule(site.ratingScales.length))
  // The dark band draws the first scale only. With claims on other scales, What we have
  // tracked keeps its own section, which shows each scale.
  const merged = ratingsShown && onFirstScale(site, overview.figures)
  const examples = [
    ...new Set(
      [area?.name, claim?.actor.name, claim?.topic?.name].filter((e): e is string => Boolean(e)),
    ),
  ]
  return (
    <>
      <SkipLink label={site.strings.skipToContent} />
      <div className="relative">
        <SiteHeader site={site} countries={countries} logo={LOGO} overlay search={false} />
        <main id="main">
          <HomeHero
            {...shell}
            logo={LOGO}
            examples={examples}
            explainer={<Explainer site={site} />}
          />
          {claim && shows('home.featured-claim', forced, listRule(1)) && (
            <FeaturedClaim site={site} claim={claim} countryName={countryName(claim.country)} />
          )}
          {focus && theme && (
            <InFocus
              site={site}
              theme={theme}
              claims={focusClaims}
              place={
                area && featuredArea
                  ? {
                      country: featuredArea.country,
                      countryName: countryName(featuredArea.country),
                      area,
                      people,
                    }
                  : null
              }
            />
          )}
          {ratingsShown && (
            <HowRatingsWork
              site={site}
              methodology={methodology ? localePath(lang, `/${methodology.path}`) : null}
              overview={tracked && merged ? overview : null}
            />
          )}
          {tracked && !merged && <Tracked site={site} overview={overview} />}
          {countryView && (
            <CountryPicker
              site={site}
              // The countries with the most claims first, as the header offers them.
              countries={[...countries].sort((a, b) => b.claims - a.claims)}
              asList={countryView === 'list'}
              tallies={counts}
            />
          )}
          {shows('home.sister-tools', forced, listRule(site.sisterTools.length)) && (
            <SisterTools site={site} tools={site.sisterTools} />
          )}
        </main>
      </div>
      {/* Who we work with sits in the footer, as on every page, unless an editor turned it off. */}
      <SiteFooter
        site={site}
        logo={LOGO}
        partners={shows('home.partners', forced, listRule(site.partners.length))}
      />
    </>
  )
}
