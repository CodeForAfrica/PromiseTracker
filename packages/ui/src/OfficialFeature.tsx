import type { ActorSummary, ClaimSummary, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { actorPath } from './actors'
import { fill } from './fill'
import { monthYear } from './format'
import { cardSeat } from './OfficialCard'
import { initials, Photo } from './Photo'
import { PromiseMini } from './PromiseRow'
import { areaPath } from './paths'
import { keptCount, words } from './rows'
import { ArrowLink, Dots, Kicker, Tag } from './Text'

/** One official, given the whole width, for a country whose record is still thin. */
export function OfficialFeature({
  site,
  code,
  actor,
  claims,
  countryName,
}: {
  site: SiteInfo
  /** The actor's country. */
  code: string
  actor: ActorSummary
  /** A few of their claims, shown as small cards. */
  claims: readonly ClaimSummary[]
  /** Named as the place a national office answers for. */
  countryName: string
}) {
  const t = site.strings
  const locale = site.locale
  const href = actorPath(locale, code, actor.slug)
  const seat = cardSeat(actor)
  const area = seat?.area ?? null
  const placeNode = area ? (
    <Link
      href={areaPath(locale, code, area.slug)}
      className="text-muted underline decoration-on-dark underline-offset-[3px] hover:text-muted hover:opacity-70"
    >
      {area.name}
    </Link>
  ) : null
  const term = actor.term
  const n = actor.record.total
  const summary = fill(n === 1 ? t.featureSummaryOne : t.featureSummary, {
    place: area?.name ?? countryName,
    n: words(n, locale, true),
    k: words(keptCount(site, actor.record), locale, true),
  })
  return (
    <div className="grid items-start gap-x-14 gap-y-8 md:grid-cols-[minmax(220px,300px)_minmax(0,1fr)]">
      {/* The name below links to the same page, so the portrait is a second way in for the mouse
          only: hidden from screen readers and skipped by the keyboard. */}
      <Link href={href} className="group block" aria-hidden="true" tabIndex={-1}>
        <Photo
          image={actor.image && { ...actor.image, alt: '' }}
          sizes="300px"
          portrait
          className="aspect-[4/5] rounded-[10px]"
          fallback={<span className="text-[72px] tracking-[-.02em]">{initials(actor.name)}</span>}
        />
      </Link>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          {actor.stage === 'current' && (
            <span className="rounded-lg bg-ink px-[9px] py-1.5 text-[9.5px] leading-none font-medium tracking-[.1em] text-white uppercase">
              {t.cardInOffice}
            </span>
          )}
          <Tag>
            <Dots
              parts={[
                seat?.office.name,
                placeNode,
                term &&
                  fill(t.cardTerm, {
                    from: monthYear(term.startsOn, locale),
                    to: term.endsOn ? monthYear(term.endsOn, locale) : t.present,
                  }),
              ]}
            />
          </Tag>
        </div>
        <h3 className="mt-4 mb-3.5 text-[36px] leading-[1.05] font-semibold tracking-[-.02em] sm:text-[44px]">
          <Link href={href} className="text-ink hover:text-ink hover:opacity-70">
            {actor.name}
          </Link>
        </h3>
        <p className="mb-8 max-w-[58ch] text-[15px] leading-[1.65] text-ink-2">{summary}</p>
        {claims.length > 0 && (
          <>
            <Kicker>{t.featurePromises}</Kicker>
            <div className="mt-3.5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,160px),1fr))] gap-5">
              {claims.map((claim) => (
                <PromiseMini key={claim.slug} site={site} claim={claim} />
              ))}
            </div>
          </>
        )}
        <div className="mt-[18px]">
          <ArrowLink href={href}>{fill(t.featureFullRecordFor, { name: actor.name })}</ArrowLink>
        </div>
      </div>
    </div>
  )
}
