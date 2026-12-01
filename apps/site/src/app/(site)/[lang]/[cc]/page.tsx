import type { ActorSummary, Country, SiteInfo } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  CountryFeature,
  CountryHero,
  CountryInFocus,
  CountrySnapshot,
  listRule,
  NotAvailableNotice,
  PageShell,
  pastRule,
  peopleRule,
  Snapshot,
  shows,
  WhoIsDelivering,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import { findSite, getActors, getClaims, getCountry, LOGO, loadShell, orNotFound } from '@/data'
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

/** How many officials Who is delivering lists before "All N officials". */
const ROWS = 4
/** How many officials the day-one layout features, and how many claims each. */
const FEATURED = 3
const FEATURED_CLAIMS = 4

/**
 * The page's sections, each shown only when its rule in section 10.3 is met,
 * or an editor forced it. In focus is what an editor picked: the officials,
 * each with a few of their claims, then the claims. Without picks, below the
 * threshold or with one office holder, the page leads with the officials who
 * have claims, as the redesign's day-one layout does.
 */
async function Sections({ site, country }: { site: SiteInfo; country: Country }) {
  const { currentHolders, pastTerms } = country.counts
  const lang = site.locale
  const code = country.code
  const t = site.strings
  const forced = site.sections
  const picks = country.picks
  const inFocus = shows(
    'country.in-focus',
    forced,
    listRule(picks.actors.length + picks.claims.length),
  )
  const delivering = shows('country.who-is-delivering', forced, peopleRule(currentHolders))
  const allOfficials = shows('country.officials', forced, peopleRule(currentHolders))
  const former = shows('country.past-administrations', forced, pastRule(pastTerms))
  const lead = !inFocus && (country.figures.form === 'counts' || currentHolders === 1)
  const [byOffice, byClaims, past] = await Promise.all([
    currentHolders > 0
      ? orNotFound(
          getActors(lang, code, { stage: 'current', sort: 'office', limit: ROWS + FEATURED }),
        )
      : null,
    lead && currentHolders > 1
      ? orNotFound(getActors(lang, code, { stage: 'current', sort: 'claims', limit: FEATURED }))
      : null,
    former ? orNotFound(getActors(lang, code, { stage: 'past', limit: 6 })) : null,
  ])
  const featured: ActorSummary[] = inFocus
    ? picks.actors
    : !lead
      ? []
      : currentHolders === 1
        ? (byOffice?.items.slice(0, 1) ?? [])
        : (byClaims?.items.filter((actor) => actor.record.total > 0) ?? [])
  const people = await Promise.all(
    featured.map(async (actor) => ({
      actor,
      claims:
        actor.record.total > 0
          ? (
              await orNotFound(
                getClaims(lang, code, {
                  actor: actor.slug,
                  sort: 'recent',
                  limit: FEATURED_CLAIMS,
                }),
              )
            ).items
          : [],
    })),
  )
  const shown = new Set(featured.map((actor) => actor.slug))
  const current = (byOffice?.items ?? []).filter((actor) => !shown.has(actor.slug)).slice(0, ROWS)
  return (
    <>
      {inFocus ? (
        <CountryInFocus
          site={site}
          country={country}
          people={people}
          // A picked claim already shown under its official is not listed twice.
          claims={picks.claims.filter(
            (claim) => !people.some((p) => p.claims.some((c) => c.slug === claim.slug)),
          )}
        />
      ) : (
        <CountryFeature site={site} country={country} people={people} />
      )}
      {shows('country.snapshot', forced, listRule(country.figures.total)) && (
        <CountrySnapshot country={country}>
          <Snapshot site={site} figures={country.figures} title={t.countrySnapshot} id="snapshot" />
        </CountrySnapshot>
      )}
      <WhoIsDelivering
        site={site}
        country={country}
        current={current}
        past={past?.items ?? []}
        delivering={delivering}
        allOfficials={allOfficials}
      />
    </>
  )
}

/**
 * A country's page (section 10.2): the hero, In focus or the officials being
 * tracked, the snapshot, and who is delivering, with parties and past
 * administrations. Any other first segment is an editor page.
 */
export default async function CountryPage({ params }: Props) {
  const { lang, cc } = await params
  // A first segment that is not a country is an editor page (section 11.2).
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

  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      <CountryHero site={shell.site} country={country} />
      <Sections site={shell.site} country={country} />
    </PageShell>
  )
}
