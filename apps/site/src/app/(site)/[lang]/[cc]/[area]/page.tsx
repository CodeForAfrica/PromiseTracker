import { isNotAvailable } from '@promisetracker/sdk'
import {
  AreaHero,
  AreaPeople,
  AreaPromises,
  AreaSeatsOnly,
  actorPath,
  NotAvailableNotice,
  PageShell,
  SeatView,
  seatLabel,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import {
  findSite,
  followRedirect,
  getActors,
  getArea,
  getClaims,
  getCountry,
  getSeat,
  getSeatHolders,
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
    const [country, holders] = await Promise.all([
      orNotFound(getCountry(lang, cc)),
      getSeatHolders(lang, cc, seat),
    ])
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <SeatView
          site={shell.site}
          code={cc}
          seat={seat}
          holders={holders}
          countryName={isNotAvailable(country) ? cc.toUpperCase() : country.name}
        />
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

  const [country, actors, claims] = await Promise.all([
    orNotFound(getCountry(lang, cc)),
    orNotFound(getActors(lang, cc, { area: area.slug, stage: 'current', limit: 100 })),
    area.hasPage ? orNotFound(getClaims(lang, cc, { area: area.slug, limit: 100 })) : null,
  ])
  if (isNotAvailable(country)) notFound()
  const site = shell.site
  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      {area.hasPage ? (
        <>
          <AreaHero site={site} country={country} area={area} />
          <AreaPeople
            site={site}
            code={country.code}
            countryName={country.name}
            actors={actors.items}
            title={site.strings.areaRepresents}
          />
          {claims && (
            <AreaPromises
              site={site}
              area={area}
              claims={claims.items}
              total={claims.total}
              countryName={country.name}
            />
          )}
        </>
      ) : (
        <AreaSeatsOnly
          site={site}
          code={country.code}
          area={area}
          actors={actors.items}
          countryName={country.name}
        />
      )}
    </PageShell>
  )
}
