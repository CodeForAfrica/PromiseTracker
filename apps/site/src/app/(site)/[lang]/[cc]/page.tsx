import type { Actor, Claim, Country, SiteInfo } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  ClaimRow,
  CountryBand,
  CountryHero,
  CountrySection,
  CountrySnapshot,
  Dots,
  fill,
  listRule,
  localePath,
  NotAvailableNotice,
  OfficeLinks,
  OfficialFeature,
  PageShell,
  PartyRow,
  PastRow,
  PersonRow,
  pastRule,
  peopleRule,
  RowGrid,
  shows,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import {
  findSite,
  getActor,
  getActors,
  getClaim,
  getClaims,
  getCountry,
  getOffices,
  LOGO,
  loadShell,
  orNotFound,
  orNull,
} from '@/data'
import { EditorPage, editorPageMetadata, isCountrySegment } from '@/editorPage'
import { alternates } from '@/seo'

type Props = { params: Promise<{ lang: string; cc: string }> }

/**
 * No pages are built ahead of time, so the build never needs the database.
 * Each page is rendered on its first visit and cached until a change
 * refreshes its tags (section 17).
 */
export function generateStaticParams(): never[] {
  return []
}

const loadCountry = (lang: string, cc: string) => orNotFound(getCountry(lang, cc))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc } = await params
  if (!isCountrySegment(cc)) return editorPageMetadata(lang, cc)
  const site = await findSite(lang)
  if (!site) return {}
  const country = await loadCountry(lang, cc)
  return isNotAvailable(country)
    ? {}
    : { title: country.name, alternates: alternates(site, `/${country.code}`) }
}

/** Reads actors in full, leaving out any that fail or are not published in this language. */
async function actorsOf(lang: string, code: string, slugs: readonly string[]): Promise<Actor[]> {
  const found = await Promise.all(slugs.map((slug) => orNull(getActor(lang, code, slug))))
  return found.filter((a): a is Actor => a !== null && !isNotAvailable(a))
}

/** Reads claims in full, for their photographs, seats and evidence. */
async function claimsOf(lang: string, code: string, slugs: readonly string[]): Promise<Claim[]> {
  const found = await Promise.all(slugs.map((slug) => orNull(getClaim(lang, code, slug))))
  return found.filter((c): c is Claim => c !== null && !isNotAvailable(c))
}

/**
 * The sections about the people in office, each shown only when its rule in
 * section 10.3 is met: who is delivering, with the parties and past
 * administrations in the same rows as the redesign draws them, then the
 * offices. With one office holder, the page leads with them instead, before
 * the snapshot, as the redesign's thin layout does.
 */
async function PeopleSections({
  site,
  country,
  snapshot,
}: {
  site: SiteInfo
  country: Country
  /** The snapshot, which follows the one office holder when the page leads with them. */
  snapshot: ReactNode
}) {
  const { currentHolders, pastTerms } = country.counts
  const lang = site.locale
  const code = country.code
  const t = site.strings
  const forced = site.sections
  const delivering = shows('country.who-is-delivering', forced, peopleRule(currentHolders))
  const officials = shows('country.officials', forced, peopleRule(currentHolders))
  const former = shows('country.past-administrations', forced, pastRule(pastTerms))
  const [leaders, offices, past, parties] = await Promise.all([
    currentHolders > 0
      ? orNotFound(getActors(lang, code, { stage: 'current', sort: 'office', limit: 4 }))
      : null,
    officials ? orNotFound(getOffices(lang, code)) : null,
    former ? orNotFound(getActors(lang, code, { stage: 'past', limit: 6 })) : null,
    orNull(getActors(lang, code, { kind: 'party', limit: 4 })),
  ])
  const feature = !delivering && currentHolders === 1 ? leaders?.items[0] : undefined
  const [people, formerPeople, partyRecords, featured, featuredClaims] = await Promise.all([
    delivering && leaders
      ? actorsOf(
          lang,
          code,
          leaders.items.map((a) => a.slug),
        )
      : [],
    past
      ? actorsOf(
          lang,
          code,
          past.items.map((a) => a.slug),
        )
      : [],
    parties
      ? actorsOf(
          lang,
          code,
          parties.items.map((a) => a.slug),
        )
      : [],
    feature ? actorsOf(lang, code, [feature.slug]) : [],
    feature
      ? orNull(getClaims(lang, code, { actor: feature.slug, limit: 3 })).then((list) =>
          list
            ? claimsOf(
                lang,
                code,
                list.items.map((c) => c.slug),
              )
            : [],
        )
      : [],
  ])
  const [one] = featured
  const shownParties = partyRecords.filter((p) => p.record.total > 0)
  const rows = [
    ...people.map((actor) => <PersonRow key={actor.slug} site={site} code={code} actor={actor} />),
    ...shownParties.map((party) => (
      <PartyRow key={party.slug} site={site} code={code} countryName={country.name} party={party} />
    )),
    ...formerPeople.map((actor) => (
      <PastRow key={actor.slug} site={site} code={code} actor={actor} />
    )),
  ]
  return (
    <>
      {/* With one office holder, the page leads with them (section 10.3). */}
      {one && (
        <CountryBand id="tracking" title={t.trackingOne}>
          <OfficialFeature site={site} code={code} actor={one} claims={featuredClaims} />
        </CountryBand>
      )}
      {snapshot}
      {(delivering || (one ? false : rows.length > 0)) && rows.length > 0 && (
        <CountryBand
          id="who-is-delivering"
          title={delivering ? t.whoIsDelivering : t.pastAdministrations}
          more={
            delivering
              ? {
                  href: localePath(lang, `/${code}/officials`),
                  label: fill(t.allOfficials, { n: String(currentHolders) }),
                }
              : undefined
          }
        >
          <RowGrid>{rows}</RowGrid>
        </CountryBand>
      )}
      {one && rows.length > 0 && (
        <CountryBand id="past-administrations" title={t.pastAdministrations}>
          <RowGrid>{rows}</RowGrid>
        </CountryBand>
      )}
      {officials && offices && (
        <CountrySection
          id="officials"
          title={t.officials}
          more={{ href: localePath(lang, `/${code}/officials`), label: t.seeAllOfficials }}
        >
          <OfficeLinks site={site} code={code} offices={offices.items} />
        </CountrySection>
      )}
    </>
  )
}

/**
 * A country's page (section 10.2): the country, In focus, the snapshot, then
 * the people in office and those who held office before. Any other first
 * segment is an editor page.
 */
export default async function CountryPage({ params }: Props) {
  const { lang, cc } = await params
  if (!isCountrySegment(cc)) return <EditorPage lang={lang} path={cc} />
  const shell = await loadShell(lang)
  const country = await loadCountry(lang, cc)

  if (isNotAvailable(country)) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <NotAvailableNotice site={shell.site} notAvailable={country} path={`/${cc}`} />
      </PageShell>
    )
  }

  const { site } = shell
  const forced = site.sections
  const { actors: pickedActors, claims: pickedClaims } = country.picks
  const showFocus = shows(
    'country.in-focus',
    forced,
    listRule(pickedActors.length + pickedClaims.length),
  )
  // The snapshot is the figures of every published claim in the country.
  const [{ figures }, focusActors, focusClaims] = await Promise.all([
    orNotFound(getClaims(lang, country.code, { limit: 1 })),
    showFocus
      ? actorsOf(
          lang,
          country.code,
          pickedActors.map((a) => a.slug),
        )
      : [],
    showFocus
      ? claimsOf(
          lang,
          country.code,
          pickedClaims.map((c) => c.slug),
        )
      : [],
  ])
  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      <CountryHero site={site} country={country} figures={figures} />
      {showFocus && focusActors.length + focusClaims.length > 0 && (
        <CountryBand
          id="country-in-focus"
          title={<Dots parts={[site.strings.inFocus, site.strings.chosenByEditor]} />}
          tight
        >
          <RowGrid>
            {focusActors.map((actor) => (
              <PersonRow key={actor.slug} site={site} code={country.code} actor={actor} />
            ))}
            {focusClaims.map((claim) => (
              <ClaimRow key={claim.slug} site={site} claim={claim} />
            ))}
          </RowGrid>
        </CountryBand>
      )}
      <PeopleSections
        site={site}
        country={country}
        snapshot={
          shows('country.snapshot', forced, listRule(figures.total)) && (
            <CountrySnapshot site={site} figures={figures} />
          )
        }
      />
    </PageShell>
  )
}
