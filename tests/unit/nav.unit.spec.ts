import type { CountryListItem, SiteInfo } from '@promisetracker/contract'
import { resolveStrings } from '@promisetracker/plugin-site'
import { NavLinks, navCountries, SiteHeader, StickyBar } from '@promisetracker/ui'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

/**
 * The top bar offers only countries with published claims, the most first. It
 * names three and puts the rest under More, so it stays on one line however
 * many countries the site runs in.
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

const country = (code: string, name: string, claims: number): CountryListItem => ({
  code,
  name,
  region: null,
  claims,
})
// In the API's order, by code.
const countries = [
  country('cv', 'Cape Verde', 0),
  country('ke', 'Kenya', 6),
  country('ng', 'Nigeria', 1),
  country('sn', 'Senegal', 2),
  country('tz', 'Tanzania', 4),
  country('ug', 'Uganda', 0),
]

const render = (list: readonly CountryListItem[], active?: string) =>
  renderToStaticMarkup(
    createElement(NavLinks, { site, countries: list, ...(active ? { active } : {}) }),
  )

/** The names of the top bar's own links, before any dropdown. */
const topLinks = (html: string) =>
  [
    ...(html.split('<div class="group')[0] ?? '').matchAll(/<a [^>]*>(?:<[^>]+>)*([^<]+)<\/a>/g),
  ].map((m) => m[1])

const dropdown = (html: string) => html.slice(html.indexOf('<div class="group'))

describe('the top bar’s countries', () => {
  it('offers countries with claims, the most first', () => {
    expect(navCountries(countries).map((c) => c.code)).toEqual(['ke', 'tz', 'sn', 'ng'])
  })

  it('names the first three, and puts the rest under More', () => {
    const html = render(countries)
    expect(topLinks(html)).toEqual(['Kenya', 'Tanzania', 'Senegal'])
    expect(html).toContain('>More<')
    expect(dropdown(html)).toContain('href="/en/ng"')
    expect(dropdown(html)).not.toContain('href="/en/ke"')
    // The editor's links still follow the countries.
    expect(html).toContain('href="/en/methodology"')
  })

  it('leaves out countries with no claims, and More when nothing is left for it', () => {
    const html = render(countries.filter((c) => c.code !== 'ng'))
    expect(topLinks(html)).toEqual(['Kenya', 'Tanzania', 'Senegal', 'Methodology'])
    expect(html).not.toContain('>More<')
    expect(html).not.toContain('href="/en/cv"')
    expect(html).not.toContain('href="/en/ug"')
  })

  it('on a country’s pages, keeps that country, with the others that have claims in its dropdown', () => {
    const html = render(countries, 'sn')
    expect(html).toContain('aria-current="page"')
    expect(html).not.toContain('>More<')
    for (const code of ['ke', 'tz', 'ng']) expect(dropdown(html)).toContain(`href="/en/${code}"`)
    expect(html).not.toContain('href="/en/cv"')
  })

  it('on the pages of a country with no claims, still shows that country', () => {
    const html = render([country('ke', 'Kenya', 0), country('ug', 'Uganda', 0)], 'ug')
    expect(html).toContain('aria-current="page"')
    expect(html).toContain('Uganda')
    // No other country has claims, so there is no dropdown.
    expect(html).not.toContain('<div class="group')
  })
})

describe('the bar that stays at the top as the homepage scrolls', () => {
  it('runs the width of the window, however wide', () => {
    const props: Parameters<typeof StickyBar>[0] = { watchId: 'x', children: 'Bar' }
    const out = renderToStaticMarkup(createElement(StickyBar, props))
    expect(out).toContain('fixed inset-x-0 top-0')
    expect(out).not.toContain('1366px')
  })
})

describe('the header on every other page', () => {
  const header = (overlay: boolean) =>
    renderToStaticMarkup(
      createElement(SiteHeader, { site, countries, logo: '/logo.svg', overlay }),
    ).match(/<header class="([^"]*)"/)?.[1]

  it('stays at the top as the page scrolls, while the homepage’s masthead scrolls away', () => {
    expect(header(false)).toContain('sticky top-0')
    expect(header(true)).not.toContain('sticky')
  })
})
