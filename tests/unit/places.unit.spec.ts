import type {
  Area,
  Country,
  CountrySummary,
  Figures,
  PlaceResult,
  SearchResults,
} from '@promisetracker/contract'
import {
  AreaHero,
  AreaPeople,
  AreaPromises,
  AreaSeatsOnly,
  CountryFeature,
  CountryHero,
  CountrySnapshot,
  fill,
  keptFigure,
  NavLinks,
  OfficialRow,
  PartyRow,
  PastRow,
  SearchView,
  SeatView,
  SiteHeader,
  searchPath,
  WhoIsDelivering,
} from '@promisetracker/ui'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'

import { settingsHref } from '../../packages/ui/src/paths'
import {
  actorSummary,
  claimSummary,
  figures,
  governor,
  html,
  nairobi,
  person,
  photo,
  president,
  site,
  strings as t,
  text,
} from './fixtures'

/**
 * The pages about places (sections 10.2 to 10.4 and 11.2): a country, an
 * area and a seat, search, and the masthead's navigation.
 */

const kenya = (extra: Partial<Country> = {}): Country => ({
  code: 'ke',
  name: 'Kenya',
  region: null,
  image: null,
  figures: figures('counts'),
  officials: 0,
  about: null,
  defaultLanguage: null,
  lastReviewedAt: null,
  parties: [],
  counts: { currentHolders: 12, pastTerms: 1, articles: 0 },
  picks: { actors: [], claims: [] },
  ...extra,
})

const area = (extra: Partial<Area> = {}): Area => ({
  ...nairobi,
  ancestors: [
    { slug: 'ke', name: 'Kenya', type: 'country' },
    { slug: 'central', name: 'Central Region', type: 'Region' },
  ],
  seats: [],
  hasPage: true,
  children: 0,
  image: null,
  description: null,
  figures: figures('counts'),
  officials: 0,
  ...extra,
})

const empty: Figures = { total: 0, form: 'counts', byRating: {}, byTier: {} }

describe('the country page', () => {
  it('gives a one-line tally below the threshold', () => {
    const out = text(
      html(
        CountryHero({
          site: site(),
          country: kenya({ officials: 1, lastReviewedAt: '2024-06-01', about: 'East Africa.' }),
        }),
      ),
    )
    expect(out).toContain(
      [
        fill(t.cardPromises, { n: '4' }),
        t.officialOne,
        fill(t.homeReviewed, { date: '1 June 2024' }),
      ].join(' · '),
    )
    // The review date is in the tally, so the lede does not repeat it.
    expect(out).toContain('East Africa.')
    expect(out).not.toContain(fill(t.countryLastReviewed, { date: '1 June 2024' }))
    expect(out).not.toContain(t.statPromises)
    const bare = html(CountryHero({ site: site(), country: kenya({ figures: empty }) }))
    expect(bare).not.toContain('tracking-[.1em] text-line-2 uppercase')
    // The flag is an image too, so the photograph is told apart by its size.
    expect(bare).not.toContain('sizes="100vw"')
  })

  it('gives the figures above the threshold, as a percentage', () => {
    const out = html(
      CountryHero({
        site: site(),
        country: kenya({
          figures: figures('percentages'),
          officials: 7,
          lastReviewedAt: '2024-06-01',
          image: photo(),
        }),
      }),
    )
    expect(out).toContain('sizes="100vw"')
    expect(text(out)).toContain(fill(t.countryLastReviewed, { date: '1 June 2024' }))
    expect(text(out)).toContain(`${t.statOfficials} 7 ${t.statKept} 75%`)
    expect(keptFigure(site(), figures('counts'))).toBe('3')
    expect(keptFigure(site(), figures('percentages'))).toBe('75%')
  })

  it('names how many officials it tracks, and is left out with none', () => {
    const one = text(
      html(
        CountryFeature({
          site: site(),
          country: kenya(),
          people: [{ actor: actorSummary(), claims: [claimSummary()] }],
        }),
      ),
    )
    expect(one).toContain(t.countryTrackingOne)
    expect(one).toContain('Build 5000 homes in Kibra')
    const many = text(
      html(
        CountryFeature({
          site: site(),
          country: kenya(),
          people: [
            { actor: actorSummary(), claims: [] },
            { actor: actorSummary({ slug: 'other', name: 'Other' }), claims: [] },
          ],
        }),
      ),
    )
    expect(many).toContain(t.countryTrackingMany)
    expect(html(CountryFeature({ site: site(), country: kenya(), people: [] }))).toBe('')
  })

  it('puts the snapshot on a grey band only for a full record', () => {
    const child = createElement('p', null, 'Snapshot')
    expect(html(CountrySnapshot({ country: kenya({ figures: empty }), children: child }))).toBe('')
    expect(html(CountrySnapshot({ country: kenya(), children: child }))).not.toContain('bg-surface')
    expect(
      html(
        CountrySnapshot({ country: kenya({ figures: figures('percentages') }), children: child }),
      ),
    ).toContain('bg-surface')
  })
})

describe('who is delivering', () => {
  const party = {
    party: { slug: 'odm', name: 'ODM', kind: 'party' as const },
    note: 'Its own manifesto.',
    figures: figures('counts'),
  }
  const past = actorSummary({
    slug: 'former',
    name: 'Former Governor',
    stage: 'past',
    // They hold another seat now; the row shows the one their ended term was in.
    seats: [president],
    term: { startsOn: '2013-03-27', endsOn: '2017-08-21', seat: governor },
  })

  it('lists officials, parties and past administrations, each by its rule', () => {
    const out = html(
      WhoIsDelivering({
        site: site(),
        country: kenya({ parties: [party] }),
        current: [actorSummary({ seats: [governor], record: figures('percentages') })],
        past: [past],
        delivering: true,
        allOfficials: true,
      }),
    )
    const shown = text(out)
    expect(shown).toContain(t.whoIsDelivering)
    expect(out).toContain('href="/en/ke/officials"')
    expect(shown).toContain(fill(t.countryAllOfficials, { n: '12' }))
    expect(shown).toContain('Achieng Wekesa')
    expect(shown).toContain('ODM')
    expect(shown).toContain('Its own manifesto.')
    expect(shown).toContain(`${t.countryPastAdmin} · Governor · Nairobi County`)
    expect(shown).not.toContain('President')
    expect(shown).toContain('2013 – 2017')
  })

  it('is titled Past administrations without the officials, and left out with nothing', () => {
    const out = text(
      html(
        WhoIsDelivering({
          site: site(),
          country: kenya({ parties: [party] }),
          current: [actorSummary()],
          past: [past],
          delivering: false,
          allOfficials: false,
        }),
      ),
    )
    expect(out).toContain(t.pastAdministrations)
    expect(out).not.toContain('ODM')
    expect(
      html(
        WhoIsDelivering({
          site: site(),
          country: kenya(),
          current: [],
          past: [],
          delivering: true,
          allOfficials: false,
        }),
      ),
    ).toBe('')
  })

  it('shows a row for each kind of person, with the term still running', () => {
    const current = html(
      OfficialRow({
        site: site(),
        code: 'ke',
        actor: actorSummary({ image: photo(), seats: [president] }),
        countryName: 'Kenya',
      }),
    )
    expect(current).toContain('<img')
    expect(text(current)).toContain('President · Kenya')
    expect(text(current)).toContain(fill(t.cardKeptOf, { k: '3', n: '4' }))
    const running = text(
      html(
        PastRow({
          site: site(),
          code: 'ke',
          actor: actorSummary({ term: { startsOn: '2022-08-25', endsOn: null, seat: null } }),
        }),
      ),
    )
    expect(running).toContain(`2022 – ${t.present}`)
    const unknown = text(html(PastRow({ site: site(), code: 'ke', actor: actorSummary() })))
    expect(unknown).not.toContain('–')
    const quiet = text(
      html(PartyRow({ site: site(), party: { ...party, note: null }, countryName: 'Kenya' })),
    )
    expect(quiet).toContain(fill(t.countryOfKept, { n: '4' }))
    expect(quiet).not.toContain('manifesto')
  })
})

describe('an area and a seat', () => {
  const place = { site: site(), country: { code: 'ke', name: 'Kenya' } }

  it('leads from the country through the areas above it', () => {
    const out = html(AreaHero({ ...place, area: area({ officials: 1 }) }))
    expect(out).toContain('href="/en/ke"')
    expect(out).toContain('href="/en/ke/central"')
    // The whole-country area is the country, so it is not listed twice.
    expect(out).not.toContain('href="/en/ke/ke"')
    expect(text(out)).toContain(fill(t.areaOnePerson, { area: 'Nairobi County' }))
    expect(text(out)).not.toContain(t.areaSnapshot)
  })

  it('combines several people’s figures, as a percentage or a count', () => {
    const full = html(
      AreaHero({
        ...place,
        area: area({
          officials: 3,
          figures: figures('percentages'),
          description: 'The capital.',
          image: photo(),
        }),
      }),
    )
    expect(full).toContain('<img')
    expect(text(full)).toContain('The capital.')
    expect(text(full)).toContain(
      `75% ${fill(t.cardAreaKept, { promises: fill(t.cardPromises, { n: '4' }), k: 'three' })}`,
    )
    expect(full).toContain('shadow-none!')
    const thin = html(
      AreaHero({
        ...place,
        area: area({
          officials: 2,
          figures: { ...figures('counts'), total: 1, byRating: { completed: 1 } },
        }),
      }),
    )
    expect(text(thin)).toContain(`1 ${fill(t.cardAreaKept, { promises: t.cardPromise, k: 'two' })}`)
    expect(thin).not.toContain('shadow-none!')
  })

  it('leaves out the people and promises with none, and names an empty seat', () => {
    const people = { site: site(), code: 'ke', countryName: 'Kenya', title: 'Who answers' }
    expect(html(AreaPeople({ ...people, actors: [] }))).toBe('')
    expect(text(html(AreaPeople({ ...people, actors: [actorSummary()] })))).toContain('Who answers')
    const promises = { site: site(), area: area(), total: 9, countryName: 'Kenya' }
    expect(html(AreaPromises({ ...promises, claims: [] }))).toBe('')
    const listed = text(html(AreaPromises({ ...promises, claims: [claimSummary()] })))
    expect(listed).toContain(fill(t.areaPromisesFor, { area: 'Nairobi County' }))
    expect(listed).toContain(fill(t.areaAllN, { n: '9' }))
    const seat = { office: governor.office, holdersPerSeat: 1, holders: [], area: nairobi }
    expect(
      text(html(SeatView({ site: site(), code: 'ke', seat, holders: [], countryName: 'Kenya' }))),
    ).toContain(`Governor, Nairobi County ${t.noHolder}`)
    expect(
      text(
        html(
          SeatView({
            site: site(),
            code: 'ke',
            seat,
            holders: [actorSummary({ seats: [governor] })],
            countryName: 'Kenya',
          }),
        ),
      ),
    ).toContain('Achieng Wekesa')
  })

  it('names each seat of an area without a page, held or not', () => {
    const holder = {
      slug: 'achieng-wekesa',
      name: 'Achieng Wekesa',
      kind: 'person' as const,
      image: null,
      party: null,
    }
    const out = text(
      html(
        AreaSeatsOnly({
          site: site(),
          code: 'ke',
          area: area({
            seats: [
              { office: governor.office, holdersPerSeat: 1, holders: [holder] },
              {
                office: { slug: 'mca', name: 'Member', shortName: null },
                holdersPerSeat: 1,
                holders: [],
              },
            ],
          }),
          actors: [actorSummary({ seats: [governor] })],
          countryName: 'Kenya',
        }),
      ),
    )
    expect(out).toContain(fill(t.seatsInArea, { area: 'Nairobi County' }))
    expect(out).toMatch(/Governor .*Achieng Wekesa/)
    expect(out).toContain(`Member ${t.noHolder}`)
  })
})

describe('search', () => {
  const holder = (slug: string, name: string) => ({
    slug,
    name,
    kind: 'person' as const,
    image: null,
    party: slug === 'a' ? { slug: 'odm', name: 'ODM', kind: 'party' as const } : null,
  })
  const county: PlaceResult = {
    country: 'ke',
    area: nairobi,
    representatives: [
      { ...governor, holders: [holder('a', 'Ann Gov')] },
      { ...president, holders: [holder('b', 'Ben Pres')] },
    ],
  }
  const nation: PlaceResult = {
    country: 'sn',
    area: { slug: 'sn', name: 'Senegal', type: 'country' },
    representatives: [{ ...president, holders: [holder('b', 'Ben Pres')] }],
  }
  const results = (extra: Partial<SearchResults> = {}): SearchResults => ({
    query: 'nairobi',
    places: [],
    actors: [],
    claims: [],
    topics: [],
    total: 0,
    ...extra,
  })
  const view = (extra: Partial<Parameters<typeof SearchView>[0]> = {}) =>
    html(
      SearchView({
        site: site(),
        query: 'nairobi',
        results: null,
        people: [],
        claims: [],
        suggestions: [],
        countryNames: { ke: 'Kenya' },
        ...extra,
      }),
    )

  it('offers things to try before a search', () => {
    const out = view({ suggestions: ['Nairobi County', 'Housing'] })
    expect(text(out)).toContain(t.searchIntro)
    expect(out).toContain(`href="${searchPath('en', 'Nairobi County')}"`)
    expect(searchPath('en')).toBe('/en/search')
    expect(view()).not.toContain(t.searchTry)
  })

  it('says when nothing matched', () => {
    const out = text(view({ results: results() }))
    expect(out).toContain(fill(t.searchNothing, { q: 'nairobi' }))
    expect(out).not.toContain(t.searchPlaceItself)
  })

  it('shows the place, who represents it, people, promises and topics', () => {
    const out = html(
      SearchView({
        site: site(),
        query: 'nairobi',
        results: results({
          places: [county, nation],
          actors: [{ title: 'Achieng Wekesa', url: '/ke/e/achieng-wekesa', country: 'ke' }],
          claims: [
            { title: 'Build 5000 homes in Kibra', url: '/ke/p/kibra-housing', country: 'ke' },
            { title: 'Water', url: '/ke/p/water', country: 'ke' },
          ],
          topics: [{ title: 'Housing', url: '/topics/housing', country: null }],
          total: 6,
        }),
        people: [person],
        claims: [claimSummary()],
        suggestions: ['ignored'],
        countryNames: { ke: 'Kenya' },
      }),
    )
    const shown = text(out)
    expect(shown).toContain(
      fill(t.searchFound, {
        q: 'nairobi',
        places: fill(t.searchPlaceMany, { n: '2' }),
        people: t.searchPersonOne,
        claims: fill(t.cardPromises, { n: '2' }),
      }),
    )
    expect(shown).toContain(fill(t.searchPlaceIn, { country: 'Kenya' }))
    expect(shown).toContain(fill(t.searchSeats, { n: '2' }))
    expect(shown).toContain(fill(t.searchSeatsAnswer, { n: '2' }))
    expect(shown).toContain(t.searchSeatAnswers)
    expect(out).toContain('href="/en/ke/nairobi-county"')
    expect(out).toContain('href="/en/sn"')
    // Someone who answers for two places is shown once.
    expect(shown.match(/Ben Pres/g)).toHaveLength(1)
    expect(shown).toContain('Governor · Nairobi County Ann Gov ODM')
    expect(shown).toContain('President · Kenya Ben Pres')
    expect(shown).toContain(fill(t.searchPeopleMatching, { q: 'nairobi' }))
    expect(shown).toContain(fill(t.searchMentioning, { q: 'nairobi' }))
    // The claims table has no filters on the search page.
    expect(out).not.toContain(`>${t.filterRating}</option>`)
    expect(out).toContain('href="/en/topics/housing"')
    expect(shown).not.toContain('ignored')
  })

  it('counts one place and one seat in the singular', () => {
    const single: PlaceResult = { ...nation, representatives: nation.representatives }
    const shown = text(
      view({
        results: results({
          places: [single],
          actors: [
            { title: 'A', url: '/sn/e/a', country: 'sn' },
            { title: 'B', url: '/sn/e/b', country: 'sn' },
          ],
          claims: [{ title: 'C', url: '/sn/p/c', country: 'sn' }],
          total: 4,
        }),
      }),
    )
    expect(shown).toContain(
      fill(t.searchFound, {
        q: 'nairobi',
        places: t.searchPlaceOne,
        people: fill(t.searchPersonMany, { n: '2' }),
        claims: t.cardPromise,
      }),
    )
    expect(shown).toContain(t.searchSeat)
    expect(shown).not.toContain(fill(t.searchPlaceIn, { country: 'SN' }))
    expect(shown).toContain('President · SN Ben Pres')
  })
})

describe('the masthead', () => {
  const countries: CountrySummary[] = [
    { ...kenya(), code: 'ke', name: 'Kenya' },
    { ...kenya(), code: 'sn', name: 'Senegal' },
  ]
  const bilingual = site({
    languages: [
      { code: 'en', label: 'English', rtl: false },
      { code: 'fr', label: 'Français', rtl: false },
    ],
    navigation: [
      { label: 'Methodology', url: '/methodology' },
      { label: 'In French', url: '/fr/about' },
      { label: 'PesaCheck', url: 'https://pesacheck.org' },
    ],
  })

  it('gives the editor’s links the page’s language', () => {
    const out = html(SiteHeader({ site: bilingual, countries, logo: '/logo.png' }))
    expect(out).toContain('href="/en/methodology"')
    expect(out).toContain('href="/fr/about"')
    expect(out).toContain('href="https://pesacheck.org"')
    expect(out).toContain('href="/en/search"')
    // Two languages, so the switch shows.
    expect(out).toContain('hrefLang="fr"')
    expect(settingsHref('en', '//cdn.example.org/x')).toBe('//cdn.example.org/x')
    expect(settingsHref('en', '/en/about')).toBe('/en/about')
    expect(settingsHref('fr', '/about', [])).toBe('/fr/about')
  })

  it('shows the country a page belongs to, with the others in its menu', () => {
    const out = html(SiteHeader({ site: bilingual, countries, logo: '/logo.png', active: 'ke' }))
    expect(text(out)).toContain(t.otherCountries)
    expect(out).toContain('aria-current="page"')
    const alone = html(
      SiteHeader({
        site: site(),
        countries: countries.slice(0, 1),
        logo: '/logo.png',
        active: 'ke',
        overlay: true,
        search: false,
      }),
    )
    expect(text(alone)).not.toContain(t.otherCountries)
    expect(alone).toContain('border-ink/10')
    expect(alone).not.toContain('href="/en/search"')
  })

  it('has no navigation with no countries or links, and a one-line bar when compact', () => {
    const bare = html(SiteHeader({ site: site(), countries: [], logo: '/logo.png' }))
    expect(bare).not.toContain('<nav')
    const compact = html(
      createElement(NavLinks, { site: bilingual, countries, active: 'ke', compact: true }),
    )
    expect(text(compact)).not.toContain(t.otherCountries)
    expect(compact).toContain('href="/en/sn"')
    expect(compact).toContain('aria-current="page"')
    const linksOnly = html(createElement(NavLinks, { site: bilingual, countries: [] }))
    expect(linksOnly).toContain('href="/en/methodology"')
    expect(linksOnly).not.toContain('w-px')
  })
})
