import { isNotAvailable } from '@promisetracker/sdk'
import type { OfficialsQuery, OfficialsSort } from '@promisetracker/ui'
import {
  Container,
  localePath,
  NotAvailableNotice,
  OfficialsIndex,
  officialsLabels,
  PageShell,
  toOfficialRows,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import Link from 'next/link'

import { findSite, getAllActors, getCountry, LOGO, loadShell, orNotFound } from '@/data'
import { alternates } from '@/seo'

type Props = {
  params: Promise<{ lang: string; cc: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** A filter's value from the address, if it could be a slug. Anything else is ignored. */
const slugParam = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' && SLUG.test(value) ? value : undefined

const SORTS: readonly OfficialsSort[] = ['kept', 'claims', 'name']
const isSort = (value: unknown): value is OfficialsSort =>
  typeof value === 'string' && (SORTS as readonly string[]).includes(value)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc } = await params
  const site = await findSite(lang)
  return site
    ? { title: site.strings.officials, alternates: alternates(site, `/${cc}/officials`) }
    : {}
}

/**
 * The officials list (section 11.1): everyone holding an office today, as
 * the redesign's index, filtered by office, area and party and sorted. The
 * filters live in the address (`?office=governor&sort=kept`), so a filtered
 * list can be shared, and the page renders it filtered before any script runs.
 */
export default async function OfficialsPage({ params, searchParams }: Props) {
  const { lang, cc } = await params
  const raw = await searchParams
  const shell = await loadShell(lang)
  const country = await orNotFound(getCountry(lang, cc))
  if (isNotAvailable(country)) {
    return (
      <PageShell {...shell} logo={LOGO} active={cc}>
        <NotAvailableNotice site={shell.site} notAvailable={country} path={`/${cc}/officials`} />
      </PageShell>
    )
  }
  const site = shell.site
  const t = site.strings
  const actors = await orNotFound(getAllActors(lang, cc, { stage: 'current', sort: 'office' }))
  const initial: OfficialsQuery = {}
  for (const key of ['office', 'area', 'party'] as const) {
    const value = slugParam(raw[key])
    if (value) initial[key] = value
  }

  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      <Container className="pt-7 pb-8">
        <nav
          aria-label={t.breadcrumb}
          className="mb-2.5 text-[11px] leading-[1.6] tracking-[.08em] text-muted uppercase"
        >
          <Link href={localePath(lang, `/${country.code}`)} className="text-muted hover:text-ink">
            {country.name}
          </Link>
          {'  ›  '}
          <span aria-current="page">{t.officials}</span>
        </nav>
        <h1 className="text-[30px] leading-[1.1] font-semibold tracking-[-.016em] sm:text-[36px]">
          {t.officialsTracking}
        </h1>
      </Container>
      <Container className="pt-1 pb-8">
        <OfficialsIndex
          rows={toOfficialRows(site, country.code, actors, country.name)}
          labels={officialsLabels(site)}
          initial={initial}
          initialSort={isSort(raw.sort) ? raw.sort : ''}
        />
      </Container>
    </PageShell>
  )
}
