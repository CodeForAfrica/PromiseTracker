import { isNotAvailable } from '@promisetracker/sdk'
import { fill, NotAvailableNotice, PageShell, sumFigures, TopicView } from '@promisetracker/ui'
import type { Metadata } from 'next'

import { findSite, getClaims, getTopic, LOGO, loadShell, orNotFound } from '@/data'
import { alternates } from '@/seo'

type Props = { params: Promise<{ lang: string; topic: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, topic } = await params
  const site = await findSite(lang)
  if (!site) return {}
  const found = await orNotFound(getTopic(lang, topic))
  return isNotAvailable(found)
    ? {}
    : { title: found.name, alternates: alternates(site, `/topics/${found.slug}`) }
}

/** The most claims one country lists on a topic page. The table pages through them. */
const PER_COUNTRY = 100

/**
 * A topic's page (section 10.2): the claims on the subject, with figures by
 * country, as the redesign's topic page.
 */
export default async function TopicPage({ params }: Props) {
  const { lang, topic: slug } = await params
  const shell = await loadShell(lang)
  const topic = await orNotFound(getTopic(lang, slug))
  if (isNotAvailable(topic)) {
    return (
      <PageShell {...shell} logo={LOGO}>
        <NotAvailableNotice site={shell.site} notAvailable={topic} path={`/topics/${slug}`} />
      </PageShell>
    )
  }
  const t = shell.site.strings
  const lists = await Promise.all(
    topic.countries.map(({ country }) =>
      orNotFound(getClaims(lang, country.code, { topic: topic.slug, limit: PER_COUNTRY })),
    ),
  )
  const countryNames = Object.fromEntries(
    topic.countries.map((c) => [c.country.code, c.country.name]),
  )
  return (
    <PageShell {...shell} logo={LOGO}>
      <TopicView
        site={shell.site}
        kicker={t.topicKicker}
        title={topic.name}
        lede={topic.description ?? fill(t.topicIntro, { topic: topic.name.toLowerCase() })}
        image={topic.image}
        figures={sumFigures(topic.countries.map((c) => c.figures))}
        byCountry={topic.countries.filter((c) => c.figures.total > 0)}
        claims={lists.flatMap((list) => list.items)}
        claimsTitle={t.topicPromises}
        countryNames={countryNames}
      />
    </PageShell>
  )
}
