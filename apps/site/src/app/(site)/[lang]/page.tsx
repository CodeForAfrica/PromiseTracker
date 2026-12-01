import {
  CountryPicker,
  chooseCountry,
  Explainer,
  FeaturedPromise,
  HomeHero,
  InFocus,
  inFocusRule,
  listRule,
  localePath,
  METHODOLOGY_PATH,
  RatingsExplainer,
  SisterTools,
  SiteFooter,
  SkipLink,
  searchExamples,
  shows,
} from '@promisetracker/ui'

import type { Metadata } from 'next'

import { findSite, getClaim, getOverview, getPage, getTheme, LOGO, loadShell } from '@/data'
import { available, focusPeople, focusPlace } from '@/picks'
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

/**
 * The homepage (section 10.2): what this is, a real claim, In focus, how a
 * rating is decided with what we have tracked, choose a country, other tools,
 * and the partners in the footer. Each section shows only with something to
 * show, and an editor can force any of them on or off (section 10.3). The
 * live reader counter is gone (D28).
 */
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const { site, countries } = await loadShell(lang)
  const forced = site.sections
  const { featuredClaim, inFocus } = site.picks
  const [claim, theme, place, overview, methodology] = await Promise.all([
    featuredClaim && forced['home.featured-claim'] !== 'off'
      ? available(getClaim(lang, featuredClaim.country, featuredClaim.slug))
      : null,
    inFocus && forced['home.in-focus'] !== 'off' ? available(getTheme(lang, inFocus)) : null,
    focusPlace(lang, site, countries),
    getOverview(lang),
    available(getPage(lang, METHODOLOGY_PATH)),
  ])
  const countryNames = Object.fromEntries(countries.map((c) => [c.code, c.name]))
  const countryView = chooseCountry(forced, countries.length)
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
      ? theme
      : null
  const people = focus ? await focusPeople(lang, focus.claims) : []
  const tracked = shows('home.tracked', forced, listRule(overview.figures.total))
  return (
    <>
      <SkipLink label={site.strings.skipToContent} />
      <HomeHero
        site={site}
        countries={countries}
        logo={LOGO}
        examples={searchExamples({ place, people, claim })}
      />
      <Explainer site={site} />
      <main id="main">
        {claim && shows('home.featured-claim', forced, listRule(1)) && (
          <FeaturedPromise
            site={site}
            claim={claim}
            countryName={countryNames[claim.country] ?? claim.country.toUpperCase()}
          />
        )}
        {focus && (
          <InFocus
            site={site}
            theme={focus}
            people={people}
            place={place}
            countryNames={countryNames}
          />
        )}
        {shows('home.how-ratings-work', forced, listRule(site.ratingScales.length)) && (
          <RatingsExplainer
            site={site}
            overview={tracked ? overview : null}
            methodology={methodology ? localePath(lang, `/${methodology.path}`) : null}
          />
        )}
        {countryView && (
          <CountryPicker site={site} countries={countries} asList={countryView === 'list'} />
        )}
        {shows('home.sister-tools', forced, listRule(site.sisterTools.length)) && (
          <SisterTools site={site} tools={site.sisterTools} />
        )}
      </main>
      <SiteFooter
        site={site}
        logo={LOGO}
        partners={shows('home.partners', forced, listRule(site.partners.length))}
      />
    </>
  )
}
