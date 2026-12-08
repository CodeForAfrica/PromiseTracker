import type { ActorQuery } from '@promisetracker/sdk'
import { isNotAvailable } from '@promisetracker/sdk'
import {
  areaChoices,
  Container,
  localePath,
  NotAvailableNotice,
  OfficialsFilters,
  OfficialsTable,
  PageShell,
  toChoices,
} from '@promisetracker/ui'
import type { Metadata } from 'next'
import Link from 'next/link'

import {
  findSite,
  getActor,
  getActors,
  getAllActors,
  getCountry,
  getOffices,
  LOGO,
  loadShell,
  orNotFound,
  orNull,
} from '@/data'
import { alternates } from '@/seo'

type Props = {
  params: Promise<{ lang: string; cc: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** A filter's value from the address, if it could be a slug. Anything else is ignored. */
const slugParam = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' && SLUG.test(value) ? value : undefined

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, cc } = await params
  const site = await findSite(lang)
  return site
    ? { title: site.strings.officials, alternates: alternates(site, `/${cc}/officials`) }
    : {}
}

/**
 * The officials list (section 11.1): everyone holding an office today,
 * filtered by office, area and party, and sorted. The filters live in the
 * address, so a filtered list can be shared.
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
  const sort = raw.sort === 'name' ? 'name' : 'office'
  const cursor = typeof raw.cursor === 'string' && /^\d+$/.test(raw.cursor) ? raw.cursor : undefined
  const filters = {
    office: slugParam(raw.office),
    area: slugParam(raw.area),
    party: slugParam(raw.party),
  }
  const query: ActorQuery = { stage: 'current', sort, ...filters, ...(cursor ? { cursor } : {}) }
  const [list, offices, parties, everyone] = await Promise.all([
    orNotFound(getActors(lang, cc, query)),
    orNotFound(getOffices(lang, cc)),
    // Every party, and the areas of everyone in office, so no choice is missing.
    orNotFound(getAllActors(lang, cc, { kind: 'party' })),
    orNotFound(getAllActors(lang, cc, { stage: 'current' })),
  ])
  // The list carries no figures, so each person on this page is read in full for their record.
  const rows = await Promise.all(
    list.items.map(async (actor) => {
      const full = await orNull(getActor(lang, cc, actor.slug))
      return { actor, record: full && !isNotAvailable(full) ? full.record : null }
    }),
  )
  const t = shell.site.strings
  const path = localePath(lang, `/${cc}/officials`)
  const next = list.nextCursor
    ? `${path}?${new URLSearchParams(
        Object.entries({ ...filters, sort, cursor: list.nextCursor }).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )}`
    : null

  return (
    <PageShell {...shell} logo={LOGO} active={country.code}>
      <Container className="pt-7 pb-8">
        <nav
          aria-label={t.breadcrumb}
          className="mb-2.5 text-[11px] leading-[1.6] tracking-[.08em] text-muted uppercase"
        >
          <Link href={localePath(lang, `/${country.code}`)} className="text-link hover:opacity-70">
            {country.name}
          </Link>
          <span aria-hidden="true">{'\u00a0\u00a0›\u00a0\u00a0'}</span>
          <span aria-current="page">{t.officials}</span>
        </nav>
        <h1 className="text-[30px] leading-[1.1] font-semibold tracking-[-.016em] sm:text-[36px]">
          {t.officialsTracking}
        </h1>
      </Container>
      <Container className="pt-1 pb-8">
        <OfficialsFilters
          site={shell.site}
          path={path}
          offices={toChoices(offices.items)}
          areas={areaChoices(everyone)}
          parties={toChoices(parties)}
          selected={{
            office: filters.office ?? '',
            area: filters.area ?? '',
            party: filters.party ?? '',
            sort,
          }}
          total={list.total}
        />
        {list.items.length === 0 ? (
          <p className="mt-1 rounded-lg bg-surface p-6 text-[14px] text-ink-2">{t.noMatches}</p>
        ) : (
          <OfficialsTable
            site={shell.site}
            code={country.code}
            country={country.name}
            rows={rows}
          />
        )}
        {next && (
          <p className="mt-[18px]">
            <Link
              href={next}
              className="text-[12.5px] font-medium tracking-[.03em] text-link hover:opacity-70"
            >
              {t.nextPage} <span aria-hidden="true">→</span>
            </Link>
          </p>
        )}
      </Container>
    </PageShell>
  )
}
