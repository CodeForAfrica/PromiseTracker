import type {
  Actor,
  ActorSummary,
  AreaSummary,
  ArticleSummary,
  Claim,
  ClaimSummary,
  CountrySummary,
  Figures,
  Rating,
  RatingScale,
  SeatRef,
  SiteInfo,
} from '@promisetracker/contract'
import { resolveStrings } from '@promisetracker/plugin-site'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * Records the UI tests render: a site with one rating scale, claims and
 * actors. The ratings are fixtures, so the tests may name them; the UI never does.
 */

export const completed: Rating = {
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
}

export const stalled: Rating = {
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
}

/** A rating that says the promise is late, so a passed deadline reads as overdue. */
export const delayed: Rating = {
  slug: 'delayed',
  label: 'Delayed',
  definition: 'Behind its deadline.',
  requirement: null,
  tier: 'not-kept',
  colour: '#f5f0e6',
  textColour: '#16181c',
  value: 2,
  needsDeadline: true,
  isStarting: false,
  retired: false,
}

export const scale: RatingScale = {
  id: 'scale',
  name: 'Promises',
  bestValue: 5,
  worstValue: 0,
  tiers: [
    { slug: 'kept', label: 'Kept', colour: '#17694e' },
    { slug: 'not-kept', label: 'Not kept', colour: '#b42318' },
  ],
  ratings: [completed, stalled],
}

/** The scale with a rating that needs a deadline, for the timing lines. */
export const lateScale: RatingScale = { ...scale, ratings: [completed, stalled, delayed] }

/** A second scale, for records split across two. */
export const statements: RatingScale = {
  id: 'statements',
  name: 'Statements',
  bestValue: 3,
  worstValue: 0,
  tiers: [{ slug: 'true', label: 'True', colour: '#17694e' }],
  ratings: [
    {
      ...completed,
      slug: 'accurate',
      label: 'Accurate',
      tier: 'true',
      value: 3,
    },
  ],
}

export const strings = resolveStrings('en', null)

export const site = (extra: Partial<SiteInfo> = {}): SiteInfo => ({
  name: 'PromiseTracker',
  locale: 'en',
  defaultLanguage: 'en',
  languages: [{ code: 'en', label: 'English', rtl: false }],
  description: null,
  explainer: null,
  strings,
  navigation: [],
  footer: { about: null, links: [], legal: [], social: [], badge: null },
  ratingScales: [scale],
  picks: { featuredClaim: null, inFocus: null, featuredArea: null },
  sections: {},
  partners: [],
  sisterTools: [],
  ...extra,
})

export const html = (element: ReactElement | null) => (element ? renderToStaticMarkup(element) : '')

/** What a reader sees: the markup's text, with the tags and React's separators taken out. */
export const text = (markup: string): string =>
  markup
    .replace(/<!-- -->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

export const figures = (form: Figures['form']): Figures => ({
  total: 4,
  form,
  byRating: { completed: 3, stalled: 1 },
  byTier: { kept: 3, 'not-kept': 1 },
})

export const nairobi: AreaSummary = {
  slug: 'nairobi-county',
  name: 'Nairobi County',
  type: 'County',
}

export const governor: SeatRef = {
  office: { slug: 'governor', name: 'Governor', shortName: null },
  area: nairobi,
}

export const president: SeatRef = {
  office: { slug: 'president', name: 'President', shortName: null },
  area: null,
}

export const summary: ClaimSummary = {
  slug: 'kibra-housing',
  title: 'Build 5000 homes in Kibra',
  country: 'ke',
  actor: { slug: 'achieng-wekesa', name: 'Achieng Wekesa', kind: 'person' },
  topic: { slug: 'housing', name: 'Housing', colour: null, parent: null },
  rating: completed,
  ratingScale: 'scale',
  saidOn: null,
  deadline: null,
  deadlineText: null,
  image: null,
  place: 'Nairobi County',
  lastReviewedAt: '2024-06-01',
  sources: 2,
}

export const claimSummary = (extra: Partial<ClaimSummary> = {}): ClaimSummary => ({
  ...summary,
  ...extra,
})

/** A whole claim, as its page reads it, with nothing optional set. */
export const claim = (extra: Partial<Claim> = {}): Claim => ({
  ...summary,
  statement: null,
  summary: null,
  type: null,
  coActors: [],
  seat: null,
  area: null,
  saidAt: null,
  sourceUrl: null,
  sourceLocator: null,
  ratedOn: null,
  verification: { date: null, rationale: null, reportUrl: null },
  updateCount: 0,
  timeline: [],
  evidence: [],
  citation: { url: '/en/ke/p/kibra-housing', text: 'Build 5000 homes in Kibra, PromiseTracker.' },
  analysis: [],
  ...extra,
})

export const country = (code: string): CountrySummary => ({
  code,
  name: code.toUpperCase(),
  region: null,
  image: null,
  figures: figures('counts'),
  officials: 2,
})

export const actorSummary = (extra: Partial<ActorSummary> = {}): ActorSummary => ({
  slug: 'achieng-wekesa',
  name: 'Achieng Wekesa',
  kind: 'person',
  image: null,
  party: null,
  stage: 'current',
  seats: [],
  record: figures('counts'),
  term: null,
  ...extra,
})

export const person: ActorSummary & { country: string } = { ...actorSummary(), country: 'ke' }

/** A whole actor, as their page reads it, with nothing optional set. */
export const actor = (extra: Partial<Actor> = {}): Actor => ({
  ...actorSummary(),
  shortName: null,
  honorific: null,
  institutionType: null,
  biography: null,
  links: [],
  terms: [],
  keyClaim: null,
  changedLastYear: 0,
  latestChanges: [],
  analysis: [],
  ...extra,
})

export const article = (extra: Partial<ArticleSummary> = {}): ArticleSummary => ({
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

export const photo = (url = '/photo.jpg', credit: string | null = null) => ({
  url,
  alt: 'A photograph',
  credit,
})
