import type {
  ClaimSummary,
  CountrySummary,
  Figures,
  Image,
  SiteInfo,
} from '@promisetracker/contract'
import Link from 'next/link'
import { Container } from './Container'
import { scalesOf } from './claims'
import { keptFigure } from './country'
import { Flag } from './Flag'
import { HeroKicker, HeroLede, HeroStats, HeroTitle, Photo, PhotoHero } from './Photo'
import { PromiseTable } from './PromiseTable'
import { localePath } from './paths'
import { TierBar } from './ratings'
import { promiseTableLabels, recordTally, toRowData } from './rows'
import { SectionLabel } from './Text'

export type SubjectCountry = { country: CountrySummary; figures: Figures }

/** One country's figures on a subject, as a card with its photograph. */
function CountryCard({ site, country, figures }: SubjectCountry & { site: SiteInfo }) {
  const part = scalesOf(site, figures)[0]
  const tally = recordTally(site, figures)
  return (
    <Link
      href={localePath(site.locale, `/${country.code}`)}
      className="flex flex-col overflow-hidden rounded-[10px] border border-line-2 bg-white text-ink hover:text-ink hover:opacity-85"
    >
      <Photo
        image={country.image && { ...country.image, alt: '' }}
        sizes="(min-width: 1120px) 250px, 50vw"
        className="aspect-[3/2]"
      />
      <div className="grid gap-2 px-[18px] pt-4 pb-[18px]">
        <div className="flex items-center gap-2 text-[18px] leading-[1.25] font-semibold">
          <Flag code={country.code} size={18} />
          {country.name}
        </div>
        {part && figures.form === 'percentages' && (
          <TierBar
            scale={part.scale}
            counts={part.figures.byRating}
            className="mt-1 h-2 gap-[3px] rounded-[4px]"
          />
        )}
        <div className="flex justify-between text-[12.5px] leading-[1.4] text-ink-2">
          <span>{tally.promises}</span>
          <span className="font-semibold text-ink">{tally.kept}</span>
        </div>
      </div>
    </Link>
  )
}

/**
 * A topic's or a theme's page (section 10.2): the photo hero with its
 * figures, the figures by country, and every claim on the subject in the
 * filterable table.
 */
export function TopicView({
  site,
  kicker,
  title,
  lede,
  image,
  figures,
  byCountry,
  claims,
  claimsTitle,
  countryNames,
}: {
  site: SiteInfo
  kicker: string
  title: string
  lede: string
  image: Image | null
  /** Every claim on the subject, combined. */
  figures: Figures
  byCountry: readonly SubjectCountry[]
  claims: readonly ClaimSummary[]
  claimsTitle: string
  /** Country names by code, for the table's country column and filter. */
  countryNames: Readonly<Record<string, string>>
}) {
  const t = site.strings
  return (
    <>
      <PhotoHero
        image={image}
        aside={
          <HeroStats
            stats={[
              { value: String(figures.total), label: t.statPromises },
              { value: String(byCountry.length), label: t.statCountries },
              {
                value: figures.total > 0 ? keptFigure(site, figures) : '—',
                label: t.statKept,
              },
            ]}
          />
        }
      >
        <HeroKicker>{kicker}</HeroKicker>
        <HeroTitle>{title}</HeroTitle>
        {lede && <HeroLede>{lede}</HeroLede>}
      </PhotoHero>

      {byCountry.length > 0 && (
        <section aria-labelledby="by-country">
          <Container className="pt-11 pb-8">
            <SectionLabel id="by-country">{t.figuresByCountry}</SectionLabel>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-4">
              {byCountry.map((c) => (
                <CountryCard key={c.country.code} site={site} {...c} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {claims.length > 0 && (
        <section aria-labelledby="subject-promises">
          <Container className="pt-7 pb-8">
            <div className="mb-[18px] flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
              <SectionLabel id="subject-promises" className="mb-0">
                {claimsTitle}
              </SectionLabel>
              <span className="rounded-full bg-surface px-[9px] py-[5px] text-[11px] leading-none font-semibold tracking-[.04em]">
                {figures.total}
              </span>
            </div>
            <PromiseTable
              rows={claims.map((claim) =>
                toRowData(site, claim, {
                  countryName: countryNames[claim.country] ?? claim.country.toUpperCase(),
                }),
              )}
              labels={promiseTableLabels(site)}
              column="place"
              filters={byCountry.length > 1 ? ['country', 'rating'] : ['rating']}
            />
          </Container>
        </section>
      )}
    </>
  )
}

/** Figures added together, in the counts form unless every part is in percentages. */
export function sumFigures(parts: readonly Figures[]): Figures {
  const byRating: Record<string, number> = {}
  const byTier: Record<string, number> = {}
  for (const part of parts) {
    for (const [k, v] of Object.entries(part.byRating)) byRating[k] = (byRating[k] ?? 0) + v
    for (const [k, v] of Object.entries(part.byTier)) byTier[k] = (byTier[k] ?? 0) + v
  }
  return {
    total: parts.reduce((sum, part) => sum + part.total, 0),
    form:
      parts.length > 0 && parts.every((p) => p.form === 'percentages') ? 'percentages' : 'counts',
    byRating,
    byTier,
  }
}

/** Figures counted from a list of claims, in the form given. */
export function figuresOf(claims: readonly ClaimSummary[], form: Figures['form']): Figures {
  const byRating: Record<string, number> = {}
  const byTier: Record<string, number> = {}
  for (const claim of claims) {
    if (!claim.rating) continue
    byRating[claim.rating.slug] = (byRating[claim.rating.slug] ?? 0) + 1
    byTier[claim.rating.tier] = (byTier[claim.rating.tier] ?? 0) + 1
  }
  return { total: claims.length, form, byRating, byTier }
}
