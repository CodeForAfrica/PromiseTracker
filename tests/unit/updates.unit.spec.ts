import type { Claim, ClaimUpdate, SiteInfo } from '@promisetracker/contract'
import { Claim as ClaimSchema, ClaimUpdate as ClaimUpdateSchema } from '@promisetracker/contract'
import { guessMapping, partialDateStart, planRow, ratingOptions } from '@promisetracker/plugin-core'
import { resolveStrings } from '@promisetracker/plugin-site'
import { ClaimHistoryView, RatingTimeline, RecentChanges } from '@promisetracker/ui'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('the rated date of an update (section 7.6)', () => {
  it('is the first day a partial date covers', () => {
    expect(partialDateStart('2023')).toBe('2023-01-01T00:00:00.000Z')
    expect(partialDateStart('2023-08')).toBe('2023-08-01T00:00:00.000Z')
    expect(partialDateStart('2023-08-17')).toBe('2023-08-17T00:00:00.000Z')
    expect(partialDateStart('August 2023')).toBeNull()
    // Dates that do not exist.
    expect(partialDateStart('2023-13')).toBeNull()
    expect(partialDateStart('2023-02-30')).toBeNull()
    expect(partialDateStart('2024-02-29')).toBe('2024-02-29T00:00:00.000Z')
    expect(partialDateStart(null)).toBeNull()
  })
})

describe('importing claim updates (section 9.6)', () => {
  const headings = ['Claim', 'Date', 'Rating', 'Kind', 'Title', 'Title (fr)', 'Evidence link']
  const mapping = guessMapping('claim-updates', headings)

  it('guesses the columns, including the evidence', () => {
    expect(mapping).toMatchObject({
      claim: 'Claim',
      date: 'Date',
      rating: 'Rating',
      kind: 'Kind',
      title: 'Title',
      'title:fr': 'Title (fr)',
      evidenceLink: 'Evidence link',
    })
  })

  it('finds an update by its claim and date, with no slug', () => {
    const row = planRow(
      'claim-updates',
      headings,
      mapping,
      ['Cut the price of fertiliser', '2023-08', 'completed', 'Correction', 'Cut', 'Baisse', ''],
      2,
    )
    expect(row).toMatchObject({
      slug: '',
      refs: { claim: 'cut-the-price-of-fertiliser' },
      data: { date: '2023-08', rating: 'completed', kind: 'correction', title: 'Cut' },
      translations: { fr: { title: 'Baisse' } },
      errors: [],
    })
  })

  it('says what is wrong with a row', () => {
    const row = planRow(
      'claim-updates',
      headings,
      mapping,
      ['', 'soon', '', 'rumour', '', '', ''],
      3,
    )
    expect(row.errors).toEqual([
      'Claim is empty.',
      'Date "soon" is not a date written as 2027, 2027-08 or 2027-08-09.',
      'Rating is empty.',
      'Kind "rumour" is not one of first-rating, change, correction.',
      'Title is empty.',
    ])
  })
})

describe('the timeline (sections 10.2 and 10.5)', () => {
  const site = {
    locale: 'en',
    strings: resolveStrings('en', null),
    ratingScales: [] as SiteInfo['ratingScales'],
  } as SiteInfo
  const rating = {
    slug: 'stalled',
    label: 'Stalled',
    definition: null,
    requirement: null,
    tier: 'not-kept',
    colour: '#b42318',
    textColour: '#ffffff',
    value: 1,
    needsDeadline: true,
    isStarting: false,
    retired: false,
  }
  const update = (id: string, kind: ClaimUpdate['kind'], title: string): ClaimUpdate =>
    ClaimUpdateSchema.parse({
      id,
      date: { value: '2024-01', precision: 'month' },
      kind,
      rating,
      title,
      narrative: null,
      attribution: id === 'b' ? 'A reader in Kisumu' : null,
      evidence: [
        {
          id: `e-${id}`,
          kind: 'article',
          title: 'The report',
          publisher: 'The Paper',
          date: null,
          url: 'https://example.org/report',
          finding: null,
          thumbnail: null,
        },
      ],
    })

  const claim = (updates: ClaimUpdate[]): Claim =>
    ClaimSchema.parse({
      slug: 'clinics',
      title: 'A clinic in every county',
      country: 'ke',
      actor: { slug: 'amani-otieno', name: 'Amani Otieno', kind: 'person' },
      topic: null,
      rating,
      ratingScale: null,
      saidOn: { value: '2022-05', precision: 'month' },
      deadline: { value: '2027', precision: 'year' },
      deadlineText: 'End of term',
      image: null,
      place: null,
      lastReviewedAt: '2024-02-01',
      sources: 2,
      statement: null,
      summary: null,
      type: null,
      coActors: [],
      seat: null,
      area: null,
      saidAt: 'Manifesto launch',
      sourceUrl: null,
      sourceLocator: null,
      ratedOn: null,
      verification: { date: null, rationale: null, reportUrl: null },
      updateCount: updates.length,
      timeline: updates,
      evidence: updates.flatMap((u) => u.evidence),
      citation: { url: '/en/ke/p/clinics', text: 'A clinic in every county.' },
      analysis: [],
    })

  it('is a real ordered list, oldest first, with corrections labelled', () => {
    const html = renderToStaticMarkup(
      createElement(RatingTimeline, {
        site,
        claim: claim([
          update('b', 'correction', 'We fixed a date'),
          update('a', 'change', 'Work stops'),
        ]),
      }),
    )
    const list = html.slice(html.indexOf('<ol'))
    // Promise made, two ratings and the deadline.
    expect(list.match(/<li/g)?.length).toBe(4)
    expect(list).toContain('Correction')
    expect(list.indexOf('Work stops')).toBeLessThan(list.indexOf('We fixed a date'))
    expect(list).toContain('aria-current="step"')
    expect(list).toContain('Promise made')
  })

  it('lists every update in the history, with its source and who reported it', () => {
    const updates = [
      update('b', 'correction', 'We fixed a date'),
      update('a', 'change', 'Work stops'),
    ]
    const html = renderToStaticMarkup(
      createElement(ClaimHistoryView, {
        site,
        history: { claim: claim(updates), lastReviewedAt: null, updates },
        countryName: 'Kenya',
      }),
    )
    expect(html.match(/<tbody[\s\S]*<\/tbody>/)?.[0].match(/<tr/g)?.length).toBe(2)
    expect(html).toContain('<time dateTime="2024-01">Jan 2024</time>')
    expect(html).toContain('href="https://example.org/report"')
    expect(html).toContain('Reported by A reader in Kisumu')
    expect(html.indexOf('We fixed a date')).toBeLessThan(html.indexOf('Work stops'))
  })

  it('is left out with nothing to show', () => {
    expect(renderToStaticMarkup(createElement(RecentChanges, { site, changes: [] }))).toBe('')
  })
})

describe('the rating picker', () => {
  const choice = (slug: string, retired = false) => ({
    slug,
    label: slug,
    colour: '#000000',
    textColour: '#ffffff',
    retired,
  })
  const scale = [choice('unstarted'), choice('in-progress'), choice('stalled', true)]

  it('offers the scale in order, without retired ratings', () => {
    expect(ratingOptions(scale, null).map((c) => c.slug)).toEqual(['unstarted', 'in-progress'])
  })

  it('keeps a retired rating an update already has', () => {
    expect(ratingOptions(scale, 'stalled').map((c) => c.slug)).toEqual([
      'unstarted',
      'in-progress',
      'stalled',
    ])
  })
})
