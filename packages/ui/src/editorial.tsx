import type {
  Actor,
  ActorSummary,
  Area,
  Article,
  ArticleSummary,
  Claim,
  ClaimSummary,
  Figures,
  Image,
  Overview,
  Page,
  PageSummary,
  Partner,
  SisterTool,
  SiteInfo,
  Theme,
} from '@promisetracker/contract'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { ActorGrid, actorPath, CountrySection } from './actors'
import { Container } from './Container'
import { ClaimList, CountryFigures, FiguresBlock, figureFormat, scalesOf } from './claims'
import { counted, fill } from './fill'
import { claimPath, localePath } from './paths'
import { orderedRatings, RatingChip, TierBar, tierCount } from './ratings'
import { Dots, Kicker, SectionLabel, Tag } from './Text'

/**
 * The editorial layer (sections 7.7 and 10.2): the homepage sections editors
 * choose, themes, articles and editor pages. Each component is handed only
 * what it shows, and whether it shows is decided by the page with the rules
 * in `sections.ts`.
 */

/** A theme's page: `/{lang}/themes/{theme}`. */
export const themePath = (locale: string, slug: string): string =>
  localePath(locale, `/themes/${slug}`)

/** An article's page: `/{lang}/{cc}/a/{article}`. */
export const articlePath = (locale: string, code: string, slug: string): string =>
  localePath(locale, `/${code}/a/${slug}`)

/** An editor page: `/{lang}/{page}`, or the sister site it leads to. */
export const pageHref = (locale: string, page: Pick<PageSummary, 'path' | 'link'>): string =>
  page.link ?? localePath(locale, `/${page.path}`)

export const longDate = (locale: string, day: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`))

const number = (locale: string, n: number): string => new Intl.NumberFormat(locale).format(n)

/**
 * Text an editor wrote, as the API sends it: HTML made from the rich-text
 * editor's structured content, never from markup anyone typed.
 */
export function RichText({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={[
        'max-w-[68ch] text-[17px] leading-[1.7] text-ink-2',
        '[&_a]:underline [&_a]:underline-offset-2',
        '[&_blockquote]:border-s-2 [&_blockquote]:border-line [&_blockquote]:ps-4',
        '[&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:text-[24px] [&_h2]:leading-[1.25] [&_h2]:font-semibold [&_h2]:text-ink',
        '[&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-[19px] [&_h3]:font-semibold [&_h3]:text-ink',
        '[&_li]:mb-1.5 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-5 [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:ps-6',
        className ?? '',
      ].join(' ')}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the API makes it from structured content, and checks link addresses
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

// Homepage

/** A photograph from the media store, cropped to the card. */
export function Photo({ image, className }: { image: Image; className?: string }) {
  return (
    // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
    <img
      src={image.url}
      alt=""
      loading="lazy"
      className={['block w-full bg-tile object-cover', className ?? ''].join(' ')}
    />
  )
}

/** A link with the redesign's trailing arrow, which turns round in right-to-left text. */
export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      className={[
        'text-[12.5px] leading-normal font-medium tracking-[.03em] text-link hover:opacity-70',
        className ?? '',
      ].join(' ')}
    >
      {children}{' '}
      <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
        →
      </span>
    </Link>
  )
}

/** "A real claim": the editor's pick, with its photograph, rating and where its evidence comes from. */
export function FeaturedClaim({
  site,
  claim,
  countryName,
}: {
  site: SiteInfo
  claim: Claim
  /** The claim's country, to say where it applies. */
  countryName?: string | undefined
}) {
  const t = site.strings
  const href = claimPath(site.locale, claim.country, claim.slug)
  const evidence = claim.evidence.slice(0, 4)
  const where = claim.area ?? claim.seat?.area ?? null
  const place = [where?.name, countryName].filter(Boolean).join(', ')
  const columns = claim.image
    ? 'lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)_minmax(0,.9fr)]'
    : 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'
  return (
    <section aria-labelledby="featured-claim" className="bg-rose">
      <Container className="pt-7 pb-8">
        <SectionLabel id="featured-claim">{t.realClaim}</SectionLabel>
        <div className={`grid items-start gap-10 ${columns}`}>
          {claim.image && <Photo image={claim.image} className="aspect-[3/2] rounded-lg" />}
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-[9px]">
              {claim.rating && <RatingChip rating={claim.rating} />}
              <Tag>
                <Dots parts={[claim.topic?.name, place || claim.actor.name]} />
              </Tag>
            </div>
            <h3 className="mb-4 text-[28px] leading-[1.1] font-semibold tracking-[-.025em] sm:text-[32px]">
              <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
                {claim.title}
              </Link>
            </h3>
            {claim.summary && (
              <p className="mb-[22px] max-w-[60ch] text-[15px] leading-[1.65] text-ink-2">
                {claim.summary}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-[22px]">
              <Link
                href={href}
                className="rounded-lg bg-ink px-5 py-3.5 text-[12px] leading-none font-medium tracking-[.06em] text-white uppercase hover:text-white hover:opacity-80"
              >
                {t.seeRecord}
              </Link>
              {claim.lastReviewedAt && (
                <span className="text-[11px] leading-[1.6] tracking-[.05em] text-muted uppercase">
                  {fill(t.sourcesReviewed, {
                    n: String(claim.evidence.length),
                    date: longDate(site.locale, claim.lastReviewedAt),
                  })}
                </span>
              )}
            </div>
          </div>
          {evidence.length > 0 && (
            <aside className="flex flex-col self-stretch rounded-lg bg-white/60 p-[22px]">
              <Kicker>{t.evidenceFrom}</Kicker>
              <ul className="mt-1.5 grid gap-4">
                {evidence.map((e) => (
                  <li key={e.id}>
                    <p className="text-[13px] leading-[1.45] font-medium">{e.title}</p>
                    {e.publisher && (
                      <p className="mt-0.5 text-[10.5px] leading-normal tracking-[.04em] text-muted uppercase">
                        {e.publisher}
                      </p>
                    )}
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

/** A claim in In focus, with the photograph and place its own page has. */
export type FocusClaim = {
  claim: ClaimSummary
  image: Image | null
  /** Where it applies, such as "Nairobi County, Kenya". */
  place: string | null
}

/** An image-led claim card: photograph, rating, title and place. */
function ClaimCard({ site, item }: { site: SiteInfo; item: FocusClaim }) {
  const { claim } = item
  return (
    <article>
      {item.image && <Photo image={item.image} className="mb-3.5 aspect-[3/2] rounded-lg" />}
      {claim.rating && <RatingChip rating={claim.rating} />}
      <h4 className="mt-[11px] mb-1.5 text-[17px] leading-[1.3] font-semibold tracking-[-.01em]">
        <Link
          href={claimPath(site.locale, claim.country, claim.slug)}
          className="text-ink hover:text-ink hover:opacity-70"
        >
          {claim.title}
        </Link>
      </h4>
      <Tag>{item.place ?? claim.actor.name}</Tag>
    </article>
  )
}

/** Whether every claim in a set of figures is rated on the site's first scale. */
export function onFirstScale(site: SiteInfo, figures: Figures): boolean {
  const [first] = site.ratingScales
  return scalesOf(site, figures).every((part) => part.scale.id === first?.id)
}

/** The scale most of the figures are on, and its counts. */
export function mainScale(site: SiteInfo, figures: Figures) {
  const [first] = scalesOf(site, figures).sort((a, b) => b.figures.total - a.figures.total)
  return first ?? null
}

/** "58% Promise kept": the share in the scale's first tier, written as the API says. */
export function firstTierShare(site: SiteInfo, figures: Figures) {
  const part = mainScale(site, figures)
  const tier = part?.scale.tiers[0]
  if (!part || !tier) return null
  return {
    scale: part.scale,
    figures: part.figures,
    tier: tier.label,
    share: figureFormat(
      site,
      part.figures,
    )(tierCount(part.scale, part.figures.byRating, tier.slug)),
  }
}

/** The rating most of an actor's claims carry, for the ring round their photograph. */
export function commonest(site: SiteInfo, figures: Figures): string | null {
  const part = mainScale(site, figures)
  if (!part) return null
  const [top] = orderedRatings(part.scale)
    .map((r) => ({ r, n: part.figures.byRating[r.slug] ?? 0 }))
    .sort((a, b) => b.n - a.n)
  return top && top.n > 0 ? top.r.colour : null
}

/** A person who answers for the featured place, with their record in one line. */
function PersonCard({ site, code, actor }: { site: SiteInfo; code: string; actor: Actor }) {
  const t = site.strings
  const [seat] = actor.seats
  const share = firstTierShare(site, actor.record)
  const ring = commonest(site, actor.record)
  return (
    <Link
      href={actorPath(site.locale, code, actor.slug)}
      className="flex flex-col justify-between gap-3.5 rounded-lg border border-line-2 bg-white p-[18px] text-ink hover:text-ink hover:opacity-85"
    >
      <span className="flex items-center gap-3">
        <span
          className="relative size-[52px] flex-none overflow-hidden rounded-full border-2 border-line bg-tile"
          style={ring ? { borderColor: ring } : undefined}
        >
          {actor.image && (
            // biome-ignore lint/performance/noImgElement: portraits come from the media store at many sizes
            <img src={actor.image.url} alt="" className="size-full object-cover" loading="lazy" />
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-[16px] leading-[1.25] font-semibold">{actor.name}</span>
          {seat && (
            <Tag className="mt-[5px]">
              <Dots parts={[seat.office.shortName ?? seat.office.name, seat.area?.name]} />
            </Tag>
          )}
        </span>
      </span>
      {actor.record.total > 0 && (
        <span className="block border-t border-line-2 pt-3 text-[12.5px] leading-normal text-ink-2">
          <Dots
            parts={[
              counted(actor.record.total, t.claimCountOne, t.claimCount),
              share ? `${share.share} ${share.tier.toLocaleLowerCase(site.locale)}` : null,
            ]}
          />
        </span>
      )}
    </Link>
  )
}

/** The featured place's figures: everyone who answers for it, added together. */
function combined(people: readonly Actor[]): Figures {
  const byRating: Record<string, number> = {}
  for (const person of people)
    for (const [slug, n] of Object.entries(person.record.byRating))
      byRating[slug] = (byRating[slug] ?? 0) + n
  return {
    total: people.reduce((n, p) => n + p.record.total, 0),
    // Each record already passed the threshold or not; if one did, the sum does too.
    form: people.some((p) => p.record.form === 'percentages') ? 'percentages' : 'counts',
    byRating,
    byTier: {},
  }
}

/** The featured place, with the share of its claims in the first tier and who answers for it. */
function PlaceCard({ site, place }: { site: SiteInfo; place: NonNullable<FocusPlace> }) {
  const t = site.strings
  const holders = place.area.seats.reduce((n, seat) => n + seat.holders.length, 0)
  const figures = combined(place.people)
  const share = figures.total > 0 ? firstTierShare(site, figures) : null
  return (
    <Link
      href={localePath(site.locale, `/${place.country}/${place.area.slug}`)}
      className="flex flex-col rounded-lg border border-line-2 bg-white p-[18px] text-ink hover:text-ink hover:opacity-85"
    >
      {place.countryName && <Tag>{place.countryName}</Tag>}
      <span className="mt-1.5 mb-4 block text-[20px] leading-[1.2] font-semibold">
        {place.area.name}
      </span>
      {share && figures.form === 'percentages' && (
        <>
          <span className="mb-3 flex items-baseline gap-2.5">
            <span className="text-[40px] leading-none font-semibold tracking-[-.02em] whitespace-nowrap">
              {share.share}
            </span>
            <span className="max-w-[20ch] text-[12.5px] leading-[1.45] text-ink-2">
              {fill(t.areaShare, { tier: share.tier, n: String(figures.total) })}
            </span>
          </span>
          <TierBar
            scale={share.scale}
            counts={share.figures.byRating}
            className="mb-4 h-2.5 gap-[3px] rounded-md"
          />
        </>
      )}
      {share && figures.form === 'counts' && (
        // Too few for a share (section 10.4): the count, in words, with no bar.
        <span className="mb-4 block text-[14px] leading-normal text-ink-2">
          <Dots
            parts={[
              counted(figures.total, t.claimCountOne, t.claimCount),
              `${share.share} ${share.tier.toLocaleLowerCase(site.locale)}`,
            ]}
          />
        </span>
      )}
      <span className="mt-auto block border-t border-line-2 pt-3 text-[12.5px] leading-normal text-ink-2">
        {fill(t.answeredBy, { n: String(holders) })}
      </span>
    </Link>
  )
}

/** The editor's featured place for In focus, with the people who answer for it. */
export type FocusPlace = {
  country: string
  countryName?: string | undefined
  area: Area
  /** The holders of its seats today, read in full for their records. */
  people: readonly Actor[]
} | null

/**
 * In focus: the editor's theme, a few of its claims as cards, and the place
 * they picked with the people who answer for it.
 */
export function InFocus({
  site,
  theme,
  claims,
  place,
}: {
  site: SiteInfo
  theme: Theme
  /** The first few claims, with their photographs and places. */
  claims: readonly FocusClaim[]
  place: FocusPlace
}) {
  const t = site.strings
  const href = themePath(site.locale, theme.slug)
  const [only] = theme.countries
  const heading =
    theme.countries.length === 1 && only
      ? fill(t.withinCountry, { theme: theme.title, country: only.name })
      : fill(t.acrossCountries, { theme: theme.title, n: String(theme.countries.length) })
  const holders = place ? place.area.seats.reduce((n, seat) => n + seat.holders.length, 0) : 0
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
        <SectionLabel as="h3">{t.themeLabel}</SectionLabel>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
          <h3 className="text-[24px] leading-[1.25] font-semibold tracking-[-.015em]">
            <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
              {heading}
            </Link>
          </h3>
          <ArrowLink href={href}>
            {fill(t.allOnTheme, { n: String(theme.claims.length) })}
          </ArrowLink>
        </div>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {claims.map((item) => (
            <ClaimCard key={`${item.claim.country}-${item.claim.slug}`} site={site} item={item} />
          ))}
        </div>
        {place && holders > 0 && (
          <div className="mt-[52px]">
            <SectionLabel as="h3">{t.peopleLabel}</SectionLabel>
            <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {place.people.slice(0, 3).map((actor) => (
                <PersonCard key={actor.slug} site={site} code={place.country} actor={actor} />
              ))}
              <PlaceCard site={site} place={place} />
            </div>
          </div>
        )}
      </Container>
    </section>
  )
}

const percent = (locale: string, n: number, total: number): string =>
  new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
    total === 0 ? 0 : n / total,
  )

/**
 * How a rating is decided: every rating on the site's first scale, by tier,
 * with its definition, and a link to the methodology. Given the overview, it
 * also shows what we have tracked: the total, the tier bar and each count, as
 * the redesign draws them together.
 */
export function HowRatingsWork({
  site,
  methodology,
  overview = null,
}: {
  site: SiteInfo
  methodology: string | null
  overview?: Overview | null
}) {
  const t = site.strings
  const [scale] = site.ratingScales
  if (!scale) return null
  const ratings = orderedRatings(scale).filter((r) => !r.retired)
  const counts: Record<string, number> = {}
  for (const r of scale.ratings) counts[r.slug] = overview?.figures.byRating[r.slug] ?? 0
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
  const figures = overview !== null && total > 0
  const shares = figures && overview.figures.form === 'percentages'
  return (
    <section aria-labelledby="how-ratings-work" className="bg-ink text-white">
      <Container className="pt-9 pb-10">
        <SectionLabel id="how-ratings-work" className="text-white">
          {t.howRatingDecided}
        </SectionLabel>
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-9">
          <div className="max-w-[560px] flex-[1_1_380px]">
            <h3 className="mb-3.5 text-[30px] leading-[1.12] font-semibold tracking-[-.02em] sm:text-[36px]">
              {t.howRatingTitle}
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
          {figures && (
            <div className="flex-none">
              <p className="flex items-baseline gap-3.5">
                <span className="text-[64px] leading-[.9] font-semibold tracking-[-.035em] sm:text-[88px]">
                  {number(site.locale, overview.figures.total)}
                </span>
                <span className="text-[11.5px] leading-normal tracking-[.06em] text-on-dark uppercase">
                  {t.trackedClaims}
                </span>
              </p>
              <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-normal text-on-dark">
                <span>
                  <b className="font-semibold text-white">{number(site.locale, overview.actors)}</b>{' '}
                  {t.trackedActors}
                </span>
                <span>
                  <b className="font-semibold text-white">
                    {number(site.locale, overview.countries)}
                  </b>{' '}
                  {t.trackedCountries}
                </span>
                {overview.sources > 0 && (
                  <span>
                    <b className="font-semibold text-white">
                      {number(site.locale, overview.sources)}
                    </b>{' '}
                    {t.trackedSources}
                  </span>
                )}
              </p>
            </div>
          )}
        </div>
        {shares && (
          <TierBar
            scale={scale}
            counts={counts}
            className="mt-11 h-10 gap-2"
            groupClassName="gap-[3px]"
            segmentClassName="rounded-md"
          />
        )}
        <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-x-8 gap-y-7">
          {scale.tiers.map((tier) => {
            const inTier = ratings.filter((r) => r.tier === tier.slug)
            const n = tierCount(scale, counts, tier.slug)
            return (
              <div key={tier.slug}>
                <p className="flex items-baseline justify-between gap-3 border-b border-on-dark pb-3.5 text-[17px] leading-[1.3] font-semibold">
                  <span>
                    {tier.label}
                    {shares && (
                      <span className="ms-2 font-normal text-faint">
                        {percent(site.locale, n, total)}
                      </span>
                    )}
                  </span>
                  {figures && <span>{number(site.locale, n)}</span>}
                </p>
                {inTier.map((r, i) => (
                  <div
                    key={r.slug}
                    className={
                      i < inTier.length - 1 ? 'border-b border-dark-line py-4' : 'pt-4 pb-0'
                    }
                  >
                    <div className="flex items-center gap-2.5 text-[14px] leading-[1.3] font-medium">
                      <i
                        aria-hidden="true"
                        className="block size-2.5 flex-none rounded-[3px]"
                        style={{ background: r.colour }}
                      />
                      <span className="min-w-0 flex-1">{r.label}</span>
                      {figures && <span>{number(site.locale, counts[r.slug] ?? 0)}</span>}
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

/** What we have tracked: how many claims, people and sources, and how they are rated. */
export function Tracked({ site, overview }: { site: SiteInfo; overview: Overview }) {
  const t = site.strings
  const [scale] = site.ratingScales
  return (
    <section aria-labelledby="tracked">
      <Container className="pt-9 pb-10">
        <SectionLabel id="tracked">{t.whatTracked}</SectionLabel>
        <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
          <p className="flex items-baseline gap-3.5">
            <span className="text-[64px] leading-[.9] font-semibold tracking-[-.035em] sm:text-[88px]">
              {number(site.locale, overview.figures.total)}
            </span>
            <span className="text-[11.5px] tracking-[.06em] text-muted uppercase">
              {t.trackedClaims}
            </span>
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-ink-2">
            <span>
              <b className="font-semibold text-ink">{number(site.locale, overview.actors)}</b>{' '}
              {t.trackedActors}
            </span>
            <span>
              <b className="font-semibold text-ink">{number(site.locale, overview.countries)}</b>{' '}
              {t.trackedCountries}
            </span>
            {overview.sources > 0 && (
              <span>
                <b className="font-semibold text-ink">{number(site.locale, overview.sources)}</b>{' '}
                {t.trackedSources}
              </span>
            )}
          </p>
        </div>
        {scale && overview.figures.form === 'percentages' && (
          <TierBar
            scale={scale}
            counts={overview.figures.byRating}
            className="mt-9 h-6 gap-1 rounded-md"
          />
        )}
        <div className="mt-8">
          <FiguresBlock site={site} figures={overview.figures} />
        </div>
      </Container>
    </section>
  )
}

/** Who we work with: their logos in a row, in grey until pointed at. */
export function Partners({ site, partners }: { site: SiteInfo; partners: readonly Partner[] }) {
  return (
    <section aria-labelledby="partners">
      <Container className="pt-9 pb-5">
        <h2 id="partners" className="mb-1 text-[12px] leading-[1.4] font-medium text-muted">
          {site.strings.whoWeWorkWith}
        </h2>
        <ul className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          {partners.map((p) => (
            <li key={p.url} className="w-[150px] min-w-24 flex-[0_1_150px]">
              <a
                href={p.url}
                rel="noopener"
                className="flex aspect-[412/190] items-center justify-center text-ink opacity-70 grayscale transition hover:text-ink hover:opacity-100 hover:grayscale-0"
              >
                {p.logo ? (
                  // biome-ignore lint/performance/noImgElement: logos are small, and their sizes vary
                  <img
                    src={p.logo.url}
                    alt={p.logo.alt || p.name}
                    className="block h-full w-full object-contain"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-[15px] font-semibold">{p.name}</span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

/** Other tools from PesaCheck. Each leaves the site, and says so. */
export function SisterTools({ site, tools }: { site: SiteInfo; tools: readonly SisterTool[] }) {
  return (
    <CountrySection id="sister-tools" title={site.strings.otherTools}>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-6">
        {tools.map((tool) => (
          <li key={tool.url}>
            <a href={tool.url} rel="noopener" className="group block text-ink hover:text-ink">
              <span className="text-[17px] font-semibold group-hover:opacity-70">
                {tool.name}
                <span aria-hidden="true"> ↗</span>
                <span className="sr-only"> ({site.strings.leavesSite})</span>
              </span>
              {tool.description && (
                <span className="mt-1 block text-[14px] leading-[1.6] text-ink-2">
                  {tool.description}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </CountrySection>
  )
}

// Country page

/** In focus on a country page: the actors and claims an editor picked. */
export function CountryInFocus({
  site,
  code,
  actors,
  claims,
}: {
  site: SiteInfo
  code: string
  actors: readonly ActorSummary[]
  claims: readonly ClaimSummary[]
}) {
  const t = site.strings
  return (
    <CountrySection id="country-in-focus" title={t.inFocus}>
      <div className="grid gap-8">
        {actors.length > 0 && <ActorGrid site={site} code={code} actors={[...actors]} />}
        {claims.length > 0 && <ClaimList site={site} claims={claims} />}
      </div>
    </CountrySection>
  )
}

/** The country snapshot: the figures of every published claim in it. */
export function Snapshot({ site, figures }: { site: SiteInfo; figures: Figures }) {
  return (
    <CountrySection id="snapshot" title={site.strings.countrySnapshot}>
      <FiguresBlock site={site} figures={figures} />
    </CountrySection>
  )
}

// Articles

function ArticleMeta({ site, article }: { site: SiteInfo; article: ArticleSummary }) {
  return (
    <p className="text-[11px] tracking-[.05em] text-muted uppercase">
      {[
        longDate(site.locale, article.date),
        article.byline ? fill(site.strings.byline, { name: article.byline }) : null,
      ]
        .filter(Boolean)
        .join(' · ')}
    </p>
  )
}

/** Latest analysis: the newest articles about an actor or a claim (section 10.2). */
export function LatestAnalysis({
  site,
  articles,
}: {
  site: SiteInfo
  articles: readonly ArticleSummary[]
}) {
  return (
    <CountrySection id="latest-analysis" title={site.strings.latestAnalysis}>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-x-12 gap-y-8">
        {articles.map((a) => (
          <li key={a.slug} className="grid items-start gap-5 sm:grid-cols-[160px_minmax(0,1fr)]">
            {a.image ? (
              // biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes
              <img
                src={a.image.url}
                alt=""
                className="aspect-[3/2] w-full rounded-lg object-cover"
                loading="lazy"
              />
            ) : null}
            <div className={a.image ? '' : 'sm:col-span-2'}>
              <h3 className="mb-2 text-[19px] leading-[1.3] font-semibold tracking-[-.01em]">
                <Link
                  href={articlePath(site.locale, a.country, a.slug)}
                  className="text-ink hover:text-ink hover:opacity-70"
                >
                  {a.title}
                </Link>
              </h3>
              {a.standfirst && (
                <p className="mb-3 text-[14px] leading-[1.6] text-ink-2">{a.standfirst}</p>
              )}
              <ArticleMeta site={site} article={a} />
            </div>
          </li>
        ))}
      </ul>
    </CountrySection>
  )
}

const aboutPath = (locale: string, article: ArticleSummary): string => {
  const { kind, slug } = article.about
  if (kind === 'claim') return claimPath(locale, article.country, slug)
  if (kind === 'actor') return actorPath(locale, article.country, slug)
  return localePath(locale, `/${article.country}`)
}

/** An article's page. */
export function ArticleView({ site, article }: { site: SiteInfo; article: Article }) {
  return (
    <article>
      <Container className="pt-12 pb-12">
        <p className="mb-3 text-[11px] font-semibold tracking-[.12em] text-muted uppercase">
          <Link href={aboutPath(site.locale, article)} className="text-muted hover:text-ink">
            {fill(site.strings.aboutLabel, { name: article.about.name })}
          </Link>
        </p>
        <h1 className="max-w-[24ch] text-[36px] leading-[1.1] font-semibold tracking-[-.02em] sm:text-[48px]">
          {article.title}
        </h1>
        {article.standfirst && (
          <p className="mt-4 max-w-[60ch] text-[19px] leading-[1.55] text-ink-2">
            {article.standfirst}
          </p>
        )}
        <div className="mt-5">
          <ArticleMeta site={site} article={article} />
        </div>
        {article.image && (
          <figure className="mt-8 max-w-[860px]">
            {/* biome-ignore lint/performance/noImgElement: editors' images come from the media store at many sizes */}
            <img src={article.image.url} alt={article.image.alt} className="w-full rounded-lg" />
            {article.image.credit && (
              <figcaption className="mt-2 text-[12px] text-muted">
                {article.image.credit}
              </figcaption>
            )}
          </figure>
        )}
        {article.body && <RichText html={article.body} className="mt-10" />}
      </Container>
    </article>
  )
}

// Themes

/** A theme's page: its introduction, figures by country, and its claims. */
export function ThemeView({ site, theme }: { site: SiteInfo; theme: Theme }) {
  const t = site.strings
  return (
    <>
      <section className="border-b border-line-soft">
        <Container className="pt-12 pb-10">
          <p className="mb-3 text-[11px] font-semibold tracking-[.12em] text-muted uppercase">
            {t.themeLabel}
          </p>
          <h1 className="text-[36px] leading-[1.1] font-semibold tracking-[-.02em] sm:text-[48px]">
            {theme.title}
          </h1>
          {theme.introduction && (
            <p className="mt-3 max-w-[60ch] text-[16px] leading-[1.6] text-ink-2">
              {theme.introduction}
            </p>
          )}
        </Container>
      </section>
      {theme.figures.length > 0 && (
        <CountrySection id="by-country" title={t.figuresByCountry}>
          <CountryFigures
            site={site}
            countries={theme.figures}
            href={(code) => localePath(site.locale, `/${code}`)}
          />
        </CountrySection>
      )}
      <CountrySection id="claims" title={t.themeClaims}>
        {theme.claims.length === 0 ? (
          <p className="text-[15px] text-ink-2">{t.noClaims}</p>
        ) : (
          <ClaimList site={site} claims={theme.claims} />
        )}
      </CountrySection>
    </>
  )
}

// Editor pages

/** An editor page: where it sits, its text, and the pages under it. */
export function EditorPageView({ site, page }: { site: SiteInfo; page: Page }) {
  return (
    <article>
      <Container className="pt-12 pb-12">
        {page.parents.length > 0 && (
          <nav aria-label={site.strings.breadcrumb} className="mb-4">
            <ol className="flex flex-wrap gap-2 text-[13px] text-muted">
              {page.parents.map((p) => (
                <li key={p.path} className="after:ms-2 after:content-['/']">
                  <Link href={pageHref(site.locale, p)} className="text-muted hover:text-ink">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="max-w-[24ch] text-[36px] leading-[1.1] font-semibold tracking-[-.02em] sm:text-[48px]">
          {page.title}
        </h1>
        {page.summary && (
          <p className="mt-4 max-w-[60ch] text-[19px] leading-[1.55] text-ink-2">{page.summary}</p>
        )}
        {page.body && <RichText html={page.body} className="mt-10" />}
        {page.children.length > 0 && (
          <section aria-labelledby="pages-below" className="mt-12">
            <SectionLabel id="pages-below" rule>
              {site.strings.pagesBelow}
            </SectionLabel>
            <ul className="grid gap-5">
              {page.children.map((child) => (
                <li key={child.path}>
                  <Link
                    href={pageHref(site.locale, child)}
                    className="text-[17px] font-semibold text-ink hover:text-ink hover:opacity-70"
                  >
                    {child.title}
                    {child.link && (
                      <>
                        <span aria-hidden="true"> ↗</span>
                        <span className="sr-only"> ({site.strings.leavesSite})</span>
                      </>
                    )}
                  </Link>
                  {child.summary && <p className="mt-1 text-[14px] text-ink-2">{child.summary}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </article>
  )
}
