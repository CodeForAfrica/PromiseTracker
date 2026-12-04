import type { Actor, ClaimSummary } from '@promisetracker/contract'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  AreaHero,
  AreaSeatsOnly,
  actorPath,
  ClaimTable,
  fill,
  NotAvailableNotice,
  OfficialBand,
  PageShell,
  Representatives,
  SeatPage,
  seatLabel,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import {
  findSite,
  followRedirect,
  getActor,
  getArea,
  getClaims,
  getCountry,
  getSeat,
  LOGO,
  loadShell,
  orNotFound,
  orNull,
} from '@/data'
import { EditorPage, editorPageMetadata, isCountrySegment } from '@/editorPage'
import { alternates } from '@/seo'

type Props = { params: Promise<{ lang: string; cc: string; area: string }> }

/** Rendered on the first visit and cached, like every page (section 17). */
export function generateStaticParams(): never[] {
  return []
}

/** The segment after the country is an area or a national office (section 11.2). */
async function load(lang: string, cc: string, slug: string) {
  const area = await orNull(getArea(lang, cc, slug))
  if (area) return { area, seat: null }
  return { area: null, seat: await orNull(getSeat(lang, cc, slug)) }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc, area: slug } = await params
  if (!isCountrySegment(cc)) return editorPageMetadata(lang, `${cc}/${slug}`)
  const site = await findSite(lang)
  if (!site) return {}
  const { area, seat } = await load(lang, cc, slug)
  const links = { alternates: alternates(site, `/${cc}/${slug}`) }
  if (area && !isNotAvailable(area)) return { title: area.name, ...links }
  if (seat && !isNotAvailable(seat)) return { title: seatLabel(seat), ...links }
  return {}
}

/**
 * An area's page, or a national seat's (sections 10.2 and 11.2).
 *
 * - An area with one seat and one holder leads to that holder.
 * - An area with a page of its own shows its hero and its seats' holders.
 *   One without lists its seats.
 * - A national seat with one holder leads to them. One with several lists them.
 * - A renamed area or office leads to its new address.
 */
export default async function AreaPage({ params }: Props) {
  const { lang, cc, area: slug } = await params
  // A first segment that is not a country is an editor page (section 11.2).
  if (!isCountrySegment(cc)) return <EditorPage lang={lang} path={`${cc}/${slug}`} />
  const shell = await loadShell(lang)
  const { area, seat } = await load(lang, cc, slug)
  const found = area ?? seat
  if (found && isNotAvailable(found)) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <NotAvailableNotice site={shell.site} notAvailable={found} path={`/${cc}/${slug}`} />
      </PageShell>
    )
  }

  if (seat && !isNotAvailable(seat)) {
    const [only] = seat.holders
    if (seat.holders.length === 1 && only) redirect(actorPath(lang, cc, only.slug))
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <SeatPage site={shell.site} code={cc} seat={seat} />
      </PageShell>
    )
  }

  if (!area || isNotAvailable(area)) {
    await followRedirect(lang, `/${cc}/${slug}`)
    notFound()
  }
  if (area.type === 'country' || area.seats.length === 0) notFound()
  const [single] = area.seats
  const [holder] = single?.holders ?? []
  if (area.seats.length === 1 && single?.holders.length === 1 && holder) {
    redirect(actorPath(lang, cc, holder.slug))
  }

  const country = await orNotFound(getCountry(lang, cc))
  if (isNotAvailable(country)) notFound()
  if (!area.hasPage) {
    return (
      <PageShell {...shell} logo={LOGO} active={country.code}>
        <AreaSeatsOnly site={shell.site} code={country.code} area={area} />
      </PageShell>
    )
  }
  const people = await answering(lang, cc, area.representatives)
  const claims = await soonestDue(lang, cc, people)
  const t = shell.site.strings
  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      <AreaHero site={shell.site} country={country} area={area} people={people} />
      <Representatives
        site={shell.site}
        code={country.code}
        country={country.name}
        area={area}
        people={people}
      />
      {claims.length > 0 && (
        <OfficialBand id="claims" title={fill(t.claimsForPlace, { place: area.name })}>
          <ClaimTable site={shell.site} code={country.code} claims={claims} column="actor" />
        </OfficialBand>
      )}
    </PageShell>
  )
}

/** Everyone who holds a seat answering for the place, each once, read in full for their records. */
async function answering(
  lang: string,
  cc: string,
  seats: readonly { holders: readonly { slug: string }[] }[],
): Promise<Actor[]> {
  const slugs = [...new Set(seats.flatMap((seat) => seat.holders.map((h) => h.slug)))]
  const found = await Promise.all(slugs.map((slug) => orNull(getActor(lang, cc, slug))))
  return found.filter((a): a is Actor => a !== null && !isNotAvailable(a))
}

const SHOWN = 10

/**
 * The claims of everyone who answers for the place, soonest due first. The
 * API lists claims by one actor at a time, so each person's soonest are read
 * and merged, and only the first few are shown.
 */
async function soonestDue(lang: string, cc: string, people: readonly Actor[]) {
  const lists = await Promise.all(
    people
      .filter((person) => person.record.total > 0)
      .map((person) =>
        orNull(getClaims(lang, cc, { actor: person.slug, sort: 'deadline', limit: SHOWN })),
      ),
  )
  const due = (claim: ClaimSummary) => claim.deadline?.value ?? '9999'
  return lists
    .flatMap((list) => (list ? list.items : []))
    .sort((a, b) => due(a).localeCompare(due(b)))
    .slice(0, SHOWN)
}
