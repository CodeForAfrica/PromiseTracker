import type {
  Actor,
  Area,
  Article,
  ArticleSummary,
  Claim,
  ClaimSummary,
  Country,
  Figures,
  Page,
  RatingScale,
  SiteInfo,
  Theme,
} from '@promisetracker/contract'
import { pageSlugProblem } from '@promisetracker/plugin-core'
import { DEFAULT_STRINGS, resolveStrings, sectionField } from '@promisetracker/plugin-site'
import {
  AnalysisFeature,
  ArchivedBanner,
  ArchivedClosing,
  ArchivedIntro,
  ArticleView,
  ChangeCards,
  ClaimFacts,
  ClaimHero,
  ClaimRow,
  ClaimTable,
  CountryBand,
  CountryHero,
  CountryInFocus,
  CountryPicker,
  CountrySnapshot,
  deadlineStatus,
  EditorPageView,
  EvidenceTable,
  FeaturedClaim,
  finalStatus,
  HowRatingsWork,
  InFocus,
  isList,
  KeyClaimFeature,
  LatestAnalysis,
  linkHref,
  OfficialFeature,
  OfficialHero,
  onFirstScale,
  Partners,
  PartyRow,
  PastRow,
  PersonRow,
  pageHref,
  plain,
  RatingHistoryView,
  RatingPath,
  RatingsByTier,
  RecordSoFar,
  RichText,
  RowGrid,
  ratingSteps,
  ribbonColours,
  SisterTools,
  Snapshot,
  sectionsOf,
  ThemeView,
  Tracked,
  timing,
  UpdateBand,
  WhatIsAClaim,
} from '@promisetracker/ui'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { htmlOf } from '../../apps/cms/src/api/v1'
import { richText } from '../../seed/seed'

/**
 * The editorial layer's parts that need no database (sections 7.7, 10.2 and
 * 11.2): each section renders what it is handed, the slug and interface-text
 * rules, and rich text made safe.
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
      needsDeadline: false,
      isStarting: true,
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

const summary: ClaimSummary = {
  slug: 'kibra-housing',
  title: 'Build 5000 homes in Kibra',
  country: 'ke',
  actor: { slug: 'achieng-wekesa', name: 'Achieng Wekesa', kind: 'person' },
  topic: { slug: 'housing', name: 'Housing', colour: null, parent: null },
  rating: scale.ratings[0] ?? null,
  ratingScale: 'scale',
  saidOn: null,
  deadline: null,
  deadlineText: null,
  image: null,
}

const figures = (form: Figures['form']): Figures => ({
  total: 4,
  form,
  byRating: { completed: 3, stalled: 1 },
  byTier: {},
})

const article = (extra: Partial<ArticleSummary> = {}): ArticleSummary => ({
  slug: 'why-late',
  country: 'ke',
  title: 'Why the homes are late',
  standfirst: 'The land was ready.',
  date: '2024-05-02',
  image: null,
  byline: null,
  about: { kind: 'claim', slug: 'kibra-housing', name: 'Build 5000 homes in Kibra' },
  ...extra,
})

describe('homepage sections', () => {
  it('shows a real claim with its rating, review date and evidence', () => {
    const claim = {
      ...summary,
      summary: 'A flagship pledge.',
      lastReviewedAt: '2024-06-01',
      evidence: [
        {
          id: 'e1',
          kind: 'article',
          title: 'Budget',
          publisher: 'Treasury',
          date: null,
          url: null,
          finding: null,
          thumbnail: null,
        },
        {
          id: 'e2',
          kind: 'document',
          title: 'Report',
          publisher: null,
          date: null,
          url: null,
          finding: null,
          thumbnail: null,
        },
      ],
    } as unknown as Claim
    const out = html(FeaturedClaim({ site: site(), claim }))
    expect(out).toContain('A real claim')
    expect(out).toContain('Completed')
    expect(out).toMatch(/2 sources · Last reviewed .*2024/)
    expect(out).toContain('Treasury')
    const bare = html(
      FeaturedClaim({
        site: site(),
        claim: {
          ...claim,
          summary: null,
          lastReviewedAt: null,
          evidence: [],
          rating: null,
        } as Claim,
      }),
    )
    expect(bare).not.toContain('Where the evidence comes from')
  })

  it('names a theme across countries, or within one, with the featured place', () => {
    const theme = (codes: string[]): Theme => ({
      slug: 'water',
      title: 'Water',
      introduction: null,
      image: null,
      countries: codes.map((code) => ({ code, name: code.toUpperCase(), region: null })),
      claims: [summary],
      figures: [],
    })
    const area = {
      slug: 'nairobi-county',
      name: 'Nairobi County',
      type: 'county',
      representatives: [{ holders: [{ slug: 'a' }, { slug: 'b' }] }, { holders: [{ slug: 'c' }] }],
    } as unknown as Area
    const across = html(
      InFocus({
        site: site(),
        theme: theme(['ke', 'sn']),
        claims: [],
        place: { country: 'ke', area, people: [] },
      }),
    )
    expect(across).toContain('Water, across 2 countries')
    expect(across).toContain('3 officials answer for it')
    const within = html(InFocus({ site: site(), theme: theme(['ke']), claims: [], place: null }))
    expect(within).toContain('Water, in KE')
    expect(within).not.toContain('answer for it')
  })

  it('explains the ratings by tier, linking to the methodology when there is one', () => {
    expect(html(HowRatingsWork({ site: site(), methodology: '/en/methodology' }))).toContain(
      'href="/en/methodology"',
    )
    const without = html(HowRatingsWork({ site: site(), methodology: null }))
    expect(without).not.toContain('Read the full methodology')
    expect(without).toContain('Done as promised.')
    expect(html(HowRatingsWork({ site: site({ ratingScales: [] }), methodology: null }))).toBe('')
  })

  it('shows what we have tracked, with a bar only above the counts threshold', () => {
    const overview = (form: Figures['form'], sources: number) => ({
      figures: figures(form),
      actors: 2,
      countries: 1,
      sources,
    })
    const big = html(Tracked({ site: site(), overview: overview('percentages', 7) }))
    expect(big).toContain('cited sources')
    const small = html(Tracked({ site: site(), overview: overview('counts', 0) }))
    expect(small).not.toContain('cited sources')
    expect(small).toContain('3 of 4')
  })

  it('lists partners by logo or name, and marks sister tools as leaving the site', () => {
    const partners = html(
      Partners({
        site: site(),
        partners: [
          { name: 'Code for Africa', url: 'https://codeforafrica.org', logo: null, countries: [] },
          {
            name: 'Logo Org',
            url: 'https://example.org',
            logo: { url: '/l.png', alt: '' },
            countries: [],
          },
        ],
      }),
    )
    expect(partners).toContain('Code for Africa')
    expect(partners).toContain('alt="Logo Org"')
    const tools = html(
      SisterTools({
        site: site(),
        tools: [
          { name: 'PesaCheck', url: 'https://pesacheck.org', description: 'Fact-checks.' },
          { name: 'Other', url: 'https://example.org', description: null },
        ],
      }),
    )
    expect(tools).toContain('Opens another site')
    expect(tools).toContain('Fact-checks.')
  })

  it('lists countries as a link or as a list', () => {
    const countries = [{ code: 'ke', name: 'Kenya', region: null }]
    expect(html(CountryPicker({ site: site(), countries }))).not.toContain('Choose a country')
    expect(html(CountryPicker({ site: site(), countries, asList: true }))).toContain(
      'Choose a country',
    )
    expect(html(CountryPicker({ site: site(), countries: [] }))).toBe('')
  })

  it('gives each country its claims and officials, and says when there are too few for shares', () => {
    const countries = [
      { code: 'ke', name: 'Kenya', region: null },
      { code: 'sn', name: 'Senegal', region: null },
    ]
    const list = html(
      CountryPicker({
        site: site(),
        countries,
        tallies: {
          ke: { claims: 142, officials: 4, thin: false },
          sn: { claims: 1, officials: 1, thin: true },
        },
      }),
    )
    expect(list).toContain('142 claims')
    expect(list).toContain('1 claim<')
    expect(list).toContain('1 official<')
    expect(list.match(/Too few for a proportion/g)).toHaveLength(1)
  })

  it('draws the tracked figures inside how a rating is decided, with shares only above the threshold', () => {
    const overview = (form: Figures['form']) => ({
      figures: figures(form),
      actors: 2,
      countries: 1,
      sources: 0,
    })
    const big = html(
      HowRatingsWork({ site: site(), methodology: null, overview: overview('percentages') }),
    )
    expect(big).toContain('people and institutions')
    expect(big).toContain('75%')
    expect(big).toContain('role="img"')
    const small = html(
      HowRatingsWork({ site: site(), methodology: null, overview: overview('counts') }),
    )
    expect(small).toContain('people and institutions')
    expect(small).not.toContain('75%')
    expect(small).not.toContain('role="img"')
  })

  it("shows the featured place's people with their records, added up on the place's card", () => {
    const person = (slug: string, form: Figures['form']): Actor =>
      ({
        slug,
        name: slug,
        kind: 'person',
        image: null,
        party: null,
        stage: 'current',
        seats: [
          {
            office: { slug: 'governor', name: 'Governor', shortName: null },
            area: { slug: 'nairobi-county', name: 'Nairobi County', type: 'county' },
          },
        ],
        record: figures(form),
      }) as unknown as Actor
    const area = {
      slug: 'nairobi-county',
      name: 'Nairobi County',
      type: 'county',
      representatives: [{ holders: [{ slug: 'a' }, { slug: 'b' }] }],
    } as unknown as Area
    const focus = (form: Figures['form']) =>
      html(
        InFocus({
          site: site(),
          theme: {
            slug: 'water',
            title: 'Water',
            introduction: null,
            image: null,
            countries: [
              { code: 'ke', name: 'Kenya', region: null },
              { code: 'sn', name: 'Senegal', region: null },
            ],
            claims: [summary],
            figures: [],
          },
          claims: [{ claim: summary, image: null, place: 'Nairobi County, Kenya' }],
          place: {
            country: 'ke',
            countryName: 'Kenya',
            area,
            people: [person('a', form), person('b', form)],
          },
        }),
      )
    const shares = focus('percentages')
    expect(shares).toContain('Nairobi County, Kenya')
    expect(shares).toContain('4 claims')
    expect(shares).toContain('Kept, across 8 claims')
    expect(shares).toContain('2 officials answer for it')
    expect(focus('counts')).toContain('6 of 8 kept')
  })

  it("opens editor links to this site in the reader's language", () => {
    const fr = { locale: 'fr', languages: [{ code: 'en' }, { code: 'fr' }] }
    expect(linkHref(fr, '/methodology')).toBe('/fr/methodology')
    expect(linkHref(fr, '/en/methodology')).toBe('/fr/methodology')
    expect(linkHref(fr, 'https://pesacheck.org')).toBe('https://pesacheck.org')
    expect(linkHref(fr, '//example.org')).toBe('//example.org')
    // Files, the API and the admin are not pages, so they carry no language.
    expect(linkHref(fr, '/feed.xml')).toBe('/feed.xml')
    expect(linkHref(fr, '/uploads/report.pdf?v=2')).toBe('/uploads/report.pdf?v=2')
    expect(linkHref(fr, '/api/v1/site')).toBe('/api/v1/site')
    expect(linkHref(fr, '/admin')).toBe('/admin')
    expect(linkHref(fr, '/administration')).toBe('/fr/administration')
  })

  it('merges the tracked figures into the ratings band only when every claim is on its scale', () => {
    const other: RatingScale = {
      ...scale,
      id: 'other',
      ratings: scale.ratings.map((r) => ({ ...r, slug: `x-${r.slug}` })),
    }
    const two = site({ ratingScales: [scale, other] })
    expect(onFirstScale(two, figures('percentages'))).toBe(true)
    expect(
      onFirstScale(two, { ...figures('percentages'), byRating: { completed: 1, 'x-stalled': 2 } }),
    ).toBe(false)
  })

  it("takes the ribbon's colours from the rating scale, vivid ones only, by hue", () => {
    expect(
      ribbonColours(['#1B4FD8', '#7FC4E8', '#E4E5E8', '#6B5B95', '#F5D33A', '#C93B2C']),
    ).toEqual(['#7fc4e8', '#1b4fd8', '#6b5b95', '#c93b2c', '#f5d33a'])
    expect(ribbonColours(['#e4e5e8', '#ffffff'])).toBeNull()
    expect(ribbonColours(['#17694e'])).toEqual(Array(5).fill('#17694e'))
  })
})

describe('country, claim and actor sections', () => {
  it("shows a country's picks and its snapshot", () => {
    const picks = html(CountryInFocus({ site: site(), code: 'ke', actors: [], claims: [summary] }))
    expect(picks).toContain('Build 5000 homes in Kibra')
    expect(html(Snapshot({ site: site(), figures: figures('counts') }))).toContain(
      'Country snapshot',
    )
  })

  it('lists the latest analysis, with a byline only when there is one', () => {
    const out = html(
      LatestAnalysis({
        site: site(),
        articles: [
          article({ byline: 'A. Reporter', image: { url: '/a.jpg', alt: '', credit: null } }),
          article({ slug: 'second', standfirst: null }),
        ],
      }),
    )
    expect(out).toContain('By A. Reporter')
    expect(out).toContain('href="/en/ke/a/why-late"')
  })
})

describe('articles, themes and editor pages', () => {
  it('shows an article about a claim, an actor or a country', () => {
    const full: Article = {
      ...article({
        image: { url: '/a.jpg', alt: 'Site', credit: 'Photo: PT' },
        byline: 'A. Reporter',
      }),
      body: '<p>Body.</p>',
    }
    const claimArticle = html(ArticleView({ site: site(), article: full }))
    expect(claimArticle).toContain('href="/en/ke/p/kibra-housing"')
    expect(claimArticle).toContain('Photo: PT')
    const actor = html(
      ArticleView({
        site: site(),
        article: {
          ...full,
          image: null,
          body: null,
          about: { kind: 'actor', slug: 'achieng-wekesa', name: 'A' },
        },
      }),
    )
    expect(actor).toContain('href="/en/ke/e/achieng-wekesa"')
    const country = html(
      ArticleView({
        site: site(),
        article: { ...full, about: { kind: 'country', slug: 'ke', name: 'Kenya' } },
      }),
    )
    expect(country).toContain('href="/en/ke"')
  })

  it('shows a theme with figures by country, or says it has no claims', () => {
    const base: Theme = {
      slug: 'water',
      title: 'Water',
      introduction: 'Pipes and wells.',
      image: null,
      countries: [],
      claims: [],
      figures: [],
    }
    expect(html(ThemeView({ site: site(), theme: base }))).toContain('No claims')
    const full = html(
      ThemeView({
        site: site(),
        theme: {
          ...base,
          introduction: null,
          claims: [summary],
          figures: [
            { country: { code: 'ke', name: 'Kenya', region: null }, figures: figures('counts') },
          ],
        },
      }),
    )
    expect(full).toContain('href="/en/ke"')
  })

  it('shows where an editor page sits, and marks pages that lead elsewhere', () => {
    const page: Page = {
      title: 'Guides',
      path: 'resources/guides',
      summary: 'How to.',
      link: null,
      body: '<p>Text.</p>',
      image: null,
      parents: [{ title: 'Resources', path: 'resources', summary: null, link: null }],
      children: [
        { title: 'Check', path: 'resources/guides/check', summary: 'Ours.', link: null },
        {
          title: 'PesaCheck',
          path: 'resources/guides/pesacheck',
          summary: null,
          link: 'https://pesacheck.org',
        },
      ],
    }
    const out = html(EditorPageView({ site: site(), page }))
    expect(out).toContain('href="/en/resources"')
    expect(out).toContain('href="https://pesacheck.org"')
    expect(out).toContain('Opens another site')
    const plain = html(
      EditorPageView({
        site: site(),
        page: { ...page, summary: null, body: null, parents: [], children: [] },
      }),
    )
    expect(plain).not.toContain('In this section')
    expect(pageHref('fr', { path: 'about', link: null })).toBe('/fr/about')
    expect(html(RichText({ html: '<p>x</p>' }))).toContain('<p>x</p>')
  })
})

describe('editor pages laid out from their structure', () => {
  const body =
    '<p>Nothing is rated by a vote.</p>' +
    '<h2>In short</h2><ol><li>Found in a document.</li><li>Published.</li></ol>' +
    '<h2>We do not rate candidates</h2><p>Only those in office.</p>' +
    '<h2>One source to publish</h2><p>Cited and openable.</p>'
  const page = (extra: Partial<Page> = {}): Page => ({
    title: 'How a rating is decided',
    path: 'methodology',
    summary: 'Sourced and dated.',
    link: null,
    body,
    image: { url: '/media/m.jpg', alt: '', credit: 'Unsplash' },
    parents: [],
    children: [],
    ...extra,
  })

  it('splits the body at its headings', () => {
    const { opening, sections } = sectionsOf(body)
    expect(opening).toBe('<p>Nothing is rated by a vote.</p>')
    expect(sections.map((s) => s.heading)).toEqual([
      'In short',
      'We do not rate candidates',
      'One source to publish',
    ])
    expect(sectionsOf('<p>Only text.</p>').sections).toEqual([])
    expect(sectionsOf('<h2 class="x">Styled</h2><p>On.</p>').sections[0]?.heading).toBe('Styled')
    // An <h2x> or <h20> is not a heading.
    expect(sectionsOf('<h2x>no</h2x>').sections).toEqual([])
  })

  it('reads text out of HTML in time proportional to its length, whatever it holds', () => {
    expect(plain('<p>One  <b>two</b>\n three</p>')).toBe('One two three')
    expect(plain('a<b')).toBe('a')
    // The input CodeQL warned about: many '<' with no '>'.
    const hostile = '<'.repeat(200_000)
    const started = performance.now()
    expect(plain(hostile)).toBe('')
    expect(sectionsOf(`<h2${hostile}`).sections).toHaveLength(0)
    expect(performance.now() - started).toBeLessThan(500)
  })

  it('sets the opening large, the numbered section in a box, and short sections side by side', () => {
    const out = html(EditorPageView({ site: site(), page: page() }))
    expect(out).toContain('src="/media/m.jpg"')
    expect(out).toContain('Photo: Unsplash')
    expect(out).toContain('text-[28px]')
    // The list's heading is the box's label, not a section heading.
    expect(out).not.toContain('<h2>In short</h2>')
    expect(out).toContain('In short')
    expect(out).toContain('<h2 class="mb-2 text-[15.5px]')
  })

  it('keeps headings as written: entities, formatting and anchors', () => {
    const [section] = sectionsOf('<h2 id="qa">Q&amp;A <em>now</em></h2><p>On.</p>').sections
    expect(section?.heading).toBe('Q&amp;A now')
    expect(section?.head).toBe('Q&amp;A <em>now</em>')
    const side = html(
      EditorPageView({
        site: site(),
        page: page({ body: '<h2>Q&amp;A</h2><p>One.</p><h2>Q&amp;A</h2><p>Two.</p>' }),
      }),
    )
    expect(side).toContain('>Q&amp;A</h2>')
    expect(side).not.toContain('Q&amp;amp;A')
    const long = `<p>${'Long. '.repeat(150)}</p>`
    const down = html(
      EditorPageView({
        site: site(),
        page: page({ body: `<h2 id="one">One &gt; two</h2>${long}<h2>Two</h2><p>Short.</p>` }),
      }),
    )
    expect(down).toContain('<h2 id="one">One &gt; two</h2>')
  })

  it('boxes only a section that is one numbered list, and only the first', () => {
    expect(isList({ html: '<ol><li>a</li></ol>' })).toBe(true)
    expect(isList({ html: '<ol><li>a<ol><li>b</li></ol></li></ol>' })).toBe(true)
    expect(isList({ html: '<ol><li>a</li></ol><p>And.</p><ol><li>b</li></ol>' })).toBe(false)
    expect(isList({ html: '<p>a</p>' })).toBe(false)
    expect(isList({ html: '<ol><li>a</li>' })).toBe(false)
    const out = html(
      EditorPageView({
        site: site(),
        page: page({
          body: '<p>Open.</p><h2>First</h2><ol><li>a</li></ol><h2>Second</h2><ol><li>b</li></ol>',
        }),
      }),
    )
    expect(out).toContain('rounded-lg bg-surface')
    expect(out).toContain('>Second</h2>')
    expect(out).not.toContain('>First</h2>')
  })

  it('reads straight down when a section is long', () => {
    const long = `<p>${'Long. '.repeat(150)}</p>`
    const out = html(
      EditorPageView({
        site: site(),
        page: page({ image: null, body: `<h2>One</h2>${long}<h2>Two</h2><p>Short.</p>` }),
      }),
    )
    expect(out).toContain('<h2>One</h2>')
    expect(out).not.toContain('src=')
  })

  it('explains the rating scale tier by tier, with what each rating requires', () => {
    const deadline = {
      ...scale,
      ratings: scale.ratings.map((r, i) => ({ ...r, needsDeadline: i === 1, isStarting: i === 0 })),
    }
    const out = html(RatingsByTier({ site: site(), scale: deadline }))
    expect(out).toContain('The ratings, and what each one requires')
    expect(out).toContain('Deadline required')
    expect(out).toContain('The starting rating')
    expect(out).toContain('each needs a deadline')
    expect(out).toContain('Done as promised.')
    expect(html(EditorPageView({ site: site(), page: page(), scale: deadline }))).toContain(
      'Deadline required',
    )
  })
})

describe('rules', () => {
  it('refuses an editor page slug a country or the site itself uses (section 11.2)', () => {
    expect(pageSlugProblem('ke')).toMatch(/two-letter/)
    expect(pageSlugProblem('topics')).toMatch(/site's own/)
    expect(pageSlugProblem('officials')).toMatch(/site's own/)
    expect(pageSlugProblem('Bad Slug')).toMatch(/lower-case/)
    expect(pageSlugProblem('')).toMatch(/Give it a slug/)
    expect(pageSlugProblem('about')).toBeNull()
  })

  it('names section settings in camelCase, and fills interface text an editor left empty', () => {
    expect(sectionField('home.in-focus')).toBe('homeInFocus')
    expect(resolveStrings('en', 'not an object').inFocus).toBe(DEFAULT_STRINGS.en.inFocus)
    expect(resolveStrings('fr', { inFocus: '  ', latestAnalysis: 'Analyses' }).inFocus).toBe(
      DEFAULT_STRINGS.fr.inFocus,
    )
    expect(resolveStrings('fr', { latestAnalysis: 'Analyses' }).latestAnalysis).toBe('Analyses')
    expect(resolveStrings('fr', [1, 2]).inFocus).toBe(DEFAULT_STRINGS.fr.inFocus)
  })

  it('turns rich text into HTML, and drops unsafe link addresses', () => {
    const out = htmlOf(
      richText([
        { h2: 'Heading' },
        { p: 'Text' },
        { link: { text: 'Safe', url: 'https://example.org' } },
        { link: { text: 'Mail', url: 'mailto:a@example.org' } },
        { link: { text: 'Here', url: '/en/methodology' } },
        { link: { text: 'Bad', url: 'javascript:alert(1)' } },
        { link: { text: 'Elsewhere', url: '/\\evil.example' } },
        { link: { text: 'Also elsewhere', url: '//evil.example' } },
      ]),
    )
    // Browsers read both as an address on another site.
    expect(out).not.toContain('evil.example')
    expect(out).toContain('<h2>Heading</h2>')
    expect(out).toContain('href="https://example.org"')
    expect(out).toContain('href="mailto:a@example.org"')
    expect(out).toContain('href="/en/methodology"')
    expect(out).not.toContain('javascript:')
    expect(htmlOf(null)).toBeNull()
    expect(htmlOf({ nothing: true })).toBeNull()
    expect(htmlOf(richText([]))).toBeNull()
  })
})

describe('the country page in the redesign layout', () => {
  const country = (extra: Partial<Country> = {}): Country => ({
    code: 'ke',
    name: 'Kenya',
    region: null,
    about: 'Promises made in Kenya.',
    image: { url: '/media/ke.jpg', alt: 'Nairobi', credit: null },
    lastReviewedAt: '2026-09-04',
    defaultLanguage: 'en',
    counts: { currentHolders: 4, pastTerms: 1, articles: 0 },
    picks: { actors: [], claims: [] },
    ...extra,
  })
  const claim = (extra: Partial<Claim> = {}): Claim =>
    ({
      ...summary,
      rating: scale.ratings[1],
      ratingScale: 'scale',
      saidOn: { value: '2022-08', precision: 'month' },
      deadline: { value: '2024-08', precision: 'month' },
      ratedOn: null,
      seat: { office: { slug: 'governor', name: 'Governor', shortName: null }, area: null },
      image: null,
      evidence: [],
      lastReviewedAt: '2026-09-02',
      ...extra,
    }) as unknown as Claim

  it('shows the figures in the hero above the threshold, and a line of counts below it', () => {
    const big = html(
      CountryHero({ site: site(), country: country(), figures: figures('percentages') }),
    )
    expect(big).toContain('src="/media/ke.jpg"')
    expect(big).toContain('<dd')
    expect(big).toContain('75%')
    expect(big).toContain('Last reviewed')
    const small = html(
      CountryHero({ site: site(), country: country(), figures: figures('counts') }),
    )
    expect(small).not.toContain('<dd')
    expect(small).toContain('4 claims')
    expect(small).toContain('4 officials')
  })

  it('says where a claim stands against its deadline', () => {
    const now = new Date('2026-01-15T00:00:00Z')
    expect(timing(site(), claim(), now)).toEqual({ text: 'Overdue by 1 year', tone: 'alert' })
    expect(
      timing(site(), claim({ deadline: { value: '2026-11', precision: 'month' } }), now),
    ).toEqual({ text: '10 months left', tone: 'neutral' })
    const done = claim({ rating: scale.ratings[0] ?? null, ratedOn: '2024-05-01' })
    expect(timing(site(), done, now)).toEqual({ text: 'Met on time', tone: 'good' })
    expect(timing(site(), claim({ deadline: null }), now)).toBeNull()
  })

  it('draws a claim as a row with its window, who made it and its sources', () => {
    const row = html(ClaimRow({ site: site(), claim: claim() }))
    expect(row).toContain('Build 5000 homes in Kibra')
    expect(row).toContain('Governor')
    expect(row).toContain('Due Aug 2024')
  })

  it('keeps the snapshot bar for percentages, and explains its absence below the threshold', () => {
    const big = html(CountrySnapshot({ site: site(), figures: figures('percentages') }))
    expect(big).toContain('role="img"')
    expect(big).toContain('n=4')
    const small = html(CountrySnapshot({ site: site(), figures: figures('counts') }))
    expect(small).not.toContain('role="img"')
    expect(small).not.toContain('There is no bar')
    const thin = html(
      CountrySnapshot({
        site: site(),
        figures: { total: 3, form: 'counts', byRating: { completed: 3 }, byTier: {} },
      }),
    )
    expect(thin).toContain('1 of the 2 ratings have nothing in them')
  })

  it("shows a past administration's years and how its term closed", () => {
    const past = {
      slug: 'mutiso',
      name: 'Mutiso Kilonzo',
      terms: [
        {
          stage: 'past',
          startsOn: '2017-08-21',
          endsOn: '2022-09-14',
          office: { slug: 'governor', name: 'Governor', shortName: null },
          area: { slug: 'nairobi', name: 'Nairobi County', type: 'county' },
          closingSummary: 'Thirty-one of eighty-eight kept.',
        },
      ],
    } as unknown as Actor
    const row = html(PastRow({ site: site(), code: 'ke', actor: past }))
    expect(row).toContain('2017 – 2022')
    expect(row).toContain('Thirty-one of eighty-eight kept.')
    expect(row).toContain('Past administration')
  })
})

describe('the official page in the redesign layout', () => {
  const term = (extra: Record<string, unknown> = {}) => ({
    office: { slug: 'governor', name: 'Governor', shortName: null },
    area: { slug: 'nairobi-county', name: 'Nairobi County', type: 'county' },
    party: null,
    electedOn: null,
    startsOn: '2017-08-21',
    endsOn: '2022-09-14',
    stage: 'past',
    closingSummary: null,
    successor: null,
    ...extra,
  })
  const actor = (extra: Partial<Actor> = {}): Actor =>
    ({
      slug: 'mutiso',
      name: 'Mutiso Kilonzo',
      kind: 'person',
      image: null,
      party: null,
      stage: 'past',
      seats: [],
      honorific: null,
      biography: null,
      terms: [term()],
      record: figures('percentages'),
      ...extra,
    }) as unknown as Actor

  it('says whether each claim met, missed or still has its deadline', () => {
    const now = new Date('2026-01-15T00:00:00Z')
    const due = { value: '2024-08', precision: 'month' } as const
    const stalled = { ...summary, rating: scale.ratings[1] ?? null, deadline: due }
    expect(deadlineStatus(site(), stalled, now)).toEqual({ text: 'Overdue Aug 2024', alert: true })
    expect(deadlineStatus(site(), { ...summary, deadline: due }, now)).toEqual({
      text: 'Met Aug 2024',
      alert: false,
    })
    const later = { ...stalled, deadline: { value: '2027-08', precision: 'month' } as const }
    expect(deadlineStatus(site(), later, now)).toEqual({ text: 'Due Aug 2027', alert: false })
    expect(deadlineStatus(site(), summary, now)).toBeNull()
  })

  it('lists an archived record with its final ratings', () => {
    const status = finalStatus(site(), actor())
    expect(status).toBe('Final Sep 2022')
    const table = html(ClaimTable({ site: site(), claims: [summary], status }))
    expect(table).toContain('Final Sep 2022')
    expect(table).toContain('Build 5000 homes in Kibra')
  })

  it('heads a closing summary with its first sentence, and keeps the rest below', () => {
    const closed = actor({
      terms: [
        term({ closingSummary: 'Two of five kept. The rest stalled.\n\nRatings are final.' }),
      ] as Actor['terms'],
    })
    const out = html(ArchivedClosing({ site: site(), actor: closed }))
    expect(out).toContain('>Two of five kept.</h2>')
    expect(out).toContain('The rest stalled.')
    expect(out).toContain('Ratings are final.')
    expect(html(ArchivedClosing({ site: site(), actor: actor() }))).toBe('')
  })

  it('shows the share and bar in the hero above the threshold, and the count below it', () => {
    const current = (form: Figures['form']) =>
      actor({
        stage: 'current',
        terms: [term({ stage: 'current', endsOn: null })] as Actor['terms'],
        record: figures(form),
      })
    const big = html(OfficialHero({ site: site(), code: 'ke', actor: current('percentages') }))
    expect(big).toContain('75%')
    expect(big).toContain('role="img"')
    expect(big).toContain('href="/en/ke/nairobi-county"')
    const small = html(OfficialHero({ site: site(), code: 'ke', actor: current('counts') }))
    expect(small).not.toContain('75%')
    expect(small).not.toContain('role="img"')
    expect(small).toContain('3 of 4')
  })
})

describe('the claim page and its history in the redesign layout', () => {
  const [kept, stalled] = scale.ratings
  const update = (id: string, date: string, kind: string, rating: unknown, title: string) => ({
    id,
    date: { value: date, precision: 'day' },
    kind,
    rating,
    title,
    narrative: null,
    attribution: null,
    evidence: [],
  })
  // Newest first, as the API sends them.
  const updates = [
    update('3', '2025-03-18', 'correction', stalled, 'The figure is 1,200'),
    update('2', '2024-03-01', 'change', stalled, 'Funding withheld'),
    update('1', '2022-10-12', 'first-rating', kept, 'Published'),
  ]
  const claim = {
    ...summary,
    rating: stalled,
    saidOn: { value: '2022-08', precision: 'month' },
    deadline: { value: '2027-08', precision: 'month' },
    saidAt: 'Manifesto launch',
    timeline: updates,
    updateCount: 3,
    changeCount: 1,
    firstPublishedAt: '2022-10-12',
    evidence: [
      {
        id: 'e1',
        kind: 'dataset',
        title: 'County spending',
        publisher: 'open.africa',
        date: null,
        url: 'https://open.africa/x',
        finding: 'No spend since 2024',
        thumbnail: null,
      },
    ],
    citation: { url: '/en/ke/p/kibra-housing', text: 'Build 5000 homes in Kibra. PromiseTracker.' },
  } as unknown as Claim

  it("draws the rating's path oldest first, marks today's rating, and leaves corrections to the history", () => {
    const path = html(RatingPath({ site: site(), claim }))
    expect(path.match(/aria-current="step"/g)).toHaveLength(1)
    expect(path.indexOf('Published')).toBeLessThan(path.indexOf('Funding withheld'))
    expect(path).not.toContain('The figure is 1,200')
    expect(path).toContain('Claim made')
    expect(path).toContain('Deadline')
  })

  it("puts a correction's rating on the step it corrects, so the last step is the current rating", () => {
    const corrected = [
      update('3', '2025-03-18', 'correction', kept, 'We misread the budget'),
      update('2', '2024-03-01', 'change', stalled, 'Funding withheld'),
      update('1', '2022-10-12', 'first-rating', kept, 'Published'),
    ] as Claim['timeline']
    const steps = ratingSteps(corrected)
    expect(steps.map((u) => u.title)).toEqual(['Published', 'Funding withheld'])
    expect(steps.at(-1)?.rating?.slug).toBe(kept?.slug)
    // A correction with nothing older in view is a step of its own.
    const alone = ratingSteps(corrected.slice(0, 1))
    expect(alone.map((u) => u.id)).toEqual(['3'])
    const path = html(
      RatingPath({ site: site(), claim: { ...claim, timeline: corrected.slice(0, 1) } }),
    )
    expect(path).toContain('aria-current="step"')
    expect(path).toContain('/en/ke/p/kibra-housing/history')
  })

  it('lists the evidence with its kind and finding, and how to cite the claim', () => {
    const out = html(EvidenceTable({ site: site(), claim }))
    expect(out).toContain('1 source, cited')
    expect(out).toContain('Dataset')
    expect(out).toContain('No spend since 2024')
    expect(out).toContain('href="https://open.africa/x"')
    expect(out).toContain('Cite this claim')
  })

  it('shows each update with the rating it moved from, and marks corrections and first ratings', () => {
    const out = html(
      RatingHistoryView({
        site: site(),
        history: { claim: summary, lastReviewedAt: null, updates } as never,
        countryName: 'Kenya',
      }),
    )
    const rows = out.split('<tr').slice(2)
    expect(rows).toHaveLength(3)
    expect(rows[0]).toContain('Correction')
    expect(rows[1]).toContain(kept?.label ?? '')
    expect(rows[2]).toContain('First published')
    expect(out).toContain('Kenya')
  })
})

describe('the redesign pages in each of their states', () => {
  const [kept, stalled] = scale.ratings
  const image = { url: '/media/a.jpg', alt: '', credit: 'Unsplash' }
  const fullClaim = (extra: Record<string, unknown> = {}) =>
    ({
      ...summary,
      rating: stalled,
      statement: 'We will build them.',
      summary: 'Ground was broken.',
      type: null,
      coActors: [{ slug: 'co', name: 'Co Actor', kind: 'person' }],
      seat: {
        office: { slug: 'governor', name: 'Governor', shortName: null },
        area: { slug: 'nairobi', name: 'Nairobi County', type: 'county' },
      },
      area: null,
      saidAt: 'Manifesto launch',
      saidOn: { value: '2022-08-09', precision: 'day' },
      deadline: { value: '2027-08', precision: 'month' },
      deadlineText: 'End of term',
      sourceUrl: 'https://example.org/manifesto',
      sourceLocator: 'page 4',
      ratedOn: '2024-03-01',
      lastReviewedAt: '2026-09-04',
      image,
      verification: { date: '2022-10-12', rationale: 'Checked.', reportUrl: null },
      updateCount: 7,
      changeCount: 6,
      firstPublishedAt: '2022-10-14',
      timeline: [
        {
          id: 'u1',
          date: { value: '2024-03', precision: 'month' },
          kind: 'change',
          rating: stalled,
          title: 'Stopped',
          narrative: null,
          attribution: null,
          evidence: [],
        },
      ],
      evidence: [],
      citation: { url: '/x', text: 'Cite me.' },
      analysis: [],
      ...extra,
    }) as unknown as Claim

  it('heads a claim with its photograph and the way back, or without them', () => {
    const full = html(ClaimHero({ site: site(), claim: fullClaim(), countryName: 'Kenya' }))
    expect(full).toContain('src="/media/a.jpg"')
    expect(full).toContain('Nairobi County')
    expect(full).toContain('Photo: Unsplash')
    expect(full).toContain('Not kept')
    const bare = html(
      ClaimHero({
        site: site(),
        claim: fullClaim({ image: null, seat: null, topic: null, rating: null }),
      }),
    )
    expect(bare).toContain('>KE<')
    expect(bare).not.toContain('<img')
  })

  it('lists the facts beside the rating, with what is known', () => {
    const full = html(
      ClaimFacts({ site: site(), claim: fullClaim(), methodology: '/en/methodology' }),
    )
    expect(full).toContain('Co Actor')
    expect(full).toContain('Governor, Nairobi County')
    expect(full).toContain('We will build them.')
    expect(full).toContain('End of term')
    expect(full).toContain('href="/en/methodology"')
    expect(full).toContain('example.org')
    // The API counts the changes over the whole history, past what the timeline shows.
    expect(full).toMatch(/>6</)
    // The date it went live, not the verification date.
    expect(full).toContain('14 October 2022')
    const sparse = html(
      ClaimFacts({
        site: site(),
        claim: fullClaim({
          statement: null,
          summary: null,
          seat: null,
          saidAt: null,
          saidOn: null,
          deadline: null,
          deadlineText: 'When funds allow',
          sourceUrl: null,
          lastReviewedAt: null,
          updateCount: 1,
          firstPublishedAt: null,
          rating: null,
          coActors: [],
        }),
        methodology: null,
      }),
    )
    expect(sparse).toContain('When funds allow')
    expect(sparse).toContain('—')
    expect(sparse).not.toContain('Rating and date</p>')
    expect(sparse).not.toContain('First published')
  })

  it('features the newest article, with or without a photograph, and offers an update', () => {
    const article = {
      slug: 'why',
      country: 'ke',
      title: 'Why it stopped',
      standfirst: 'The money stopped.',
      date: '2026-09-02',
      image,
      byline: 'J. Mwangi',
      about: { kind: 'claim', slug: 'kibra-housing', name: 'Kibra' },
    } as ArticleSummary
    expect(html(AnalysisFeature({ site: site(), articles: [article] }))).toContain('By J. Mwangi')
    expect(
      html(
        AnalysisFeature({
          site: site(),
          articles: [{ ...article, image: null, byline: null, standfirst: null }],
        }),
      ),
    ).not.toContain('<img')
    expect(html(AnalysisFeature({ site: site(), articles: [] }))).toBe('')
    const band = html(UpdateBand({ site: site(), claim: fullClaim() }))
    // A plain form that opens the full update form with the kind and the text carried over.
    expect(band).toContain('action="/en/ke/p/kibra-housing/update"')
    expect(band).toContain('method="get"')
    expect(band).toContain('value="correction"')
    expect(band).toContain('name="text"')
  })

  it('shows the key claim and the record, in both forms', () => {
    const key = html(
      KeyClaimFeature({ site: site(), claim: fullClaim(), note: 'It matters most.' }),
    )
    expect(key).toContain('It matters most.')
    expect(key).toContain('Ground was broken.')
    expect(
      html(
        KeyClaimFeature({
          site: site(),
          claim: fullClaim({ image: null, summary: null }),
          note: null,
        }),
      ),
    ).not.toContain('Why this one')
    const big = html(
      RecordSoFar({ site: site(), record: figures('percentages'), lastReviewedAt: '2026-09-04' }),
    )
    expect(big).toContain('role="img"')
    expect(big).toContain('Last reviewed')
    const thin = html(
      RecordSoFar({
        site: site(),
        record: { total: 1, form: 'counts', byRating: { completed: 1 }, byTier: {} },
      }),
    )
    expect(thin).toContain('Too few for a proportion')
    expect(thin).toContain('There is no bar')
    expect(html(RecordSoFar({ site: site({ ratingScales: [] }), record: figures('counts') }))).toBe(
      '',
    )
    expect(html(WhatIsAClaim({ site: site(), bare: true }))).not.toContain('max-w-[1120px]')
    expect(html(WhatIsAClaim({ site: site() }))).toContain('max-w-[1120px]')
  })

  it('draws the latest changes as cards, corrections marked', () => {
    const change = (kind: string, rating: unknown, precision: string) => ({
      claim: { ...summary, image },
      update: {
        id: kind,
        date: { value: precision === 'day' ? '2026-09-04' : '2026-09', precision },
        kind,
        rating,
        title: 'Moved',
        narrative: null,
        attribution: null,
        evidence: [],
      },
    })
    const out = html(
      ChangeCards({
        site: site(),
        changes: [change('change', kept, 'day'), change('correction', null, 'month')] as never,
      }),
    )
    expect(out).toContain('Correction')
    expect(out).toContain('Changed')
    expect(out).toContain('src="/media/a.jpg"')
  })

  it('opens an archived record with when it ended, who came next, and the final share', () => {
    const past = {
      slug: 'mutiso',
      name: 'Mutiso Kilonzo',
      honorific: 'Dr',
      kind: 'person',
      image,
      party: null,
      stage: 'past',
      seats: [],
      biography: 'Governor for one term.',
      terms: [
        {
          office: { slug: 'governor', name: 'Governor', shortName: null },
          area: { slug: 'nairobi', name: 'Nairobi County', type: 'county' },
          party: null,
          electedOn: null,
          startsOn: '2017-08-21',
          endsOn: '2022-09-14',
          stage: 'past',
          closingSummary: null,
          successor: { slug: 'achieng', name: 'Achieng', kind: 'person' },
        },
      ],
      record: figures('counts'),
    } as unknown as Actor
    const banner = html(ArchivedBanner({ site: site(), code: 'ke', actor: past }))
    expect(banner).toContain('href="/en/ke/e/achieng"')
    expect(banner).toContain('2022')
    const intro = html(ArchivedIntro({ site: site(), code: 'ke', actor: past }))
    expect(intro).toContain('Dr Mutiso Kilonzo')
    expect(intro).toContain('Final')
    expect(intro).toContain('>3<')
    const shares = html(
      ArchivedIntro({
        site: site(),
        code: 'ke',
        actor: { ...past, record: figures('percentages') },
      }),
    )
    expect(shares).toContain('75%')
  })
})

describe('the country page rows', () => {
  const person = (extra: Record<string, unknown> = {}) =>
    ({
      slug: 'achieng',
      name: 'Achieng Wekesa',
      kind: 'person',
      image: null,
      party: null,
      stage: 'current',
      seats: [
        {
          office: { slug: 'governor', name: 'Governor', shortName: null },
          area: { slug: 'nairobi', name: 'Nairobi County', type: 'county' },
        },
      ],
      biography: 'A party of the coast.',
      terms: [
        {
          office: { slug: 'governor', name: 'Governor', shortName: null },
          area: { slug: 'nairobi', name: 'Nairobi County', type: 'county' },
          party: null,
          electedOn: null,
          startsOn: '2022-08-25',
          endsOn: null,
          stage: 'current',
          closingSummary: null,
          successor: null,
        },
      ],
      record: figures('percentages'),
      ...extra,
    }) as unknown as Actor

  it('shows a person with their record, or their initials and no record', () => {
    const full = html(PersonRow({ site: site(), code: 'ke', actor: person() }))
    expect(full).toContain('href="/en/ke/e/achieng"')
    expect(full).toContain('role="img"')
    expect(full).toContain('75%')
    const empty = html(
      PersonRow({
        site: site(),
        code: 'ke',
        actor: person({
          seats: [],
          record: { total: 0, form: 'counts', byRating: {}, byTier: {} },
        }),
      }),
    )
    expect(empty).toContain('>AW<')
    expect(empty).not.toContain('role="img"')
  })

  it("shows a party's first-tier count, and a feature for the one office holder", () => {
    const party = html(
      PartyRow({
        site: site(),
        code: 'ke',
        countryName: 'Kenya',
        party: person({ kind: 'party' }),
      }),
    )
    expect(party).toContain('of 4')
    expect(party).toContain('A party of the coast.')
    const feature = html(
      OfficialFeature({
        site: site(),
        code: 'ke',
        actor: person({ image: { url: '/media/p.jpg', alt: '', credit: null } }),
        claims: [{ ...summary, image: null } as unknown as Claim],
      }),
    )
    expect(feature).toContain('Answers for Nairobi County.')
    expect(feature).toContain('The full record for Achieng Wekesa')
    expect(feature).toContain('Build 5000 homes in Kibra')
    const band = html(
      CountryBand({
        id: 'x',
        title: 'Who is delivering',
        more: { href: '/en/ke/officials', label: 'All 4 officials' },
        children: RowGrid({ children: 'rows' }),
      }),
    )
    expect(band).toContain('href="/en/ke/officials"')
    expect(band).toContain('rows')
  })
})
