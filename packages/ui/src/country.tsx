import type { ActorSummary, ClaimSummary, Country, SiteInfo } from '@promisetracker/contract'
import type { ReactNode } from 'react'

import { Container } from './Container'
import { cn } from './cn'
import { Flag } from './Flag'
import { fill } from './fill'
import { longDate, pct } from './format'
import { OfficialFeature } from './OfficialFeature'
import { OfficialRow, PartyRow, PastRow } from './OfficialRow'
import { HeroStats, Photo } from './Photo'
import { PromiseRow } from './PromiseRow'
import { localePath } from './paths'
import { keptCount, recordTally } from './rows'
import { ArrowLink, SectionLabel } from './Text'

/** "3" in the counts form, "58%" above the threshold (section 10.4). */
export const keptFigure = (site: SiteInfo, figures: Country['figures']): string =>
  figures.form === 'percentages'
    ? `${pct(keptCount(site, figures), figures.total)}%`
    : String(keptCount(site, figures))

/**
 * The country's photo-led hero. Below the threshold the figures give way to
 * a one-line tally, as on the redesign's day-one pages.
 */
export function CountryHero({ site, country }: { site: SiteInfo; country: Country }) {
  const t = site.strings
  const thin = country.figures.form === 'counts'
  const reviewed = country.lastReviewedAt && longDate(country.lastReviewedAt, site.locale)
  const meta = [
    country.figures.total > 0 ? recordTally(site, country.figures).promises : '',
    country.officials === 0
      ? ''
      : country.officials === 1
        ? t.officialOne
        : fill(t.officialMany, { n: String(country.officials) }),
    reviewed ? fill(t.homeReviewed, { date: reviewed }) : '',
  ].filter(Boolean)
  const lede = [
    country.about,
    !thin && reviewed ? fill(t.countryLastReviewed, { date: reviewed }) : null,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <section className="relative isolate flex min-h-[460px] items-end overflow-hidden bg-ink text-white">
      {country.image && (
        <Photo
          image={{ ...country.image, alt: '' }}
          priority
          sizes="100vw"
          className="absolute! inset-0 -z-20"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,14,18,.2)_0%,rgba(12,14,18,.38)_42%,rgba(12,14,18,.9)_100%)]"
      />
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-end gap-x-16 gap-y-7 pt-16 pb-10">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <Flag code={country.code} size={40} ring="light" />
            <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-.028em] text-balance text-white sm:text-[64px]">
              {country.name}
            </h1>
          </div>
          {thin && meta.length > 0 && (
            <div className="mt-4 text-[10.5px] leading-[1.6] font-medium tracking-[.1em] text-line-2 uppercase">
              {meta.join('  ·  ')}
            </div>
          )}
          {lede && (
            <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] whitespace-pre-line text-line-2">
              {lede}
            </p>
          )}
        </div>
        {!thin && (
          <HeroStats
            stats={[
              { value: String(country.figures.total), label: t.statPromises },
              { value: String(country.officials), label: t.statOfficials },
              { value: keptFigure(site, country.figures), label: t.statKept },
            ]}
          />
        )}
      </Container>
    </section>
  )
}

/**
 * In focus on the country page (section 10.6): the officials an editor
 * picked, each with a few of their claims as on the day-one layout, then the
 * claims they picked.
 */
export function CountryInFocus({
  site,
  country,
  people = [],
  claims,
}: {
  site: SiteInfo
  country: Pick<Country, 'code' | 'name'>
  people?: ReadonlyArray<{ actor: ActorSummary; claims: readonly ClaimSummary[] }>
  claims: readonly ClaimSummary[]
}) {
  if (people.length + claims.length === 0) return null
  return (
    <section aria-labelledby="in-focus">
      <Container className="pt-9 pb-[60px]">
        <SectionLabel id="in-focus" className="mb-4">
          {site.strings.inFocus} · {site.strings.chosenByEditor}
        </SectionLabel>
        {people.length > 0 && (
          <div className="grid gap-16">
            {people.map(({ actor, claims: theirs }) => (
              <OfficialFeature
                key={actor.slug}
                site={site}
                code={country.code}
                actor={actor}
                claims={theirs}
                countryName={country.name}
              />
            ))}
          </div>
        )}
        {claims.length > 0 && (
          <div
            className={cn(
              'grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-x-14 gap-y-10',
              people.length > 0 && 'mt-16',
            )}
          >
            {claims.map((claim) => (
              <PromiseRow key={claim.slug} site={site} claim={claim} />
            ))}
          </div>
        )}
      </Container>
    </section>
  )
}

/**
 * The day-one layout: each official with claims gets the whole width, with a
 * few of their claims (the redesign's thin country page).
 */
export function CountryFeature({
  site,
  country,
  people,
}: {
  site: SiteInfo
  country: Country
  people: ReadonlyArray<{ actor: ActorSummary; claims: readonly ClaimSummary[] }>
}) {
  const t = site.strings
  if (people.length === 0) return null
  return (
    <section aria-labelledby="officials-tracked">
      <Container className="pt-7 pb-8">
        <SectionLabel id="officials-tracked">
          {people.length === 1 ? t.countryTrackingOne : t.countryTrackingMany}
        </SectionLabel>
        <div className="grid gap-16">
          {people.map(({ actor, claims }) => (
            <OfficialFeature
              key={actor.slug}
              site={site}
              code={country.code}
              actor={actor}
              claims={claims}
              countryName={country.name}
            />
          ))}
        </div>
      </Container>
    </section>
  )
}

/** The country snapshot, on a grey band when the record is full. */
export function CountrySnapshot({ country, children }: { country: Country; children: ReactNode }) {
  if (country.figures.total === 0) return null
  return (
    <section
      aria-labelledby="snapshot"
      className={country.figures.form === 'counts' ? '' : 'bg-surface'}
    >
      <Container className="pt-7 pb-8">{children}</Container>
    </section>
  )
}

/**
 * Who is delivering, Officials and Past administrations (section 10.3), as
 * the redesign's one band of rows: the officials in office and the parties
 * with claims of their own, the link to every official, then past
 * administrations. Each part follows its own rule, which the page decides.
 * Without the officials it is titled Past administrations.
 */
export function WhoIsDelivering({
  site,
  country,
  current,
  past,
  delivering,
  allOfficials,
}: {
  site: SiteInfo
  country: Country
  /** Officials in office, when Who is delivering shows. */
  current: readonly ActorSummary[]
  /** Past office holders, when Past administrations shows. */
  past: readonly ActorSummary[]
  delivering: boolean
  /** Whether Officials shows: the link to every official. */
  allOfficials: boolean
}) {
  const t = site.strings
  const officials = delivering ? current : []
  const parties = delivering ? country.parties : []
  if (officials.length + parties.length + past.length === 0 && !allOfficials) return null
  return (
    <section aria-labelledby="who-is-delivering">
      <Container className="pt-7 pb-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
          <SectionLabel id="who-is-delivering" className="mb-0">
            {delivering || past.length === 0 ? t.whoIsDelivering : t.pastAdministrations}
          </SectionLabel>
          {allOfficials && (
            <ArrowLink href={localePath(site.locale, `/${country.code}/officials`)}>
              {fill(t.countryAllOfficials, { n: String(country.counts.currentHolders) })}
            </ArrowLink>
          )}
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-x-14 gap-y-10">
          {officials.map((actor) => (
            <OfficialRow
              key={actor.slug}
              site={site}
              code={country.code}
              actor={actor}
              countryName={country.name}
            />
          ))}
          {parties.map((party) => (
            <PartyRow key={party.party.slug} site={site} party={party} countryName={country.name} />
          ))}
          {past.map((actor) => (
            <PastRow
              key={actor.slug}
              site={site}
              code={country.code}
              actor={actor}
              countryName={country.name}
            />
          ))}
        </div>
      </Container>
    </section>
  )
}
