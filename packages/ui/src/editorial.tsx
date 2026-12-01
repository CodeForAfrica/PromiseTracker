import type { Page, PageSummary, RatingScale, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { Container } from './Container'
import { cn } from './cn'
import { fill } from './fill'
import { HeroKicker, HeroLede, HeroTitle, PhotoHero } from './Photo'
import { localePath } from './paths'
import { RatingChip, tierRatings } from './ratings'
import { words } from './rows'
import { Kicker, SectionLabel } from './Text'

/**
 * Editor pages (section 7.7) and the HTML editors write, in the redesign's
 * methodology look. Every editor page takes it, so the methodology, which is
 * the editor page `methodology`, reads as the redesign's.
 */

/** A theme's page: `/{lang}/themes/{theme}`. */
export const themePath = (locale: string, slug: string): string =>
  localePath(locale, `/themes/${slug}`)

/** An editor page: `/{lang}/{page}`, or the sister site it leads to. */
export const pageHref = (locale: string, page: Pick<PageSummary, 'path' | 'link'>): string =>
  page.link ?? localePath(locale, `/${page.path}`)

/** The editor page whose address is this holds the methodology (section 10.2). */
export const METHODOLOGY_PATH = 'methodology'

/**
 * Text an editor wrote, as the API sends it: HTML made from the rich-text
 * editor's structured content, never from markup anyone typed. Set in the
 * redesign's body column.
 */
export function RichText({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={cn(
        'max-w-[62ch] text-[16px] leading-[1.65] text-ink-2',
        '[&_a]:text-link [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-link-hover',
        '[&_blockquote]:mb-4 [&_blockquote]:border-s-2 [&_blockquote]:border-line [&_blockquote]:ps-4',
        '[&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:text-[24px] [&_h2]:leading-[1.25] [&_h2]:font-semibold [&_h2]:tracking-[-.02em] [&_h2]:text-ink',
        '[&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-[18px] [&_h3]:leading-[1.25] [&_h3]:font-semibold [&_h3]:text-ink',
        '[&_li]:mb-1.5 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:ps-6',
        '[&>:first-child]:mt-0',
        className,
      )}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the API makes it from structured content, and checks link addresses
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** "two ratings, both of which need a deadline": what a tier holds, from the scale. */
function tierNote(site: SiteInfo, scale: RatingScale, tier: string): string {
  const t = site.strings
  const ratings = tierRatings(scale, tier).filter((r) => !r.retired)
  const n = ratings.length
  const deadline = n > 0 && ratings.every((r) => r.needsDeadline)
  const count = words(n, site.locale)
  if (n === 1) return deadline ? t.methodTierOneDeadline : t.methodTierOne
  if (!deadline) return fill(t.methodTierMany, { n: count })
  return fill(n === 2 ? t.methodTierTwoDeadline : t.methodTierManyDeadline, { n: count })
}

/** The ratings of one scale, tier by tier, with what each one requires. */
function ScaleRatings({ site, scale }: { site: SiteInfo; scale: RatingScale }) {
  return (
    <div className="grid gap-[26px]">
      {scale.tiers.map((tier) => {
        const ratings = tierRatings(scale, tier.slug).filter((r) => !r.retired)
        if (ratings.length === 0) return null
        return (
          <div key={tier.slug}>
            <div className="mb-3 flex flex-wrap items-baseline gap-3">
              <h3 className="text-[18px] leading-[1.25] font-semibold">{tier.label}</h3>
              <span className="text-[11.5px] leading-normal text-muted">
                {tierNote(site, scale, tier.slug)}
              </span>
            </div>
            <ul className="grid gap-px overflow-hidden rounded-lg bg-tile">
              {ratings.map((r) => (
                <li
                  key={r.slug}
                  className="grid items-baseline gap-x-[22px] gap-y-2 bg-white px-[18px] py-[15px] md:grid-cols-[170px_minmax(0,1fr)_190px]"
                >
                  <RatingChip rating={r} className="justify-self-start" />
                  <span className="text-[13.5px] leading-[1.6] text-ink-2">{r.definition}</span>
                  <span
                    className={cn(
                      'text-[11px] leading-normal tracking-[.04em] uppercase',
                      r.needsDeadline ? 'text-ink' : 'text-muted',
                    )}
                  >
                    {r.requirement}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Every rating, from the scales in use, so the methodology always describes
 * them (D22): tiers, ratings, definitions, what each requires, and which
 * need a deadline.
 */
export function ScaleSection({ site }: { site: SiteInfo }) {
  const t = site.strings
  const scales = site.ratingScales
  return (
    <>
      {scales.map((scale) => (
        <Container key={scale.id} className="pt-7 pb-8">
          <SectionLabel rule>
            {scales.length > 1
              ? scale.name
              : fill(t.methodRatingsTitle, {
                  n: words(scale.ratings.filter((r) => !r.retired).length, site.locale),
                })}
          </SectionLabel>
          <ScaleRatings site={site} scale={scale} />
        </Container>
      ))}
    </>
  )
}

const crumb = 'text-white hover:text-white hover:opacity-80'

/**
 * An editor page: the hero with where it sits, its title and summary, its
 * text in the body column with the pages under it beside it, and, on the
 * methodology, the ratings from the scales.
 */
export function EditorPageView({ site, page }: { site: SiteInfo; page: Page }) {
  const t = site.strings
  return (
    <>
      <PhotoHero image={null} minH="min-h-[480px]">
        {page.parents.length > 0 && (
          <HeroKicker>
            <nav aria-label={t.breadcrumb}>
              {page.parents.map((p, i) => (
                <span key={p.path}>
                  {i > 0 && <span aria-hidden="true">{'  ›  '}</span>}
                  <Link href={pageHref(site.locale, p)} className={crumb}>
                    {p.title}
                  </Link>
                </span>
              ))}
            </nav>
          </HeroKicker>
        )}
        <HeroTitle>{page.title}</HeroTitle>
        {page.summary && <HeroLede>{page.summary}</HeroLede>}
      </PhotoHero>

      {(page.body || page.children.length > 0) && (
        <Container className="pt-9 pb-8">
          <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            {page.body ? <RichText html={page.body} /> : <span />}
            {page.children.length > 0 && (
              <nav aria-labelledby="pages-below" className="rounded-lg bg-surface px-6 py-[22px]">
                <Kicker>
                  <span id="pages-below">{t.pagesBelow}</span>
                </Kicker>
                <ul className="grid gap-3.5">
                  {page.children.map((child) => (
                    <li key={child.path}>
                      <Link
                        href={pageHref(site.locale, child)}
                        className="text-[15px] leading-[1.35] font-medium text-ink hover:text-ink hover:opacity-70"
                      >
                        {child.title}
                        {child.link && (
                          <>
                            <span aria-hidden="true"> ↗</span>
                            <span className="sr-only"> ({t.leavesSite})</span>
                          </>
                        )}
                      </Link>
                      {child.summary && (
                        <p className="mt-1 text-[13px] leading-[1.6] text-ink-2">{child.summary}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </Container>
      )}

      {page.path === METHODOLOGY_PATH && <ScaleSection site={site} />}
    </>
  )
}
