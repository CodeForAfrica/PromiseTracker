import type { ClaimSummary, PartialDate } from '@promisetracker/contract'
import {
  claimScale,
  claimTiming,
  dominantRating,
  fill,
  PromiseMini,
  PromiseRow,
  PromiseTable,
  promiseTableLabels,
  recordTally,
  reviewedLine,
  toRowData,
  words,
} from '@promisetracker/ui'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'

import {
  claimSummary,
  completed,
  delayed,
  figures,
  html,
  lateScale,
  photo,
  site,
  stalled,
  strings as t,
  text,
} from './fixtures'

/**
 * The promise cards and lists (sections 10.2 and 10.4): the timing line read
 * from the claim's scale, the figures in the counts form or as percentages,
 * and the filterable table.
 */

const late = () => site({ ratingScales: [lateScale] })
const today = new Date('2026-06-15T00:00:00Z')
const month = (value: string): PartialDate => ({ value, precision: 'month' })
const year = (value: string): PartialDate => ({ value, precision: 'year' })
const timing = (claim: ClaimSummary, final = false) =>
  claimTiming(late(), claim, final ? { final, today } : { today }).timing

describe('the timing line', () => {
  it('counts what is left before the deadline, in months, then years', () => {
    const due = (deadline: PartialDate) => timing(claimSummary({ rating: stalled, deadline }))
    expect(due(month('2026-07'))).toEqual({ tone: 'neutral', text: t.timingMonthLeft })
    expect(due(month('2026-09'))?.text).toBe(fill(t.timingMonthsLeft, { n: '3' }))
    expect(due(month('2027-06'))?.text).toBe(t.timingYearLeft)
    expect(due(year('2027'))?.text).toBe(fill(t.timingYearsLeft, { n: '2' }))
  })

  it('reads "Overdue" only for a rating that needs a deadline', () => {
    const passed = (deadline: PartialDate, rating = delayed) =>
      timing(claimSummary({ rating, deadline }))
    expect(passed(month('2026-05'))).toEqual({ tone: 'alert', text: t.timingOverdueMonth })
    expect(passed({ value: '2026-03-31', precision: 'day' })?.text).toBe(
      fill(t.timingOverdueMonths, { n: '3' }),
    )
    expect(passed(month('2025-06'))?.text).toBe(t.timingOverdueYear)
    expect(passed(year('2024'))?.text).toBe(fill(t.timingOverdueYears, { n: '2' }))
    expect(passed(month('2025-06'), stalled)).toEqual({ tone: 'neutral', text: t.timingPassed })
    expect(timing(claimSummary({ rating: null, deadline: year('2020') }))?.text).toBe(
      t.timingPassed,
    )
  })

  it('reads "Met on time" on the best rating, and "Final" once the term is over', () => {
    const met = claimSummary({ rating: completed, deadline: year('2020') })
    expect(timing(met)).toEqual({ tone: 'good', text: t.timingMet })
    expect(timing(met, true)).toEqual({ tone: 'neutral', text: t.timingFinal })
    expect(timing(claimSummary({ deadline: null }))).toBeNull()
  })

  it('measures how much of the window has gone', () => {
    const window = (saidOn: PartialDate, deadline: PartialDate) =>
      claimTiming(late(), claimSummary({ saidOn, deadline }), { today }).elapsed
    const elapsed = window(month('2026-01'), month('2026-12'))
    expect(elapsed).toBeGreaterThan(40)
    expect(elapsed).toBeLessThan(50)
    expect(window(month('2020-01'), month('2021-01'))).toBe(100)
    expect(window(month('2027-01'), month('2026-01'))).toBeNull()
  })

  it('finds the scale by id, or by the rating when the id is unknown', () => {
    expect(claimScale(late(), claimSummary({ ratingScale: 'gone' }))?.id).toBe('scale')
    expect(claimScale(late(), claimSummary({ ratingScale: 'gone', rating: null }))).toBeNull()
    expect(claimScale(site({ ratingScales: [] }), claimSummary({ ratingScale: 'gone' }))).toBeNull()
  })
})

describe('figures on cards', () => {
  it('shows "k of n" in the counts form and a percentage otherwise (section 10.4)', () => {
    expect(recordTally(site(), figures('counts'))).toEqual({
      promises: fill(t.cardPromises, { n: '4' }),
      kept: fill(t.cardKeptOf, { k: '3', n: '4' }),
    })
    expect(recordTally(site(), figures('percentages')).kept).toBe(fill(t.cardKept, { n: '75' }))
    const one = { ...figures('counts'), total: 1, byRating: { stalled: 1 } }
    expect(recordTally(site(), one).promises).toBe(t.cardPromise)
    expect(recordTally(site(), { ...one, total: 0, byRating: {} }).kept).toBe('')
  })

  it('rings a portrait in the most common rating, the first on a tie', () => {
    expect(dominantRating(site(), figures('counts'))?.slug).toBe('completed')
    const tie = { ...figures('counts'), byRating: { completed: 2, stalled: 2 } }
    expect(dominantRating(site(), tie)?.slug).toBe('completed')
    expect(dominantRating(site(), { ...tie, byRating: {} })).toBeNull()
  })

  it('writes small numbers as words, and leaves out what a claim lacks', () => {
    expect(words(3, 'en')).toBe('three')
    expect(words(3, 'fr', true)).toBe('Trois')
    expect(words(3, 'sw')).toBe('3')
    expect(words(40, 'en')).toBe('40')
    expect(reviewedLine(site(), claimSummary({ sources: 0, lastReviewedAt: null }))).toBe('')
    expect(reviewedLine(site(), claimSummary({ sources: 1, lastReviewedAt: null }))).toBe(
      t.cardSource,
    )
    expect(reviewedLine(site(), claimSummary())).toMatch(/Jun 2024 · 2 sources$/)
  })
})

describe('table rows', () => {
  it('labels the due date as met, overdue or due', () => {
    const met = toRowData(late(), claimSummary({ deadline: year('2020') }), { today })
    expect(met.dueLabel).toBe(fill(t.listMet, { date: '2020' }))
    expect(met.dueAlert).toBe(false)
    const overdue = toRowData(late(), claimSummary({ rating: delayed, deadline: year('2020') }), {
      today,
    })
    expect(overdue.dueLabel).toBe(fill(t.listOverdue, { date: '2020' }))
    expect(overdue.dueAlert).toBe(true)
    const due = toRowData(late(), claimSummary({ rating: stalled, deadline: month('2027-08') }), {
      today,
    })
    expect(due.dueLabel).toBe(fill(t.cardDue, { date: 'Aug 2027' }))
    expect(due.dueSort).toBe('2027-08')
  })

  it('falls back for a claim with no deadline, rating, topic or place', () => {
    const bare = toRowData(
      site(),
      claimSummary({ rating: null, topic: null, place: null, lastReviewedAt: null }),
    )
    expect(bare).toMatchObject({
      rating: '',
      ratingLabel: '',
      topic: '',
      dueLabel: '',
      dueSort: '9999',
      countryName: 'KE',
      placeName: 'KE',
      reviewed: '',
      href: '/en/ke/p/kibra-housing',
      officialHref: '/en/ke/e/achieng-wekesa',
    })
    const named = toRowData(site(), claimSummary({ deadlineText: 'By the end of the term' }), {
      countryName: 'Kenya',
    })
    expect(named.dueLabel).toBe(fill(t.cardDue, { date: 'By the end of the term' }))
    expect(named.placeName).toBe('Nairobi County, Kenya')
  })
})

describe('PromiseRow', () => {
  it('draws no empty photo tile when the claim has no image', () => {
    const bare = html(PromiseRow({ site: site(), claim: claimSummary() }))
    expect(bare).not.toContain('<img')
    expect(bare).not.toContain('bg-tile')
    expect(bare).toContain('grid-cols-1')
    const pictured = html(PromiseRow({ site: site(), claim: claimSummary({ image: photo() }) }))
    expect(pictured).toContain('<img')
  })

  it('reads the timing from the scale and colours "Met on time" with the kept tier', () => {
    const met = html(
      PromiseRow({
        site: late(),
        claim: claimSummary({ saidOn: year('2000'), deadline: year('2001') }),
      }),
    )
    expect(text(met)).toContain(t.timingMet)
    expect(met).toContain('color:#17694e')
    expect(text(met)).toContain(fill(t.cardDue, { date: '2001' }))
    const overdue = text(
      html(
        PromiseRow({
          site: late(),
          claim: claimSummary({ rating: delayed, deadline: year('2001') }),
        }),
      ),
    )
    expect(overdue).toMatch(/Overdue by \d+ years/)
    const left = html(
      PromiseRow({
        site: late(),
        claim: claimSummary({ rating: null, saidOn: year('2000'), deadline: year('2099') }),
      }),
    )
    expect(text(left)).toMatch(/\d+ years left/)
    // Not yet rated, so the window is drawn in the neutral grey.
    expect(left).toContain('bg-faint')
    const final = text(
      html(
        PromiseRow({
          site: late(),
          claim: claimSummary({ rating: stalled, deadline: year('2001') }),
          final: true,
        }),
      ),
    )
    expect(final).toContain(t.timingFinal)
    const quiet = html(
      PromiseRow({
        site: late(),
        claim: claimSummary({ rating: null, lastReviewedAt: null, sources: 0 }),
      }),
    )
    expect(quiet).not.toContain('flex-wrap justify-between')
  })

  it('shows a small card with its photo and rating when it has them', () => {
    const mini = html(PromiseMini({ site: site(), claim: claimSummary({ image: photo() }) }))
    expect(mini).toContain('<img')
    expect(text(mini)).toContain('Completed')
    const bare = html(PromiseMini({ site: site(), claim: claimSummary({ rating: null }) }))
    expect(bare).not.toContain('<img')
    expect(text(bare)).not.toContain('Completed')
  })
})

describe('PromiseTable', () => {
  const rows = [
    toRowData(late(), claimSummary({ slug: 'a', title: 'Later', deadline: year('2030') })),
    toRowData(
      late(),
      claimSummary({
        slug: 'b',
        title: 'Sooner',
        rating: delayed,
        deadline: year('2001'),
        image: photo(),
      }),
    ),
    toRowData(late(), claimSummary({ slug: 'c', title: 'Unrated', rating: null, topic: null })),
  ]
  const labels = promiseTableLabels(site())
  const table = (props: Partial<Parameters<typeof PromiseTable>[0]> = {}) =>
    html(createElement(PromiseTable, { rows, labels, ...props }))

  it('lists the soonest due first, with filters offering only values present', () => {
    const out = table()
    const shown = text(out)
    expect(shown.indexOf('Sooner')).toBeLessThan(shown.indexOf('Later'))
    expect(shown.indexOf('Later')).toBeLessThan(shown.indexOf('Unrated'))
    expect(out).toContain(`>${labels.rating}</option>`)
    expect(out).toContain('<option value="delayed">Delayed</option>')
    expect(out).not.toContain('<option value="stalled">')
    // Only the claim with a photo has one, but the column is kept for every row.
    expect(out.match(/<img/g)).toHaveLength(1)
    expect(out).toContain('text-alert')
    expect(out).toContain('href="/en/ke/e/achieng-wekesa"')
    expect(shown).not.toContain(labels.clear)
  })

  it('shows another column, pages the list and hides the toolbar with no filters', () => {
    const paged = table({ pageSize: 2, column: 'place', filters: [] })
    expect(paged).not.toContain('<select')
    expect(text(paged)).toContain('Nairobi County, KE')
    expect(text(paged)).toContain(labels.more.replace('{n}', '1'))
    expect(text(paged)).not.toContain('Unrated')
    const topics = table({ column: 'topic', filters: ['country'] })
    expect(text(topics)).toContain('Housing')
    expect(topics).toContain('<option value="ke">KE</option>')
    expect(text(table({ rows: [] }))).toContain(labels.none)
    const plain = table({ rows: rows.slice(0, 1) })
    expect(plain).not.toContain('<img')
    expect(plain).toContain('grid-cols-1')
  })
})
