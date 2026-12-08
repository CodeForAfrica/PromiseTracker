import type {
  Actor,
  ActorSummary,
  Area,
  ClaimSummary,
  Figures,
  RatingScale,
  SiteInfo,
} from '@promisetracker/contract'
import { resolveStrings } from '@promisetracker/plugin-site'
import {
  ArchivedBanner,
  AreaHero,
  answeringFor,
  ClaimTable,
  combinedRecord,
  OfficialsFilters,
  OfficialsTable,
  RecordSoFar,
  Representatives,
} from '@promisetracker/ui'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

/**
 * The officials list, the area page and the official page's tables in the
 * redesign's layout (sections 10.2, 10.4, 11.1 and 11.2): each renders what it
 * is handed, and the filters work as plain links and a form.
 */

const scale: RatingScale = {
  id: 'scale',
  name: 'Promises',
  bestValue: 5,
  worstValue: 0,
  tiers: [
    { slug: 'kept', label: 'Kept', colour: '#17694e' },
    { slug: 'not-kept', label: 'Not kept', colour: '#b42318' },
  ],
  ratings: [
    {
      slug: 'completed',
      label: 'Completed',
      definition: null,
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
      needsDeadline: false,
      isStarting: true,
      retired: false,
    },
  ],
}

const site: SiteInfo = {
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
}

const html = (element: ReactElement | null) => (element ? renderToStaticMarkup(element) : '')

const figures = (form: Figures['form']): Figures => ({
  total: 4,
  form,
  byRating: { completed: 3, stalled: 1 },
  byTier: {},
})

const nairobi = { slug: 'nairobi-county', name: 'Nairobi County', type: 'county' }
const governor = { slug: 'governor', name: 'Governor', shortName: null }
const president = { slug: 'president', name: 'President', shortName: null }

const summary = (slug: string, extra: Partial<ActorSummary> = {}): ActorSummary => ({
  slug,
  name: slug === 'achieng' ? 'Achieng Wekesa' : 'Daniel Ochieng',
  kind: 'person',
  image: null,
  party: { slug: 'kna', name: 'Kenya National Alliance', kind: 'party' },
  stage: 'current',
  seats: [{ office: governor, area: nairobi }],
  ...extra,
})

const person = (slug: string, record: Figures): Actor =>
  ({ ...summary(slug), record, terms: [] }) as unknown as Actor

describe('the officials list', () => {
  it('shows each person with their place, bar and share, or the count below the threshold', () => {
    const out = html(
      OfficialsTable({
        site,
        code: 'ke',
        country: 'Kenya',
        rows: [
          { actor: summary('achieng'), record: figures('percentages') },
          {
            actor: summary('daniel', { seats: [{ office: president, area: null }] }),
            record: figures('counts'),
          },
        ],
      }),
    )
    expect(out).toContain('href="/en/ke/e/achieng"')
    expect(out).toContain('href="/en/ke/nairobi-county"')
    expect(out).toContain('75%')
    expect(out).toContain('role="img"')
    // A national seat answers for the country.
    expect(out).toContain('Kenya')
    expect(out).toContain('3 of 4 kept')
  })

  it('names each filter in force as a chip that removes it, and keeps the others', () => {
    const out = html(
      OfficialsFilters({
        site,
        path: '/en/ke/officials',
        offices: [{ value: 'governor', label: 'Governor' }],
        areas: [{ value: 'nairobi-county', label: 'Nairobi County' }],
        parties: [],
        selected: { office: 'governor', area: 'nairobi-county', party: '', sort: 'office' },
        total: 2,
      }),
    )
    expect(out).toContain('Office: Governor')
    expect(out).toContain('aria-label="Remove filter Governor"')
    expect(out).toContain('href="/en/ke/officials?area=nairobi-county"')
    expect(out).toContain('href="/en/ke/officials?office=governor"')
    expect(out).toContain('Clear all')
    expect(out).toContain('>2<')
    // No parties, no party filter.
    expect(out).not.toContain('name="party"')
  })
})

describe('the area page', () => {
  const kibra = { slug: 'kibra', name: 'Kibra', type: 'constituency' }
  const mp = { slug: 'mp', name: 'Member of Parliament', shortName: null }
  const area = {
    ...nairobi,
    ancestors: [{ slug: 'kenya', name: 'Kenya', type: 'country' }],
    seats: [],
    // As the API sends them: the president first, then down.
    representatives: [
      { office: president, area: null, holders: [summary('daniel')] },
      { office: governor, area: nairobi, holders: [summary('achieng')] },
      { office: { slug: 'senator', name: 'Senator', shortName: null }, area: nairobi, holders: [] },
      { office: mp, area: kibra, holders: [summary('njeri')] },
    ],
    hasPage: true,
    children: 1,
    image: { url: '/media/nairobi.jpg', alt: '', credit: 'Unsplash' },
  } as unknown as Area
  const people = [
    person('daniel', figures('counts')),
    person('achieng', figures('percentages')),
    person('njeri', figures('counts')),
  ]
  const answering = answeringFor(area, people)
  const country = { code: 'ke', name: 'Kenya' }

  it('puts the place’s own seats first, then those inside it, and the country’s last', () => {
    expect(answering.map((a) => [a.actor.slug, a.reach])).toEqual([
      ['achieng', 'here'],
      ['njeri', 'inside'],
      ['daniel', 'above'],
    ])
    // A holder whose record could not be read is left out.
    expect(answeringFor(area, people.slice(1)).map((a) => a.actor.slug)).toEqual([
      'achieng',
      'njeri',
    ])
  })

  it('adds up the place’s own record for the snapshot, and says who answers from where', () => {
    const sum = combinedRecord(people)
    expect(sum.total).toBe(12)
    expect(sum.form).toBe('percentages')
    expect(sum.byRating).toEqual({ completed: 9, stalled: 3 })
    const hero = html(AreaHero({ site, country, area, answering }))
    expect(hero).toContain('Nairobi County')
    expect(hero).toContain('src="/media/nairobi.jpg"')
    expect(hero).toContain('Photo: Unsplash')
    // The governor and the MP, not the president.
    expect(hero).toContain('75%')
    expect(hero).toContain('across 8 claims')
    expect(hero).toContain(
      '2 people answer for Nairobi County. One more answers for Kenya, which it sits in.',
    )
    const alone = html(
      AreaHero({
        site,
        country,
        area: { ...area, image: null },
        answering: answering.filter((a) => a.actor.slug !== 'njeri'),
      }),
    )
    expect(alone).not.toContain('75%')
    expect(alone).not.toContain('<img')
    expect(alone).toContain('One person answers for Nairobi County.')
  })

  it('shows everyone who answers for it in that order, and leaves out vacant seats', () => {
    const out = html(Representatives({ site, code: 'ke', country: 'Kenya', answering }))
    expect(out.indexOf('/en/ke/e/achieng')).toBeLessThan(out.indexOf('/en/ke/e/njeri'))
    expect(out.indexOf('/en/ke/e/njeri')).toBeLessThan(out.indexOf('/en/ke/e/daniel'))
    expect(out).toContain('75% kept')
    expect(out).toContain('3 of 4 kept')
    expect(out).not.toContain('Senator')
    expect(html(Representatives({ site, code: 'ke', country: 'Kenya', answering: [] }))).toBe('')
  })
})

describe('the official page’s tables', () => {
  const claim: ClaimSummary = {
    slug: 'homes',
    title: 'Build 5000 homes',
    country: 'ke',
    actor: { slug: 'achieng', name: 'Achieng Wekesa', kind: 'person' },
    topic: { slug: 'housing', name: 'Housing', colour: null, parent: null },
    rating: null,
    ratingScale: 'scale',
    saidOn: null,
    deadline: null,
    deadlineText: null,
    image: { url: '/media/a.jpg', alt: '', credit: null },
  }

  it('says when there is no deadline, and shows who made each claim or where it applies', () => {
    const topic = html(ClaimTable({ site, claims: [claim] }))
    expect(topic).toContain('No deadline set')
    expect(topic).toContain('Housing')
    const actor = html(ClaimTable({ site, code: 'ke', claims: [claim], column: 'actor' }))
    expect(actor).toContain('href="/en/ke/e/achieng"')
    const place = html(
      ClaimTable({ site, claims: [{ ...claim, area: nairobi, seat: null }], column: 'place' }),
    )
    expect(place).toContain('Nairobi County')
    const plain = html(
      ClaimTable({ site, claims: [claim], status: 'Final Sep 2022', thumbs: false }),
    )
    expect(plain).not.toContain('src="/media/a.jpg"')
  })

  it('keeps n lower case in the record’s foot, and runs the archived strip the page’s width', () => {
    const record = html(RecordSoFar({ site, record: figures('percentages') }))
    expect(record).toContain('<span class="normal-case">n=4</span>')
    const past = {
      ...summary('mutiso'),
      stage: 'past',
      terms: [
        {
          office: governor,
          area: nairobi,
          party: null,
          electedOn: null,
          startsOn: '2017-08-21',
          endsOn: '2022-09-14',
          stage: 'past',
          closingSummary: null,
          successor: null,
        },
      ],
    } as unknown as Actor
    expect(html(ArchivedBanner({ site, code: 'ke', actor: past }))).not.toContain('max-w-[1120px]')
  })
})
