import type { ClaimHistory, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { Container } from './Container'
import { fill } from './fill'
import { shortPartialDate } from './format'
import { claimPath, localePath } from './paths'
import { RatingChip } from './ratings'

/** A claim's rating history: `/{lang}/{cc}/p/{claim}/history` (section 11.1). */
export const historyPath = (locale: string, code: string, slug: string): string =>
  localePath(locale, `/${code}/p/${slug}/history`)

const crumbLink = 'text-muted hover:text-ink'
const sep = '  ›  '
const cols = 'md:grid-cols-[120px_150px_150px_minmax(0,1.6fr)]'
const word = 'text-[11px] leading-normal tracking-[.06em] text-muted uppercase'

/**
 * The rating history page: every published update of one claim, newest
 * first, each with the rating before it, the rating after it, why, and the
 * sources added at the time.
 */
export function ClaimHistoryView({
  site,
  history,
  countryName,
}: {
  site: SiteInfo
  history: ClaimHistory
  countryName: string
}) {
  const t = site.strings
  const { claim, updates } = history
  return (
    <>
      <Container className="pt-7 pb-8">
        <nav
          aria-label={t.breadcrumb}
          className="mb-2.5 text-[11px] leading-[1.6] tracking-[.08em] text-muted uppercase"
        >
          <Link href={localePath(site.locale, `/${claim.country}`)} className={crumbLink}>
            {countryName}
          </Link>
          {sep}
          <Link
            href={actorPath(site.locale, claim.country, claim.actor.slug)}
            className={crumbLink}
          >
            {claim.actor.name}
          </Link>
          {sep}
          <Link href={claimPath(site.locale, claim.country, claim.slug)} className={crumbLink}>
            {claim.title}
          </Link>
          {sep}
          <span aria-current="page">{t.historyTitle}</span>
        </nav>
        <h1 className="mb-2.5 max-w-[30ch] text-[30px] leading-[1.12] font-semibold tracking-[-.016em] sm:text-[36px]">
          {t.historyHeading}
        </h1>
        <p className="mb-1 max-w-[64ch] text-[15px] leading-[1.65] text-ink-2">{t.historyLede}</p>
      </Container>

      <Container className="pt-1 pb-8">
        {updates.length > 0 && (
          <table className="grid gap-px overflow-hidden rounded-lg bg-tile">
            <thead className="contents">
              <tr
                className={`hidden gap-5 bg-surface px-[18px] py-[11px] text-[9.5px] leading-none font-semibold tracking-[.14em] text-muted uppercase md:grid ${cols}`}
              >
                <th className="text-start font-semibold">{t.historyDate}</th>
                <th className="text-start font-semibold">{t.historyFrom}</th>
                <th className="text-start font-semibold">{t.historyTo}</th>
                <th className="text-start font-semibold">{t.historyWhy}</th>
              </tr>
            </thead>
            <tbody className="contents">
              {updates.map((update, i) => {
                const before = updates[i + 1]?.rating
                return (
                  <tr
                    key={update.id}
                    className={`grid grid-cols-[auto_auto_1fr] items-baseline gap-x-5 gap-y-2 bg-white px-[18px] py-[15px] ${cols}`}
                  >
                    <td className="text-[12.5px] leading-normal font-medium max-md:col-span-3">
                      <time dateTime={update.date.value}>
                        {shortPartialDate(site.locale, update.date)}
                      </time>
                    </td>
                    <td className="justify-self-start">
                      {update.kind === 'correction' ? (
                        <span className={word}>{t.correction}</span>
                      ) : update.kind === 'first-rating' || !before ? (
                        <span className={word}>{t.firstPublished}</span>
                      ) : (
                        <RatingChip rating={before} />
                      )}
                    </td>
                    <td className="justify-self-start">
                      {update.rating && <RatingChip rating={update.rating} />}
                    </td>
                    <td className="max-md:col-span-3">
                      <span className="mb-[5px] block text-[13px] leading-[1.6] whitespace-pre-line text-ink-2">
                        {/* The redesign gives one line of why: the narrative, or the title without one. */}
                        {update.narrative ?? update.title}
                      </span>
                      {update.evidence.map((e) =>
                        e.url ? (
                          <a
                            key={e.id}
                            href={e.url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="block text-[12.5px] leading-normal font-medium tracking-[.03em]"
                          >
                            {e.title} →
                          </a>
                        ) : (
                          <span
                            key={e.id}
                            className="block text-[12.5px] leading-normal font-medium tracking-[.03em] text-link"
                          >
                            {e.title}
                          </span>
                        ),
                      )}
                      {update.attribution && (
                        <span className="mt-[5px] block text-[12px] leading-normal text-muted">
                          {fill(t.reportedBy, { name: update.attribution })}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        <div className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))] gap-[26px] bg-surface px-6 py-[22px]">
          {[
            [t.historyNote1Title, t.historyNote1],
            [t.historyNote2Title, t.historyNote2],
            [t.historyNote3Title, t.historyNote3],
          ].map(([title, body]) => (
            <div key={title}>
              <div className="mb-1.5 text-[14px] leading-[1.4] font-medium">{title}</div>
              <p className="text-[13px] leading-[1.6] text-ink-2">{body}</p>
            </div>
          ))}
        </div>
      </Container>
    </>
  )
}
