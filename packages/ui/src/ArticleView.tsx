import type { Article, ClaimSummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { Container } from './Container'
import { RichText } from './editorial'
import { fill } from './fill'
import { longDate } from './format'
import { HeroKicker, HeroLede, HeroTitle, PhotoHero } from './Photo'
import { claimPath, localePath } from './paths'
import { RatingChip } from './ratings'
import { Dots, Kicker, Tag } from './Text'

/** An article's page: `/{lang}/{cc}/a/{article}` (section 7.7). */
export const articlePath = (locale: string, code: string, slug: string): string =>
  localePath(locale, `/${code}/a/${slug}`)

const crumb = 'text-white hover:text-white hover:opacity-80'

/**
 * An article. The redesign has no screen for one, so it takes the promise
 * page's photo band and the methodology page's body column, with the claim
 * it is about beside it.
 */
export function ArticleView({
  site,
  article,
  countryName,
  claim,
}: {
  site: SiteInfo
  article: Article
  countryName: string
  /** The claim the article is about, when it is about one that is published. */
  claim: ClaimSummary | null
}) {
  const t = site.strings
  const { about } = article
  // The person the article concerns: its subject, or the one who made the claim.
  const person =
    about.kind === 'actor'
      ? { slug: about.slug, name: about.name }
      : about.kind === 'claim' && claim
        ? claim.actor
        : null
  return (
    <>
      <PhotoHero image={article.image} minH="min-h-[480px]">
        <HeroKicker>
          <nav aria-label={t.breadcrumb}>
            <Link href={localePath(site.locale, `/${article.country}`)} className={crumb}>
              {countryName}
            </Link>
            {person && (
              <>
                <span aria-hidden="true">{'  ›  '}</span>
                <Link href={actorPath(site.locale, article.country, person.slug)} className={crumb}>
                  {person.name}
                </Link>
              </>
            )}
          </nav>
        </HeroKicker>
        <HeroTitle>{article.title}</HeroTitle>
        {article.standfirst && <HeroLede>{article.standfirst}</HeroLede>}
      </PhotoHero>

      <Container className="pt-9 pb-8">
        <div className="grid items-start gap-[52px] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <Tag className="mb-5">
              <Dots
                parts={[
                  longDate(article.date, site.locale),
                  article.byline && fill(t.byline, { name: article.byline }),
                ]}
              />
            </Tag>
            {article.body && <RichText html={article.body} />}
          </div>
          {about.kind === 'claim' && (
            <aside className="rounded-lg bg-surface px-6 py-[22px] lg:sticky lg:top-[72px]">
              <Kicker>{t.articleAbout}</Kicker>
              {claim?.rating && (
                <div className="mb-2.5">
                  <RatingChip rating={claim.rating} />
                </div>
              )}
              <Link
                href={claimPath(site.locale, article.country, about.slug)}
                className="text-[17px] leading-[1.3] font-semibold text-ink hover:text-ink hover:opacity-70"
              >
                {claim?.title ?? about.name}
              </Link>
              {claim && <Tag className="mt-2">{claim.actor.name}</Tag>}
            </aside>
          )}
        </div>
      </Container>
    </>
  )
}
