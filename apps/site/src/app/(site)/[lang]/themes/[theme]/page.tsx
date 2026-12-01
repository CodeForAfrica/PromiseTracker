import { isNotAvailable } from '@promisetracker/sdk'
import { NotAvailableNotice, PageShell, sumFigures, TopicView } from '@promisetracker/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { findSite, followRedirect, getTheme, LOGO, loadShell, orNull } from '@/data'
import { alternates } from '@/seo'

type Props = { params: Promise<{ lang: string; theme: string }> }

/** Rendered on the first visit and cached, like every page (section 17). */
export function generateStaticParams(): never[] {
  return []
}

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

/**
 * A theme's page (sections 7.7 and 10.2): an editor's set of claims across
 * countries, with figures by country, laid out as the redesign's topic page.
 */
export default async function ThemePage({ params }: Props) {
  const { lang, theme: slug } = await params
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
  const t = shell.site.strings
  const byCountry = theme.figures.filter((c) => c.figures.total > 0)
  return (
    <PageShell {...shell} logo={LOGO}>
      <TopicView
        site={shell.site}
        kicker={t.themeKicker}
        title={theme.title}
        lede={theme.introduction ?? ''}
        image={theme.image}
        figures={sumFigures(byCountry.map((c) => c.figures))}
        byCountry={byCountry}
        claims={theme.claims}
        claimsTitle={t.themeClaims}
        countryNames={Object.fromEntries(theme.countries.map((c) => [c.code, c.name]))}
      />
    </PageShell>
  )
}
