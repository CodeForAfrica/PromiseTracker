import { isNotAvailable } from '@promisetracker/sdk'
import { NotAvailableNotice, PageShell, ThemeView } from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { findSite, followRedirect, getTheme, LOGO, loadShell, orNull } from '@/data'
import { alternates } from '@/seo'

type Props = {
  params: Promise<{ lang: string; theme: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** The list's filters from the address, ignoring any repeated or unknown ones. */
const filters = (query: Record<string, string | string[] | undefined>) =>
  Object.fromEntries(
    (['country', 'rating'] as const).flatMap((key) => {
      const value = query[key]
      return typeof value === 'string' && value ? [[key, value]] : []
    }),
  )

/**
 * Rendered for each request, since the list's filters are in the query. A
 * static page can't read the query, so the production build fails it with
 * DYNAMIC_SERVER_USAGE, as it does the search page.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, theme } = await params
  const site = await findSite(lang)
  if (!site) return {}
  const found = await orNull(getTheme(lang, theme))
  return !found || isNotAvailable(found)
    ? {}
    : {
        title: found.title,
        alternates: alternates(site, `/themes/${found.slug}`),
        ...(found.introduction ? { description: found.introduction } : {}),
      }
}

/** A theme's page (section 10.2): its claims across countries, with figures by country. */
export default async function ThemePage({ params, searchParams }: Props) {
  const { lang, theme: slug } = await params
  const query = await searchParams
  const shell = await loadShell(lang)
  const theme = await orNull(getTheme(lang, slug))
  if (!theme) {
    // A renamed theme keeps its old address working (section 11.2).
    await followRedirect(lang, `/themes/${slug}`)
    notFound()
  }
  if (isNotAvailable(theme)) {
    return (
      <PageShell {...shell} logo={LOGO}>
        <NotAvailableNotice site={shell.site} notAvailable={theme} path={`/themes/${slug}`} />
      </PageShell>
    )
  }
  return (
    <PageShell {...shell} logo={LOGO}>
      <ThemeView site={shell.site} theme={theme} selected={filters(query)} />
    </PageShell>
  )
}
