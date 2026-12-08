import type {
  Actor,
  ClaimSummary,
  Figures,
  Page,
  RatingScale,
  SearchResults,
  SiteInfo,
  Topic,
} from '@promisetracker/contract'
import { resolveStrings } from '@promisetracker/plugin-site'
import {
  addFigures,
  CountryCards,
  EditorPageView,
  NotFoundNotice,
  SearchView,
  TopicHero,
} from '@promisetracker/ui'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { groupOf } from '../../packages/ui/src/editorPage'

/**
 * The browsing pages in the redesign's layout (section 10.2): search, a
 * topic, an editor page and the not-found page render what they are handed.
 */

const scale: RatingScale = {
  id: 'scale',
  name: 'Promises',
  bestValue: 5,
  worstValue: 0,
  tiers: [
    { slug: 'kept', label: 'Promise kept', colour: '#17694e' },
    { slug: 'not-kept', label: 'Not kept', colour: '#b42318' },
  ],
  ratings: [
    {
      slug: 'completed',
      label: 'Completed',
      definition: 'Done as promised.',
      tier: 'kept',
      colour: '#17694e',
      textColour: '#ffffff',
      value: 5,
      needsDeadline: false,
      isStarting: false,
      retired: false,
    },
    {
      slug: 'stalled',
      label: 'Stalled',
      definition: null,
      tier: 'not-kept',
      colour: '#b42318',
      textColour: '#ffffff',
      value: 1,
      needsDeadline: true,
      isStarting: false,
      retired: false,
    },
  ],
}

const site = (extra: Partial<SiteInfo> = {}): SiteInfo => ({
  name: 'PromiseTracker',
  locale: 'en',
  defaultLanguage: 'en',
  languages: [{ code: 'en', label: 'English', rtl: false }],
  description: null,
  explainer: null,
  strings: resolveStrings('en', null),
  navigation: [],
  footer: { about: null, links: [] },
  ratingScales: [scale],
  picks: { featuredClaim: null, inFocus: null, featuredArea: null },
  sections: {},
  partners: [],
  sisterTools: [],
  ...extra,
})

const html = (element: ReactElement | null) => (element ? renderToStaticMarkup(element) : '')

const figures = (completed: number, stalled: number): Figures => ({
  total: completed + stalled,
  form: completed + stalled >= 5 ? 'percentages' : 'counts',
  byRating: { completed, stalled },
  byTier: {},
})

const kenya = { code: 'ke', name: 'Kenya', region: null }

describe('the search page', () => {
  const results: SearchResults = {
    query: 'Kibra',
    places: [
      {
        country: 'ke',
        area: { slug: 'kibra', name: 'Kibra', type: 'constituency' },
        representatives: [
          {
            office: { slug: 'president', name: 'President', shortName: null },
            area: null,
            holders: [{ slug: 'ruto', name: 'Ann Ruto', kind: 'person', image: null, party: null }],
          },
        ],
      },
    ],
    actors: [{ title: 'Kibra Forward', url: '/ke/e/kibra-forward', country: 'ke' }],
    claims: [
      { title: 'Roads', url: '/ke/p/roads', country: 'ke' },
      { title: 'Not read', url: '/ke/p/other', country: 'ke' },
    ],
    topics: [],
    total: 4,
  }
  const actor = { slug: 'ruto', name: 'Ann Ruto', seats: [], record: figures(4, 2) } as Pick<
    Actor,
    'slug' | 'name' | 'seats' | 'record'
  >
  const claim: ClaimSummary = {
    slug: 'roads',
    title: 'Roads',
    country: 'ke',
    actor: { slug: 'ruto', name: 'Ann Ruto', kind: 'person' },
    topic: null,
    rating: scale.ratings[0] ?? null,
    ratingScale: 'scale',
    saidOn: null,
    deadline: null,
    deadlineText: null,
    image: null,
  }

  it('shows the place as a card, its people with their records, and the claims as rows', () => {
    const out = html(
      SearchView({
        site: site(),
        query: 'Kibra',
        results,
        countries: [kenya],
        people: [{ country: 'ke', actor: actor as Actor }],
        claims: [claim],
      }),
    )
    expect(out).toContain('The place itself')
    expect(out).toContain('href="/en/ke/kibra"')
    expect(out).toContain('Open the page for Kibra')
    // The president's seat is the whole country.
    expect(out).toContain('President')
    expect(out).toContain('Kenya')
    expect(out).toContain('6 claims')
    expect(out).toContain('67% promise kept')
    expect(out).toContain('Claims mentioning “Kibra”')
    expect(out).toContain('href="/en/ke/p/roads"')
    // A result not read in full is still listed by its title.
    expect(out).toContain('href="/en/ke/p/other"')
    expect(out).toContain('href="/en/ke/e/kibra-forward"')
    // The box works without a script.
    expect(out).toContain('action="/en/search"')
  })

  it('before a search, shows the box and what to search for', () => {
    const out = html(SearchView({ site: site(), query: '', results: null }))
    expect(out).toContain('Search the record')
    expect(out).not.toContain('The place itself')
  })
})

describe('the topic page', () => {
  const topic: Topic = {
    slug: 'water',
    name: 'Water',
    colour: null,
    parent: null,
    description: 'Piped water and boreholes.',
    children: [],
    countries: [{ country: kenya, figures: figures(3, 3) }],
  }

  it('adds the countries’ figures together', () => {
    const sum = addFigures([figures(1, 1), figures(4, 2)])
    expect(sum).toMatchObject({ total: 8, form: 'percentages', byRating: { completed: 5 } })
    expect(addFigures([figures(1, 1)]).form).toBe('counts')
  })

  it('puts the topic’s figures in its hero and a card for each country', () => {
    const hero = html(
      TopicHero({ site: site(), topic, image: { url: '/m.jpg', alt: '', credit: null } }),
    )
    expect(hero).toContain('Water')
    expect(hero).toContain('Piped water and boreholes.')
    expect(hero).toContain('src="/m.jpg"')
    expect(hero).toContain('50%')
    const thin = html(
      TopicHero({
        site: site(),
        topic: { ...topic, countries: [{ country: kenya, figures: figures(1, 1) }] },
      }),
    )
    expect(thin).toContain('2 claims')
    expect(thin).not.toContain('<dl')
    const cards = html(CountryCards({ site: site(), topic: 'water', countries: topic.countries }))
    expect(cards).toContain('href="/en/topics/water?country=ke"')
    expect(cards).toContain('6 claims')
  })
})

describe('an editor page', () => {
  it('names a page from the navigation over its title', () => {
    const page: Page = {
      title: 'How a rating is decided',
      path: 'methodology',
      summary: null,
      link: null,
      body: null,
      image: { url: '/m.jpg', alt: '', credit: null },
      parents: [],
      children: [],
    }
    const out = html(
      EditorPageView({
        site: site({ navigation: [{ label: 'Methodology', url: '/methodology' }] }),
        page,
      }),
    )
    expect(out).toContain('Methodology')
  })

  it('sets a section of short sub-sections as a labelled group, side by side', () => {
    const group =
      '<h3>No candidates</h3><p>Only those in office.</p><h3>One source</h3><p>Cited.</p>'
    expect(groupOf({ html: group })?.map((s) => s.heading)).toEqual(['No candidates', 'One source'])
    expect(groupOf({ html: `<p>Intro.</p>${group}` })).toBeNull()
    expect(groupOf({ html: '<h3>Only one</h3><p>Text.</p>' })).toBeNull()
    const out = html(
      EditorPageView({
        site: site(),
        page: {
          title: 'Method',
          path: 'method',
          summary: null,
          link: null,
          body: `<h2>What we will not do</h2>${group}`,
          image: null,
          parents: [],
          children: [],
        },
      }),
    )
    expect(out).toContain('tracking-[.18em]')
    expect(out).toContain('>What we will not do</h2>')
    expect(out).toContain('>No candidates</h3>')
  })
})

describe('the not-found page', () => {
  it('offers search and the way home', () => {
    const out = html(NotFoundNotice({ site: site() }))
    expect(out).toContain('href="/en/search"')
    expect(out).toContain('href="/en"')
  })
})
