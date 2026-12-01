import type {
  ActorSummary,
  ClaimChange,
  ClaimUpdate,
  Figures,
  Term,
} from '@promisetracker/contract'
import type { OfficialsQuery, OfficialsSort } from '@promisetracker/ui'
import {
  ArchivedBanner,
  ArchivedIntro,
  ClosingSummary,
  FinalList,
  fill,
  KeyPromise,
  LatestAnalysis,
  lastTerm,
  latestReview,
  OfficialHero,
  OfficialsIndex,
  officialsLabels,
  RecentChanges,
  RecordSoFar,
  termPill,
  toOfficialRows,
} from '@promisetracker/ui'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'

import {
  actor,
  actorSummary,
  article,
  claimSummary,
  completed,
  delayed,
  governor,
  html,
  lateScale,
  photo,
  president,
  site,
  stalled,
  statements,
  strings as t,
  text,
} from './fixtures'

/**
 * An official's page and the officials index (sections 10.2 to 10.4): the
 * hero and record, an archived record, and the index's filters and sort.
 */

const record = (form: Figures['form'], byRating: Record<string, number>): Figures => ({
  form,
  total: Object.values(byRating).reduce((sum, n) => sum + n, 0),
  byRating,
  byTier: {},
})

const two = () => site({ ratingScales: [lateScale, statements] })

const term = (extra: Partial<Term> = {}): Term => ({
  ...governor,
  party: null,
  electedOn: null,
  startsOn: '2017-08-21',
  endsOn: '2022-08-25',
  stage: 'past',
  closingSummary: null,
  successor: null,
  ...extra,
})

describe('toOfficialRows', () => {
  const rows = (actors: ActorSummary[]) =>
    toOfficialRows(site({ ratingScales: [lateScale] }), 'ke', actors, 'Kenya')

  it('shows a percentage and a ring above the threshold, and neither below it', () => {
    const [full, thin, none] = rows([
      actorSummary({
        seats: [governor],
        record: record('percentages', { completed: 3, stalled: 1 }),
      }),
      actorSummary({ slug: 'thin', seats: [president] }),
      actorSummary({ slug: 'none', record: record('counts', {}) }),
    ])
    expect(full).toMatchObject({
      keptPct: 75,
      ring: completed.colour,
      office: 'Governor',
      place: 'Nairobi County',
      placeHref: '/en/ke/nairobi-county',
      keptLabel: fill(t.cardKeptOf, { k: '3', n: '4' }),
    })
    // A national office answers for the country.
    expect(thin).toMatchObject({ keptPct: null, ring: 'var(--color-line-2)', place: 'Kenya' })
    expect(thin?.placeHref).toBeNull()
    expect(none).toMatchObject({ office: '', keptLabel: t.officialsNoClaims, scale: null })
  })

  it('rings a pale rating in the faint grey, and names the party', () => {
    const [pale] = rows([
      actorSummary({
        party: { slug: 'jubilee', name: 'Jubilee Party', kind: 'party' },
        record: record('percentages', { delayed: 3, stalled: 1 }),
      }),
    ])
    expect(pale).toMatchObject({
      ring: 'var(--color-faint)',
      party: 'Jubilee Party',
      partySlug: 'jubilee',
    })
  })
})

describe('OfficialsIndex', () => {
  const people = toOfficialRows(
    site(),
    'ke',
    [
      actorSummary({
        slug: 'amina',
        name: 'Amina',
        seats: [governor],
        party: { slug: 'odm', name: 'ODM', kind: 'party' },
        record: record('percentages', { completed: 1, stalled: 3 }),
      }),
      actorSummary({
        slug: 'baraka',
        name: 'Baraka',
        seats: [president],
        record: record('percentages', { completed: 4 }),
      }),
      actorSummary({
        slug: 'chege',
        name: 'Chege',
        seats: [governor],
        record: record('percentages', { completed: 3, stalled: 5 }),
      }),
      actorSummary({ slug: 'dida', name: 'Dida', seats: [governor], record: record('counts', {}) }),
      actorSummary({
        slug: 'esther',
        name: 'Esther',
        seats: [{ ...governor, area: { slug: 'mombasa', name: 'Mombasa', type: 'County' } }],
        record: record('counts', { completed: 1 }),
      }),
    ],
    'Kenya',
  )
  const labels = officialsLabels(site())
  const index = (initial: OfficialsQuery, initialSort: OfficialsSort | '' = '', rows = people) =>
    html(createElement(OfficialsIndex, { rows, labels, initial, initialSort }))
  const order = (out: string, names: string[]) => {
    const shown = text(out)
    return names
      .map((name) => shown.indexOf(name))
      .every((at, i, all) => i === 0 || at > (all[i - 1] ?? 0))
  }

  it('sorts by the share kept, shows four and offers the rest', () => {
    const out = index({})
    expect(order(out, ['Baraka', 'Esther', 'Chege', 'Amina'])).toBe(true)
    expect(text(out)).not.toContain('Dida')
    expect(text(out)).toContain(labels.showRemaining.replace('{n}', '1'))
    expect(text(out)).toContain(`5 ${labels.trackedAll}`)
    expect(out).toContain('100%')
    expect(out).toContain('—')
    expect(out).toContain('href="/en/ke/mombasa"')
    // Only filters that are set show as chips.
    expect(text(out)).not.toContain(labels.clearAll)
    expect(out).toContain('>Party: ODM</option>')
  })

  it('opens filtered from the address, with a chip for each filter', () => {
    const out = index({ office: 'governor', area: 'nairobi-county' }, 'name')
    expect(order(out, ['Amina', 'Chege', 'Dida'])).toBe(true)
    expect(text(out)).not.toContain('Baraka')
    expect(text(out)).not.toContain('Esther')
    expect(text(out)).toContain(`3 ${labels.trackedAs.replace('{title}', 'Governor')}`)
    expect(out).toContain(`aria-label="${labels.remove.replace('{name}', 'Governor')}"`)
    expect(out).toContain(`aria-label="${labels.remove.replace('{name}', 'Nairobi County')}"`)
    expect(out).toContain(`aria-label="${labels.remove.replace('{name}', labels.name)}"`)
    expect(text(out)).toContain(labels.clearAll)
    expect(text(out)).not.toContain(labels.showRemaining.replace('{n}', '1'))
  })

  it('sorts by the number of promises, and says when nothing matches', () => {
    expect(order(index({}, 'claims'), ['Chege', 'Amina', 'Baraka', 'Esther'])).toBe(true)
    const none = index({ party: 'kanu' })
    expect(text(none)).toContain(labels.noneMatch)
    // An unknown value keeps its own name on the chip.
    expect(none).toContain(`aria-label="${labels.remove.replace('{name}', 'kanu')}"`)
    const noParties = index({}, 'kept', people.slice(1))
    expect(noParties).not.toContain(`>${labels.party}</option>`)
  })
})

describe('OfficialHero', () => {
  const hero = (extra: Parameters<typeof actor>[0], s = site()) =>
    html(OfficialHero({ site: s, code: 'ke', actor: actor(extra), countryName: 'Kenya' }))

  it('shows who they are, their seat, term and party', () => {
    const out = hero({
      honorific: 'H.E.',
      biography: 'Governor since 2022.',
      image: photo('/p.jpg', 'County press office'),
      seats: [governor],
      party: { slug: 'odm', name: 'ODM', kind: 'party' },
      term: { startsOn: '2022-08-25', endsOn: null, seat: governor },
      links: [
        { type: 'website', url: 'https://www.nairobi.go.ke/governor' },
        { type: 'x', url: 'https://x.com/governor' },
      ],
    })
    const shown = text(out)
    expect(shown).toContain('H.E. Achieng Wekesa')
    expect(shown).toContain(t.cardInOffice)
    expect(shown).toContain(fill(t.cardTerm, { from: 'Aug 2022', to: t.present }))
    expect(shown).toContain('Governor since 2022.')
    expect(shown).toContain('www.nairobi.go.ke')
    expect(shown).toContain(fill(t.photoCredit, { credit: 'County press office' }))
    expect(out).toContain('href="/en/ke/nairobi-county"')
    expect(out).toContain('href="/en/ke/e/odm"')
    expect(out).toContain('<img')
  })

  it('names the country for a national seat, and has no band photo without one', () => {
    const out = hero({
      stage: 'past',
      seats: [],
      term: { startsOn: '2013-04-09', endsOn: '2022-09-13', seat: president },
    })
    expect(text(out)).toContain('President Kenya')
    expect(text(out)).not.toContain(t.cardInOffice)
    expect(out).not.toContain('<img')
    expect(termPill(site(), null)).toBeNull()
  })

  it('gives a percentage and bar, or a count below the threshold, and nothing with no claims', () => {
    const full = hero({ record: record('percentages', { completed: 3, stalled: 1 }) })
    expect(text(full)).toContain(`75% ${t.keptLine} ${fill(t.keptOf, { k: '3', n: '4' })}`)
    expect(full).toContain('shadow-none!')
    const split = hero(
      { record: record('percentages', { completed: 2, stalled: 1, accurate: 1 }) },
      site({ ratingScales: [lateScale, statements] }),
    )
    expect(text(split)).toContain('75%')
    expect(split).not.toContain('shadow-none!')
    const thin = hero({ record: record('counts', { completed: 1, stalled: 1 }) })
    expect(text(thin)).toContain(`1 ${fill(t.ofPromisesKept, { n: '2' })}`)
    expect(text(thin)).not.toContain('%')
    expect(text(hero({ record: record('counts', {}) }))).not.toContain(t.keptLine)
  })
})

describe('an archived record', () => {
  const closed = (extra: Parameters<typeof actor>[0] = {}) =>
    actor({
      stage: 'past',
      term: { startsOn: '2017-08-21', endsOn: '2022-08-25', seat: governor },
      terms: [
        term({
          successor: { slug: 'next-one', name: 'Next One', kind: 'person' },
          closingSummary: 'Most homes were built.\n\nThe rest stalled.',
        }),
      ],
      ...extra,
    })

  it('says when the term ended, and links to who holds the seat now', () => {
    const out = html(ArchivedBanner({ site: site(), code: 'ke', actor: closed() }))
    expect(text(out)).toContain(t.archivedRecord)
    expect(text(out)).toContain('25 August 2022')
    expect(out).toContain('href="/en/ke/e/next-one"')
    const open = html(ArchivedBanner({ site: site(), code: 'ke', actor: actor() }))
    expect(open).not.toContain('href=')
    expect(lastTerm(actor())).toBeUndefined()
  })

  it('gives the final figure in the form the record takes', () => {
    const intro = (extra: Parameters<typeof actor>[0]) =>
      text(
        html(
          ArchivedIntro({ site: site(), code: 'ke', actor: closed(extra), countryName: 'Kenya' }),
        ),
      )
    const full = intro({
      record: record('percentages', { completed: 1, stalled: 3 }),
      honorific: 'Dr',
      biography: 'Two terms.',
      image: photo('/p.jpg', 'Archive'),
    })
    expect(full).toContain(`25% ${t.keptLine} ${fill(t.keptOf, { k: '1', n: '4' })}`)
    expect(full).toContain(t.archivedFinal)
    expect(full).toContain('Dr Achieng Wekesa')
    expect(full).toContain(fill(t.photoCredit, { credit: 'Archive' }))
    expect(full).toContain('Governor Nairobi County')
    const thin = intro({ record: record('counts', { completed: 2 }) })
    expect(thin).toContain(`2 ${fill(t.ofPromisesKept, { n: '2' })}`)
    const empty = intro({ record: record('counts', {}), term: null })
    expect(empty).not.toContain(t.archivedFinal)
  })

  it('closes with the editors’ summary, or not at all (section 10.3)', () => {
    expect(html(ClosingSummary({ site: site(), actor: actor() }))).toBe('')
    const full = html(
      ClosingSummary({
        site: site(),
        actor: closed({ record: record('percentages', { completed: 3, stalled: 1 }) }),
      }),
    )
    expect(full.match(/<p class="mb-3.5/g)).toHaveLength(2)
    expect(text(full)).toContain('Kept 3')
    const thin = text(
      html(
        ClosingSummary({
          site: site(),
          actor: closed({ record: record('counts', { completed: 1 }) }),
        }),
      ),
    )
    expect(thin).not.toContain('Kept 1')
    expect(thin).toContain('Completed')
    expect(thin).not.toContain('Stalled')
  })

  it('lists the final ratings, or nothing', () => {
    expect(html(FinalList({ site: site(), claims: [], total: 0 }))).toBe('')
    const out = text(
      html(
        FinalList({
          site: site(),
          total: 2,
          claims: [
            claimSummary(),
            claimSummary({ slug: 'two', rating: null, topic: null, lastReviewedAt: null }),
          ],
        }),
      ),
    )
    expect(out).toContain(fill(t.finalDate, { date: 'Jun 2024' }))
    expect(out.match(/Completed/g)).toHaveLength(1)
  })
})

describe('record sections', () => {
  it('shows the key promise with the editor’s note, or why the record is thin', () => {
    const noted = html(
      KeyPromise({
        site: site(),
        claim: claimSummary({ image: photo(), place: 'Kibra, Nairobi' }),
        note: 'The biggest pledge.',
        total: 3,
      }),
    )
    expect(noted).toContain('<img')
    expect(text(noted)).toContain('The biggest pledge.')
    expect(text(noted)).toContain('Housing · Kibra')
    const thin = html(
      KeyPromise({
        site: site(),
        claim: claimSummary({ rating: null, topic: null, place: null }),
        note: null,
        total: 3,
      }),
    )
    expect(thin).not.toContain('<img')
    expect(text(thin)).toContain(fill(t.whyThin, { n: 'three' }))
  })

  it('shows the record as counts below the threshold, and a bar above it', () => {
    const thin = text(
      html(
        RecordSoFar({
          site: site(),
          record: record('counts', { completed: 1, stalled: 2 }),
          changedLastYear: 0,
          lastReviewed: null,
        }),
      ),
    )
    expect(thin).toContain(t.tooFew)
    expect(thin).toContain(fill(t.thinRecordNote, { k: 'One', n: 'three', p: '33' }))
    const full = text(
      html(
        RecordSoFar({
          site: two(),
          record: record('percentages', { completed: 2, delayed: 1, accurate: 1 }),
          changedLastYear: 2,
          lastReviewed: '2024-06-01',
        }),
      ),
    )
    expect(full).toContain('Promises')
    expect(full).toContain('Statements')
    expect(full).toContain(fill(t.changedNote, { n: 'Two' }))
    expect(full).toContain(fill(t.recordReviewed, { date: '1 June 2024' }))
    const quiet = text(
      html(
        RecordSoFar({
          site: site(),
          record: record('percentages', { completed: 2 }),
          changedLastYear: 0,
          lastReviewed: null,
        }),
      ),
    )
    expect(quiet).not.toContain('Statements')
    expect(quiet).not.toContain(fill(t.recordReviewed, { date: '' }).trim())
  })

  it('lists each claim’s latest change once, naming first ratings and corrections', () => {
    const change = (
      id: string,
      extra: Partial<ClaimUpdate>,
      claim = claimSummary(),
    ): ClaimChange => ({
      claim,
      update: {
        id,
        date: { value: '2024-05-01', precision: 'day' },
        kind: 'change',
        rating: stalled,
        title: `Update ${id}`,
        narrative: null,
        attribution: null,
        evidence: [],
        ...extra,
      },
    })
    expect(html(RecentChanges({ site: site(), changes: [] }))).toBe('')
    const out = html(
      RecentChanges({
        site: site({ ratingScales: [lateScale] }),
        changes: [
          change('a', { kind: 'correction', rating: delayed }, claimSummary({ image: photo() })),
          change('b', {}),
          change('c', { kind: 'first-rating', rating: null }, claimSummary({ slug: 'water' })),
          change('d', { rating: null }, claimSummary({ slug: 'roads', rating: null })),
        ],
      }),
    )
    const shown = text(out)
    expect(shown).toContain('Update a')
    expect(shown).not.toContain('Update b')
    expect(shown).toContain(t.correction)
    expect(shown).toContain(t.firstPublished)
    expect(shown).toContain('Update d')
    // A pale rating's border takes the faint grey.
    expect(out).toContain('border-top-color:var(--color-faint)')
    expect(out).toContain('border-top-color:#17694e')
    expect(out.match(/<img/g)).toHaveLength(1)
  })

  it('lists analysis with an image when it has one, and finds the latest review', () => {
    const out = html(
      LatestAnalysis({
        site: site(),
        articles: [article({ image: photo() }), article({ slug: 'b' })],
      }),
    )
    expect(out.match(/<img/g)).toHaveLength(1)
    expect(html(LatestAnalysis({ site: site(), articles: [] }))).toBe('')
    expect(
      latestReview([
        claimSummary({ lastReviewedAt: '2024-01-01' }),
        claimSummary({ lastReviewedAt: null }),
        claimSummary({ lastReviewedAt: '2024-06-01' }),
      ]),
    ).toBe('2024-06-01')
    expect(latestReview([])).toBeNull()
  })
})
