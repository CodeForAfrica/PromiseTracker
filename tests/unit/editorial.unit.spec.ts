import type {
  ActorSummary,
  Area,
  Article,
  ArticleSummary,
  Claim,
  ClaimSummary,
  CountrySummary,
  Figures,
  Overview,
  Page,
  RatingScale,
  SiteInfo,
  Theme,
} from '@promisetracker/contract'
import { pageSlugProblem } from '@promisetracker/plugin-core'
import { DEFAULT_STRINGS, resolveStrings, sectionField } from '@promisetracker/plugin-site'
import {
  ArticleView,
  CountryInFocus,
  CountryPicker,
  EditorPageView,
  FeaturedPromise,
  InFocus,
  LatestAnalysis,
  pageHref,
  RatingsExplainer,
  RichText,
  SisterTools,
  SiteFooter,
  searchExamples,
  sumFigures,
  TopicView,
} from '@promisetracker/ui'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { htmlOf } from '../../apps/cms/src/api/v1'
import { richText } from '../../seed/seed'

/**
 * The editorial layer's parts that need no database (sections 7.7, 10.2 and
 * 11.2), in the redesign's components: each section renders what it is
 * handed, the slug and interface-text rules, and rich text made safe.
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
      requirement: 'Evidence of delivery',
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
      requirement: null,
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
  footer: { about: null, links: [], legal: [], social: [], badge: null },
  ratingScales: [scale],
  picks: { featuredClaim: null, inFocus: null, featuredArea: null },
  sections: {},
  partners: [],
  sisterTools: [],
  ...extra,
})

const html = (element: ReactElement | null) => (element ? renderToStaticMarkup(element) : '')

const figures = (form: Figures['form']): Figures => ({
  total: 4,
  form,
  byRating: { completed: 3, stalled: 1 },
  byTier: { kept: 3, 'not-kept': 1 },
})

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
  place: 'Nairobi County',
  lastReviewedAt: '2024-06-01',
  sources: 2,
}

const country = (code: string): CountrySummary => ({
  code,
  name: code.toUpperCase(),
  region: null,
  image: null,
  figures: figures('counts'),
  officials: 2,
})

const person: ActorSummary & { country: string } = {
  slug: 'achieng-wekesa',
  name: 'Achieng Wekesa',
  kind: 'person',
  image: null,
  party: null,
  stage: 'current',
  seats: [],
  record: figures('counts'),
  term: null,
  country: 'ke',
}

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
  const claim = {
    ...summary,
    summary: 'A flagship pledge.',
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
    ],
  } as unknown as Claim

  it('shows a real claim with its rating, review date and evidence', () => {
    const out = html(FeaturedPromise({ site: site(), claim, countryName: 'Kenya' }))
    expect(out).toContain('A real promise')
    expect(out).toContain('Completed')
    expect(out).toMatch(/2 sources · Last reviewed .*2024/)
    expect(out).toContain('Treasury')
    const bare = html(
      FeaturedPromise({
        site: site(),
        claim: { ...claim, evidence: [], rating: null, sources: 0, lastReviewedAt: null },
        countryName: 'Kenya',
      }),
    )
    expect(bare).not.toContain('Where the evidence comes from')
    expect(bare).not.toContain('Last reviewed')
  })

  it('names a theme across countries, or within one, with its people and the place', () => {
    const theme = (codes: string[]): Theme => ({
      slug: 'water',
      title: 'Water',
      introduction: null,
      image: null,
      countries: codes.map(country),
      claims: [summary],
      figures: [],
    })
    const area = {
      slug: 'nairobi-county',
      name: 'Nairobi County',
      type: 'County',
      figures: figures('counts'),
      officials: 3,
    } as unknown as Area
    const across = html(
      InFocus({
        site: site(),
        theme: theme(['ke', 'sn']),
        people: [person],
        place: { area, country: { code: 'ke', name: 'Kenya' } },
        countryNames: { ke: 'Kenya' },
      }),
    )
    expect(across).toContain('Water, across two countries')
    expect(across).toContain('href="/en/themes/water"')
    expect(across).toContain('Achieng Wekesa')
    expect(across).toContain('3 officials answer for it')
    const within = html(
      InFocus({
        site: site(),
        theme: theme(['ke']),
        people: [],
        place: { area: { ...area, officials: 0 }, country: { code: 'ke', name: 'Kenya' } },
        countryNames: {},
      }),
    )
    expect(within).toContain('Water, in KE')
    // No one answers for the place, so it has nothing to show.
    expect(within).not.toContain('answer for it')
    expect(
      searchExamples({
        place: { area, country: { code: 'ke', name: 'Kenya' } },
        people: [person],
        claim,
      }),
    ).toEqual(['Nairobi County', 'Wekesa', 'housing'])
  })

  it('explains the ratings by tier, with what we have tracked when it shows', () => {
    const overview = (form: Figures['form'], sources: number): Overview => ({
      figures: figures(form),
      actors: 2,
      countries: 1,
      sources,
    })
    const full = html(
      RatingsExplainer({
        site: site(),
        overview: overview('percentages', 7),
        methodology: '/en/methodology',
      }),
    )
    expect(full).toContain('href="/en/methodology"')
    expect(full).toContain('cited sources')
    expect(full).toContain('Done as promised.')
    expect(full).toMatch(/\d(<!-- -->)?%</)
    const thin = html(
      RatingsExplainer({ site: site(), overview: overview('counts', 0), methodology: null }),
    )
    expect(thin).not.toContain('Read the full methodology')
    expect(thin).not.toContain('cited sources')
    expect(thin).not.toMatch(/\d(<!-- -->)?%</)
    const off = html(RatingsExplainer({ site: site(), overview: null, methodology: null }))
    expect(off).not.toContain('elected entities')
    expect(
      html(
        RatingsExplainer({ site: site({ ratingScales: [] }), overview: null, methodology: null }),
      ),
    ).toBe('')
  })

  it('lists partners in the footer unless turned off, and marks sister tools as leaving the site', () => {
    const partners = site({
      partners: [
        { name: 'Code for Africa', url: 'https://codeforafrica.org', logo: null, countries: [] },
        {
          name: 'Logo Org',
          url: 'https://example.org',
          logo: { url: '/l.png', alt: '' },
          countries: ['sn'],
        },
      ],
    })
    const footer = html(SiteFooter({ site: partners, logo: '/logo.png' }))
    expect(footer).toContain('Code for Africa')
    expect(footer).toContain('alt="Logo Org"')
    expect(html(SiteFooter({ site: partners, logo: '/logo.png', country: 'ke' }))).not.toContain(
      'Logo Org',
    )
    expect(html(SiteFooter({ site: partners, logo: '/logo.png', partners: false }))).not.toContain(
      'In partnership with',
    )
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
    const countries = [country('ke')]
    expect(html(CountryPicker({ site: site(), countries }))).not.toContain('Choose a country')
    expect(html(CountryPicker({ site: site(), countries, asList: true }))).toContain(
      'Choose a country',
    )
    expect(html(CountryPicker({ site: site(), countries: [] }))).toBe('')
  })
})

describe('country, claim and actor sections', () => {
  it("shows a country's picked officials and claims", () => {
    const kenya = { code: 'ke', name: 'Kenya' }
    const picks = html(
      CountryInFocus({
        site: site(),
        country: kenya,
        people: [{ actor: person, claims: [summary] }],
        claims: [{ ...summary, slug: 'water', title: 'Clean water for every ward' }],
      }),
    )
    expect(picks).toContain('href="/en/ke/e/achieng-wekesa"')
    expect(picks).toContain('Build 5000 homes in Kibra')
    expect(picks).toContain('Clean water for every ward')
    expect(html(CountryInFocus({ site: site(), country: kenya, claims: [] }))).toBe('')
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
    expect(out.match(/By /g)).toHaveLength(1)
  })
})

describe('articles, themes and editor pages', () => {
  it('shows an article about a claim, an actor or a country, with its HTML body', () => {
    const full: Article = {
      ...article({ byline: 'A. Reporter' }),
      body: '<p>Body text.</p>',
    }
    const claimArticle = html(
      ArticleView({ site: site(), article: full, countryName: 'Kenya', claim: summary }),
    )
    expect(claimArticle).toContain('href="/en/ke/p/kibra-housing"')
    expect(claimArticle).toContain('href="/en/ke/e/achieng-wekesa"')
    expect(claimArticle).toContain('<p>Body text.</p>')
    expect(claimArticle).toContain('By A. Reporter')
    const actor = html(
      ArticleView({
        site: site(),
        article: { ...full, body: null, about: { kind: 'actor', slug: 'a-person', name: 'A' } },
        countryName: 'Kenya',
        claim: null,
      }),
    )
    expect(actor).toContain('href="/en/ke/e/a-person"')
    expect(actor).not.toContain('What this is about')
    const country = html(
      ArticleView({
        site: site(),
        article: { ...full, about: { kind: 'country', slug: 'ke', name: 'Kenya' } },
        countryName: 'Kenya',
        claim: null,
      }),
    )
    expect(country).toContain('href="/en/ke"')
  })

  it('shows a theme with a card for each country, and its claims', () => {
    const byCountry = [{ country: country('ke'), figures: figures('counts') }]
    const out = html(
      TopicView({
        site: site(),
        kicker: 'Theme',
        title: 'Water',
        lede: 'Pipes and wells.',
        image: null,
        figures: sumFigures(byCountry.map((c) => c.figures)),
        byCountry,
        claims: [summary],
        claimsTitle: 'Promises in this theme',
        countryNames: { ke: 'Kenya' },
      }),
    )
    expect(out).toContain('href="/en/ke"')
    expect(out).toContain('Build 5000 homes in Kibra')
    expect(out).not.toMatch(/\d(<!-- -->)?%</)
  })

  it('shows where an editor page sits, and marks pages that lead elsewhere', () => {
    const page: Page = {
      title: 'Guides',
      path: 'resources/guides',
      summary: 'How to.',
      link: null,
      body: '<p>Text.</p>',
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
    expect(out).not.toContain('Evidence of delivery')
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

  it('adds the ratings from the scale to the methodology page (D22)', () => {
    const out = html(
      EditorPageView({
        site: site(),
        page: {
          title: 'Methodology',
          path: 'methodology',
          summary: null,
          link: null,
          body: '<p>How we work.</p>',
          parents: [],
          children: [],
        },
      }),
    )
    expect(out).toContain('The two ratings, and what each one requires')
    expect(out).toContain('Done as promised.')
    expect(out).toContain('Evidence of delivery')
    expect(out).toContain('Not kept')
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
