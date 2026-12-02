import type { CountrySummary, SiteInfo } from '@promisetracker/contract'
import { resolveStrings } from '@promisetracker/plugin-site'
import { NavLinks } from '@promisetracker/ui'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

/**
 * The top bar names the first three countries and puts the rest under More,
 * so it stays on one line however many countries the site runs in.
 */

const site: SiteInfo = {
  name: 'PromiseTracker',
  locale: 'en',
  defaultLanguage: 'en',
  languages: [{ code: 'en', label: 'English', rtl: false }],
  description: null,
  explainer: null,
  strings: resolveStrings('en', null),
  navigation: [{ label: 'Methodology', url: '/methodology' }],
  footer: { about: null, links: [] },
  ratingScales: [],
  picks: { featuredClaim: null, inFocus: null, featuredArea: null },
  sections: {},
  partners: [],
  sisterTools: [],
}

const country = (code: string, name: string): CountrySummary => ({ code, name, region: null })
const five = [
  country('ke', 'Kenya'),
  country('sn', 'Senegal'),
  country('tz', 'Tanzania'),
  country('ug', 'Uganda'),
  country('ng', 'Nigeria'),
]

const render = (countries: readonly CountrySummary[], active?: string) =>
  renderToStaticMarkup(createElement(NavLinks, { site, countries, ...(active ? { active } : {}) }))

/** The names of the top bar's own links, before any dropdown. */
const topLinks = (html: string) =>
  [
    ...(html.split('<div class="group')[0] ?? '').matchAll(/<a [^>]*>(?:<[^>]+>)*([^<]+)<\/a>/g),
  ].map((m) => m[1])

describe('the top bar’s countries', () => {
  it('names the first three, and puts the rest under More', () => {
    const html = render(five)
    expect(topLinks(html)).toEqual(['Kenya', 'Senegal', 'Tanzania'])
    expect(html).toContain('>More<')
    const dropdown = html.slice(html.indexOf('<div class="group'))
    expect(dropdown).toContain('href="/en/ug"')
    expect(dropdown).toContain('href="/en/ng"')
    expect(dropdown).not.toContain('href="/en/ke"')
    // The editor's links still follow the countries.
    expect(html).toContain('href="/en/methodology"')
  })

  it('shows no More with three countries or fewer', () => {
    const html = render(five.slice(0, 3))
    expect(topLinks(html)).toEqual(['Kenya', 'Senegal', 'Tanzania', 'Methodology'])
    expect(html).not.toContain('>More<')
  })

  it('on a country’s pages, keeps that country with every other one in its dropdown', () => {
    const html = render(five, 'ug')
    expect(html).toContain('aria-current="page"')
    expect(html).not.toContain('>More<')
    for (const code of ['ke', 'sn', 'tz', 'ng']) expect(html).toContain(`href="/en/${code}"`)
  })
})
