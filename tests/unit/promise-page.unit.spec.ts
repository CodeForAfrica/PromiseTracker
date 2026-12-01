import type { ClaimUpdate, Evidence } from '@promisetracker/contract'
import {
  ClaimHistoryView,
  EvidenceList,
  fill,
  longDate,
  PromiseAnalysis,
  PromiseContextBar,
  PromiseFacts,
  PromiseHero,
  RatingTimeline,
  SubscribeForm,
  UpdateForm,
  UpdateTeaser,
} from '@promisetracker/ui'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'

import {
  article,
  claim,
  claimSummary,
  completed,
  delayed,
  governor,
  html,
  lateScale,
  nairobi,
  photo,
  site,
  stalled,
  strings as t,
  text,
} from './fixtures'

/**
 * A claim's page (section 10.2): the hero, the facts beside the rating, the
 * timeline, the evidence and citation, analysis, the way into the update
 * form, and the rating history page.
 */

const update = (extra: Partial<ClaimUpdate> = {}): ClaimUpdate => ({
  id: 'u1',
  date: { value: '2024-03-01', precision: 'day' },
  kind: 'change',
  rating: stalled,
  title: 'Work stopped',
  narrative: null,
  attribution: null,
  evidence: [],
  ...extra,
})

const evidence = (extra: Partial<Evidence> = {}): Evidence => ({
  id: 'e1',
  kind: 'document',
  title: 'Budget statement',
  publisher: null,
  date: null,
  url: null,
  finding: null,
  thumbnail: null,
  ...extra,
})

describe('PromiseHero', () => {
  it('uses the photograph as the band, or plain ink without one', () => {
    const bare = html(PromiseHero({ site: site(), claim: claim(), countryName: 'Kenya' }))
    expect(bare).not.toContain('<img')
    expect(
      html(PromiseHero({ site: site(), claim: claim({ image: photo() }), countryName: 'Kenya' })),
    ).toContain('<img')
  })

  it('places the claim in its country, area and topic, with its rating and tier', () => {
    const out = html(
      PromiseHero({
        site: site(),
        claim: claim({ seat: governor, place: null }),
        countryName: 'Kenya',
      }),
    )
    expect(out).toContain('href="/en/ke"')
    expect(out).toContain('href="/en/ke/nairobi-county"')
    expect(out).toContain('href="/en/topics/housing"')
    expect(text(out)).toContain('Completed Kept Housing · Nairobi County')
    const unrated = html(
      PromiseHero({
        site: site(),
        claim: claim({ rating: null, topic: null, place: null }),
        countryName: 'Kenya',
      }),
    )
    expect(text(unrated)).not.toContain('Kept')
    expect(unrated).not.toContain('/topics/')
    expect(unrated).not.toContain('nairobi-county')
  })
})

describe('PromiseFacts', () => {
  it('says who promised it, where, and by when', () => {
    const out = text(
      html(
        PromiseFacts({
          site: site(),
          claim: claim({
            coActors: [{ slug: 'jubilee', name: 'Jubilee Party', kind: 'party' }],
            seat: governor,
            sourceUrl: 'https://www.example.org/speech',
            saidOn: { value: '2022-08', precision: 'month' },
            sourceLocator: 'Minute 12',
            deadline: { value: '2027', precision: 'year' },
            deadlineText: 'By the end of the term',
            statement: 'We will build them.',
            summary: 'A flagship pledge.',
          }),
        }),
      ),
    )
    expect(out).toContain('Achieng Wekesa , Jubilee Party')
    expect(out).toContain('Governor, Nairobi County')
    expect(out).toContain(`${t.whereSaid} example.org`)
    expect(out).toContain('Minute 12')
    expect(out).toContain(`${t.claimByWhen} 2027 By the end of the term`)
    expect(out).toContain('We will build them.')
    expect(out).toContain('A flagship pledge.')
  })

  it('leaves out where and when it was said when nothing says so', () => {
    const out = text(
      html(PromiseFacts({ site: site(), claim: claim({ sourceUrl: '/files/speech.pdf' }) })),
    )
    expect(out).not.toContain(t.whereSaid)
    expect(out).not.toContain(t.claimByWhen)
    const named = text(
      html(
        PromiseFacts({
          site: site(),
          claim: claim({ saidAt: 'A rally in Kibra', deadlineText: 'Soon' }),
        }),
      ),
    )
    expect(named).toContain(`${t.whereSaid} A rally in Kibra`)
    expect(named).toContain(`${t.claimByWhen} Soon`)
  })

  it('counts rating changes, including older ones not on the page', () => {
    const timeline = [
      update({ id: 'u3' }),
      update({ id: 'u2' }),
      update({ id: 'u1', kind: 'first-rating', rating: completed }),
    ]
    const shown = text(
      html(PromiseFacts({ site: site(), claim: claim({ timeline, updateCount: 3 }) })),
    )
    expect(shown).toContain(`2 ${t.ratingChanges}`)
    expect(shown).toContain(t.firstPublished)
    const older = text(
      html(
        PromiseFacts({
          site: site(),
          claim: claim({ timeline: timeline.slice(0, 2), updateCount: 7 }),
        }),
      ),
    )
    expect(older).toContain(`6 ${t.ratingChanges}`)
    expect(older).not.toContain(t.firstPublished)
  })

  it('credits verification to PromiseTracker, and leaves out the rating box when unrated', () => {
    const verified = text(
      html(
        PromiseFacts({
          site: site(),
          claim: claim({
            verification: {
              date: '2024-06-02',
              rationale: 'Checked against the budget.',
              reportUrl: 'https://example.org/report',
            },
          }),
        }),
      ),
    )
    expect(verified).toContain(t.verifiedTitle)
    expect(verified).toContain(fill(t.verifiedOn, { date: longDate('2024-06-02', 'en') }))
    expect(verified).toContain('Checked against the budget.')
    expect(verified).toContain(t.verifiedReport)
    expect(verified).toContain('Done as promised.')
    const partial = text(
      html(
        PromiseFacts({
          site: site(),
          claim: claim({
            rating: stalled,
            lastReviewedAt: null,
            verification: { date: null, rationale: 'Read the minutes.', reportUrl: null },
          }),
        }),
      ),
    )
    expect(partial).toContain('Read the minutes.')
    expect(partial).not.toContain(t.verifiedReport)
    expect(partial).not.toContain(t.reviewedLabel)
    const plain = text(html(PromiseFacts({ site: site(), claim: claim() })))
    expect(plain).not.toContain(t.verifiedTitle)
    const unrated = text(html(PromiseFacts({ site: site(), claim: claim({ rating: null }) })))
    expect(unrated).not.toContain(t.ratingAndDate)
  })
})

describe('RatingTimeline', () => {
  it('is left out with nothing dated to show (section 10.3)', () => {
    expect(html(RatingTimeline({ site: site(), claim: claim({ rating: null }) }))).toBe('')
  })

  it('runs from the promise to the deadline, the current rating marked', () => {
    const out = html(
      RatingTimeline({
        site: site({ ratingScales: [lateScale] }),
        claim: claim({
          rating: delayed,
          saidOn: { value: '2022-08', precision: 'month' },
          saidAt: 'Kibra rally',
          deadline: { value: '2001', precision: 'year' },
          deadlineText: 'By the end of the term',
          updateCount: 2,
          timeline: [
            update({ id: 'u2', kind: 'correction', rating: delayed, title: 'We misread it' }),
            update({ id: 'u1', kind: 'first-rating', rating: null, title: 'First look' }),
          ],
        }),
      }),
    )
    const shown = text(out)
    expect(shown).toContain(t.promiseMade)
    expect(shown).toContain('Kibra rally')
    expect(shown).toContain(t.correction)
    expect(shown).toContain('First look')
    expect(shown).toMatch(/By the end of the term\. Overdue by \d+ years/)
    expect(out.match(/aria-current="step"/g)).toHaveLength(1)
    expect(shown).toContain(fill(t.toNow, { date: 'Mar 2024' }))
    expect(out).toContain('href="/en/ke/p/kibra-housing/history"')
    expect(out).toContain('md:w-[19%]')
  })

  it('shows where a rated claim stands before any update, and shares the width past five steps', () => {
    const rated = html(
      RatingTimeline({ site: site(), claim: claim({ ratedOn: '2024-02-10T08:00:00Z' }) }),
    )
    expect(text(rated)).toContain(fill(t.toNow, { date: 'Feb 2024' }))
    expect(rated).not.toContain('/history')
    const many = html(
      RatingTimeline({
        site: site(),
        claim: claim({
          updateCount: 6,
          timeline: ['6', '5', '4', '3', '2', '1'].map((id) => update({ id })),
        }),
      }),
    )
    expect(many).toContain('width:15.8')
  })
})

describe('EvidenceList', () => {
  it('leaves the list out with no evidence and keeps the citation', () => {
    const out = text(html(EvidenceList({ site: site(), claim: claim(), origin: 'https://pt.org' })))
    expect(out).not.toContain(t.evidenceTitle)
    expect(out).toContain(
      fill(t.citeText, {
        title: 'Build 5000 homes in Kibra',
        rating: 'Completed',
        date: longDate('2024-06-01', 'en'),
        url: 'https://pt.org/en/ke/p/kibra-housing',
      }),
    )
    const unrated = text(html(EvidenceList({ site: site(), claim: claim({ rating: null }) })))
    expect(unrated).toContain('Build 5000 homes in Kibra, PromiseTracker.')
  })

  it('shows thumbnails only when one exists, and where each link leads', () => {
    const one = html(
      EvidenceList({
        site: site(),
        claim: claim({
          evidence: [evidence({ url: 'https://www.treasury.go.ke/budget.pdf', finding: 'Funded' })],
        }),
      }),
    )
    expect(text(one)).toContain(t.oneCited)
    expect(text(one)).toContain(fill(t.evidenceOpen, { host: 'treasury.go.ke' }))
    expect(text(one)).toContain('Funded')
    expect(one).not.toContain('h-[72px]')
    const two = html(
      EvidenceList({
        site: site(),
        claim: claim({
          evidence: [
            evidence({
              kind: 'dataset',
              publisher: 'KNBS',
              date: { value: '2024-01-05', precision: 'day' },
              url: '/files/census.csv',
              thumbnail: photo('/thumb.jpg'),
            }),
            evidence({ id: 'e2', kind: 'social-post' }),
          ],
        }),
      }),
    )
    const shown = text(two)
    expect(shown).toContain(fill(t.allCited, { n: '2' }))
    expect(shown).toContain(t.evidenceDataset)
    expect(shown).toContain(t.evidenceSocialPost)
    expect(shown).toMatch(/KNBS · .*2024/)
    expect(shown).toContain(fill(t.evidenceOpen, { host: 'PromiseTracker' }))
    expect(two.match(/h-\[72px\]/g)).toHaveLength(2)
    expect(two.match(/<img/g)).toHaveLength(1)
  })
})

describe('PromiseAnalysis', () => {
  it('is left out with no articles, and lays out each one with or without a photo', () => {
    expect(html(PromiseAnalysis({ site: site(), claim: claim() }))).toBe('')
    const out = html(
      PromiseAnalysis({
        site: site(),
        claim: claim({
          analysis: [
            article({ image: photo('/a.jpg'), byline: 'A. Reporter' }),
            article({ slug: 'second', standfirst: null }),
          ],
        }),
      }),
    )
    expect(out).toContain('href="/en/ke/a/why-late"')
    expect(out.match(/<img/g)).toHaveLength(1)
    expect(text(out)).toContain(fill(t.byline, { name: 'A. Reporter' }))
    expect(text(out).match(/The land was ready\./g)).toHaveLength(1)
  })
})

describe('the update form and its way in', () => {
  it('offers the three kinds of update, each with its own address (section 7.9)', () => {
    const out = html(UpdateTeaser({ site: site({ locale: 'fr' }), claim: claim() }))
    expect(out).toContain('href="/fr/ke/p/kibra-housing/update?kind=evidence"')
    expect(out).toContain('href="/fr/ke/p/kibra-housing/update?kind=correction"')
    expect(out).toContain('href="/fr/ke/p/kibra-housing/update?kind=changed"')
    expect(out).toContain('href="/fr/ke/p/kibra-housing/update"')
  })

  it('names the claim above the form, by its area or its country', () => {
    const area = text(
      html(
        PromiseContextBar({ site: site(), claim: claim({ area: nairobi }), countryName: 'Kenya' }),
      ),
    )
    expect(area).toContain('Completed')
    expect(area).toContain('Achieng Wekesa · Nairobi County')
    const national = text(
      html(
        PromiseContextBar({ site: site(), claim: claim({ rating: null }), countryName: 'Kenya' }),
      ),
    )
    expect(national).toContain('Achieng Wekesa · Kenya')
    expect(national).not.toContain('Completed')
  })

  const form = (initialKind: 'evidence' | 'correction' | 'changed', where = '', rating = '') =>
    html(
      createElement(UpdateForm, {
        strings: t,
        locale: 'en',
        country: 'ke',
        claim: 'kibra-housing',
        initialKind,
        initialWhere: 'Kibra',
        context: { claim: 'Build 5000 homes in Kibra', actor: 'Achieng Wekesa', where, rating },
        claimHref: '/en/ke/p/kibra-housing',
        actorHref: '/en/ke/e/achieng-wekesa',
        privacyHref: '/en/privacy',
      }),
    )

  it('starts on the kind the address asked for', () => {
    for (const kind of ['evidence', 'correction', 'changed'] as const) {
      const out = form(kind)
      expect(out).toContain(`checked="" value="${kind}"`)
      expect(out.match(/checked=""/g)).toHaveLength(1)
    }
  })

  it('attaches the claim, and its place and rating when it has them', () => {
    const bare = text(form('evidence'))
    expect(bare).toContain(`${t.attachedClaim} Build 5000 homes in Kibra`)
    expect(bare).toContain(t.addFile)
    expect(form('evidence').match(/<dt/g)).toHaveLength(2)
    const full = form('evidence', 'Nairobi County', 'Completed')
    expect(full.match(/<dt/g)).toHaveLength(4)
    expect(text(full)).toContain(`${t.attachedWhere} Nairobi County`)
    expect(text(full)).toContain(`${t.attachedRating} Completed`)
    expect(full).toContain('value="Kibra"')
    expect(full).toContain('href="/en/privacy"')
  })

  it('renders the newsletter sign-up with its hidden trap field', () => {
    const out = html(createElement(SubscribeForm, { strings: t, locale: 'en' }))
    expect(out).toContain('name="email"')
    expect(out).toContain('name="website"')
    expect(out).not.toContain('role="alert"')
  })
})

describe('ClaimHistoryView', () => {
  it('shows each update with the rating it came from', () => {
    const out = html(
      ClaimHistoryView({
        site: site({ ratingScales: [lateScale] }),
        countryName: 'Kenya',
        history: {
          claim: claimSummary(),
          lastReviewedAt: null,
          updates: [
            update({
              id: 'u4',
              rating: completed,
              narrative: 'The homes were handed over.',
              attribution: 'A resident',
              evidence: [
                evidence({ url: 'https://example.org/handover' }),
                evidence({ id: 'e2', title: 'Site visit notes' }),
              ],
            }),
            update({ id: 'u3', kind: 'correction', rating: delayed }),
            update({ id: 'u2', rating: stalled }),
            update({ id: 'u1', kind: 'first-rating', rating: delayed }),
          ],
        },
      }),
    )
    const rows = out.split('<tr').slice(2).map(text)
    expect(rows[0]).toMatch(/Delayed Completed The homes were handed over\./)
    expect(rows[0]).toContain('Budget statement →')
    expect(rows[0]).toContain('Site visit notes')
    expect(rows[0]).toContain(fill(t.reportedBy, { name: 'A resident' }))
    expect(rows[1]).toMatch(new RegExp(`${t.correction} Delayed Work stopped`))
    expect(rows[2]).toMatch(/Delayed Stalled Work stopped/)
    expect(rows[3]).toContain(`${t.firstPublished} Delayed`)
    expect(out).toContain('href="/en/ke/e/achieng-wekesa"')
  })

  it('has no table without updates', () => {
    const out = html(
      ClaimHistoryView({
        site: site(),
        countryName: 'Kenya',
        history: { claim: claimSummary(), lastReviewedAt: null, updates: [] },
      }),
    )
    expect(out).not.toContain('<table')
    expect(text(out)).toContain(t.historyNote1Title)
  })
})
