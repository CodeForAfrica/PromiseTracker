import { existsSync } from 'node:fs'
import path from 'node:path'

import { getPayload } from '@promisetracker/cms'
import { NotAvailable, V1_ENDPOINTS } from '@promisetracker/contract'
import { slugify } from '@promisetracker/plugin-core'
import { createSdk, isNotAvailable } from '@promisetracker/sdk'
import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readPhotos, seedPhotos } from '../../seed/photos'
import {
  readEditorial,
  readTopics,
  SEED_COUNTRIES,
  seedCountry,
  seedEditorial,
  seedTopics,
} from '../../seed/seed'
import { testTransport } from './transport'

/**
 * The seed data loads into an empty database, loads again without changing
 * anything, and gives the site real pages (seed/README.md). Integration tests
 * run on their own database (tests/database.ts), and this one removes only
 * the seed countries it added.
 */
describe('seed data', () => {
  let payload: Payload
  const sdk = createSdk(testTransport())

  const seedCountries = async () =>
    (
      await payload.find({
        collection: 'countries',
        where: { code: { in: [...SEED_COUNTRIES] } },
        overrideAccess: true,
      })
    ).docs

  const seedTopicSlugs = readTopics().map((topic) => slugify(topic.name.en ?? ''))
  // Topics another test made stay; the ones this test adds go again.
  let topicsBefore = new Set<string>()
  // The footer the editorial seed fills, in each language, put back after.
  const readFooter = async (locale: 'en' | 'fr') => {
    const site = await payload.findGlobal({
      slug: 'site',
      locale,
      fallbackLocale: false,
      depth: 0,
      overrideAccess: true,
    })
    return site.footer ?? {}
  }
  const footers = new Map<'en' | 'fr', Awaited<ReturnType<typeof readFooter>>>()
  // Whether the header had links before, since the seed fills it only when it has none.
  let navigationBefore = 0
  // The site's threshold for percentages, which the editorial seed lowers, put back after.
  let thresholdBefore = 20
  // The logos and photos the seed uploads. Media with those names that was there before stays.
  const seededFiles = [
    ...readEditorial().partners.flatMap((p) => (p.logo ? [p.logo] : [])),
    ...readPhotos().map((photo) => photo.file),
  ]
  const mediaNamed = async () =>
    (
      await payload.find({
        collection: 'media',
        where: { filename: { in: seededFiles } },
        pagination: false,
        depth: 0,
        overrideAccess: true,
      })
    ).docs.map((doc) => doc.id)
  let mediaBefore = new Set<string>()

  beforeAll(async () => {
    payload = await getPayload()
    // The test database starts without them, so everything below is this test's to remove.
    expect(await seedCountries()).toEqual([])
    const { docs } = await payload.find({
      collection: 'topics',
      where: { slug: { in: seedTopicSlugs } },
      pagination: false,
      overrideAccess: true,
    })
    topicsBefore = new Set(docs.map((doc) => String(doc.slug)))
    const topics = await seedTopics(payload)
    expect(topics.create).toBe(seedTopicSlugs.length - topicsBefore.size)
    expect((await seedTopics(payload)).create).toBe(0)
    for (const locale of ['en', 'fr'] as const) footers.set(locale, await readFooter(locale))
    const siteBefore = await payload.findGlobal({ slug: 'site', depth: 0, overrideAccess: true })
    navigationBefore = (siteBefore.navigation ?? []).length
    thresholdBefore = siteBefore.figuresThreshold
    mediaBefore = new Set(await mediaNamed())
  })

  afterAll(async () => {
    // The editorial seed's records, and the picks that name the countries going below.
    const editorial = readEditorial()
    await payload.updateGlobal({
      slug: 'site',
      data: { picks: { featuredClaim: null, inFocus: null, featuredArea: null }, countryPicks: [] },
      overrideAccess: true,
    })
    for (const [locale, footer] of footers) {
      await payload.updateGlobal({ slug: 'site', locale, data: { footer }, overrideAccess: true })
    }
    if (navigationBefore === 0) {
      await payload.updateGlobal({ slug: 'site', data: { navigation: [] }, overrideAccess: true })
    }
    await payload.updateGlobal({
      slug: 'site',
      data: { figuresThreshold: thresholdBefore },
      overrideAccess: true,
    })
    for (const [collection, where] of [
      ['themes', { slug: { in: editorial.themes.map((t) => t.slug) } }],
      ['pages', { slug: { in: editorial.pages.map((p) => p.slug) } }],
      ['partners', { name: { in: editorial.partners.map((p) => p.name) } }],
      ['sister-tools', { name: { in: editorial.sisterTools.map((t) => t.name) } }],
    ] as const) {
      await payload.delete({ collection, where, overrideAccess: true, trash: true })
    }
    const added = (await mediaNamed()).filter((id) => !mediaBefore.has(id))
    if (added.length > 0) {
      await payload.delete({
        collection: 'media',
        where: { id: { in: added } },
        overrideAccess: true,
      })
    }
    for (const { id } of await seedCountries()) {
      await payload.delete({
        collection: 'articles',
        where: { country: { equals: id } },
        overrideAccess: true,
        trash: true,
      })
      for (const collection of ['claims', 'terms', 'actors', 'areas', 'offices'] as const) {
        await payload.delete({
          collection,
          where: { country: { equals: id } },
          overrideAccess: true,
        })
      }
      await payload.delete({ collection: 'countries', id, overrideAccess: true })
    }
    // Children first, so no topic is left pointing at a deleted parent.
    for (const slug of [...seedTopicSlugs].reverse()) {
      if (topicsBefore.has(slug)) continue
      await payload.delete({
        collection: 'topics',
        where: { slug: { equals: slug } },
        overrideAccess: true,
      })
    }
  })

  // Kenya loads every county, governor and term twice, which takes more than the usual minute
  // on a busy machine.
  it.each(SEED_COUNTRIES)(
    'loads %s, and changes nothing the second time',
    { timeout: 180_000 },
    async (code) => {
      const first = await seedCountry(payload, code)
      for (const counts of Object.values(first.counts)) {
        expect(counts).toMatchObject({ update: 0, skip: 0, failed: 0 })
      }
      expect(first.notes).toEqual([])
      const again = await seedCountry(payload, code)
      for (const counts of Object.values(again.counts)) {
        expect(counts).toMatchObject({ create: 0, update: 0, failed: 0 })
      }
    },
  )

  it('counts each country’s published claims in the country list, for the header', async () => {
    const { items } = await sdk.getCountries('en')
    for (const code of SEED_COUNTRIES) {
      const claims = await sdk.getClaims('en', code, { limit: 1 })
      expect(items.find((country) => country.code === code)?.claims).toBe(claims.total)
    }
    expect(items.find((country) => country.code === 'ke')?.claims).toBeGreaterThan(0)
  })

  it('loads the editorial content once, and the site shows it (section 7.7)', async () => {
    const first = await seedEditorial(payload)
    expect(first).toMatchObject({ failed: 0 })
    expect(first.create).toBeGreaterThan(0)
    const again = await seedEditorial(payload)
    expect(again).toMatchObject({ create: 0, update: 0, failed: 0 })

    const site = await sdk.getSiteInfo('en')
    expect(site.picks).toEqual({
      featuredClaim: { country: 'ke', slug: 'kibra-housing' },
      inFocus: 'water-and-sanitation',
      featuredArea: { country: 'ke', slug: 'nairobi-county' },
    })
    expect(site.partners.map((p) => p.name)).toEqual(readEditorial().partners.map((p) => p.name))
    // A Kenyan partner shows for Kenya only, with its logo.
    expect(site.partners.find((p) => p.name === 'The Star')).toMatchObject({
      countries: ['ke'],
      logo: { url: expect.stringContaining('the-star'), alt: 'The Star logo' },
    })
    expect(site.sisterTools.map((t) => t.name)).toEqual(['PesaCheck'])
    expect(site.footer.about).toContain('Code for Africa')
    const french = await sdk.getSiteInfo('fr')
    expect(french.footer.about).toContain('Code for Africa, le plus grand réseau')
    // The header links to the methodology page, in each language, unless it had links already.
    if (navigationBefore === 0) {
      expect(site.navigation).toEqual([{ label: 'Methodology', url: '/methodology' }])
      expect(french.navigation).toEqual([{ label: 'Méthodologie', url: '/methodology' }])
    }

    const theme = await sdk.getTheme('fr', 'water-and-sanitation')
    if (isNotAvailable(theme)) throw new Error('The theme is not public in French.')
    expect(theme.title).toBe('Eau et assainissement')
    expect(theme.countries.map((c) => c.code).sort()).toEqual(['ci', 'ke', 'ng', 'sn'])
    expect(theme.claims.map((c) => c.slug)).toEqual([
      'nairobi-piped-water',
      'assainissement-dakar',
      'kano-boreholes',
      'eau-potable-rurale',
    ])

    const claim = await sdk.getClaim('en', 'ke', 'kibra-housing')
    if (isNotAvailable(claim)) throw new Error('The claim is not public.')
    expect(claim.analysis.map((a) => a.slug)).toEqual(['why-the-housing-money-stopped'])
    const article = await sdk.getArticle('en', 'ke', 'why-the-housing-money-stopped')
    if (isNotAvailable(article)) throw new Error('The article is not public.')
    // No byline is a normal state (section 7.7).
    expect(article.byline).toBeNull()
    expect(article.about).toEqual({
      kind: 'claim',
      slug: 'kibra-housing',
      name: 'Rebuild 1,200 units of social housing on the Kibra corridor',
    })
    expect(article.body).toContain('<p>Ground was broken on the Kibra site')

    const methodology = await sdk.getPage('fr', 'methodology')
    if (isNotAvailable(methodology)) throw new Error('The methodology is not public in French.')
    expect(methodology.title).toBe('Comment une évaluation est décidée')
    // Its "In short" list, from the seed's numbered list.
    expect(methodology.body).toMatch(/<ol[ >]/)

    const kenya = await sdk.getCountry('en', 'ke')
    if (isNotAvailable(kenya)) throw new Error('Kenya is not public.')
    // As in the design, In focus holds the editor's claims; the people are under Who is delivering.
    expect(kenya.picks.actors).toEqual([])
    expect(kenya.picks.claims.map((c) => c.slug)).toEqual([
      'kibra-housing',
      'tvet-centres',
      'health-financing-bill',
      'kibra-roads',
    ])
    expect(kenya.counts.articles).toBe(2)
    expect(kenya.about).toContain('Promises made by the president')

    // A few claims per person, so the seed lowers the threshold for percentages.
    if (thresholdBefore === 20) {
      expect(
        (await payload.findGlobal({ slug: 'site', overrideAccess: true })).figuresThreshold,
      ).toBe(readEditorial().figuresThreshold)
    }

    const overview = await sdk.getOverview('en')
    expect(overview.countries).toBeGreaterThanOrEqual(4)
    expect(overview.figures.total).toBeGreaterThan(0)
    expect(overview.sources).toBeGreaterThan(0)
  })

  it('gives the seeded records their photos once, with their credits, after the editorial content', async () => {
    const photos = readPhotos()
    // Every file the list names is in seed/data/photos.
    const dir = path.resolve(import.meta.dirname, '../../seed/data/photos')
    expect(photos.filter((photo) => !existsSync(path.join(dir, photo.file)))).toEqual([])
    const first = await seedPhotos(payload)
    // Every row names a record the countries' seed made, so none is missing.
    expect(first.missing).toEqual([])
    expect(first.create).toBe(photos.length)
    const again = await seedPhotos(payload)
    expect(again).toEqual({ create: 0, skip: photos.length, missing: [] })
    const wekesa = await sdk.getActor('en', 'ke', 'achieng-wekesa')
    if (isNotAvailable(wekesa)) throw new Error("Achieng' Wekesa is not published in English")
    expect(wekesa.image).toMatchObject({
      url: expect.stringContaining('ke-actor-achieng-wekesa'),
      credit: expect.stringContaining('Unsplash'),
    })
    const kenya = await sdk.getCountry('en', 'ke')
    if (isNotAvailable(kenya)) throw new Error('Kenya is not published in English')
    expect(kenya.image?.credit).toContain('Unsplash')
    // Every seeded claim has one, so claim pages and lists show a photograph.
    const { docs: claims } = await payload.find({
      collection: 'claims',
      where: { country: { in: (await seedCountries()).map((country) => country.id) } },
      locale: 'en',
      depth: 0,
      pagination: false,
      overrideAccess: true,
    })
    expect(claims.length).toBeGreaterThan(0)
    expect(claims.filter((claim) => !claim.image).map((claim) => claim.title)).toEqual([])
    const kibra = await sdk.getClaim('en', 'ke', 'kibra-housing')
    if (isNotAvailable(kibra)) throw new Error('The Kibra housing claim is not published')
    expect(kibra.image).toMatchObject({
      url: expect.stringContaining('ke-claim-kibra-housing'),
      credit: expect.stringContaining('Unsplash'),
    })
  })

  it('leaves an actor an editor held on hold, and says when a country is held', async () => {
    const { docs } = await payload.find({
      collection: 'actors',
      where: { slug: { equals: 'njeri-mwathi' } },
      overrideAccess: true,
    })
    const [sakaja] = docs
    if (!sakaja) throw new Error('The seed has no Njeri Mwathi')
    await payload.update({
      collection: 'actors',
      id: sakaja.id,
      data: { recordStatus: 'hold' },
      overrideAccess: true,
    })
    const { docs: countries } = await payload.find({
      collection: 'countries',
      where: { code: { equals: 'ke' } },
      overrideAccess: true,
    })
    const ke = countries[0]?.id ?? ''
    await payload.update({
      collection: 'countries',
      id: ke,
      data: { recordStatus: 'hold' },
      overrideAccess: true,
    })
    const again = await seedCountry(payload, 'ke')
    expect(again.notes).toEqual([expect.stringContaining('set to hold')])
    const after = await payload.findByID({
      collection: 'actors',
      id: sakaja.id,
      overrideAccess: true,
    })
    expect(after.recordStatus).toBe('hold')
    await payload.update({
      collection: 'actors',
      id: sakaja.id,
      data: { recordStatus: 'ready' },
      overrideAccess: true,
    })
    await payload.update({
      collection: 'countries',
      id: ke,
      data: { recordStatus: 'ready' },
      overrideAccess: true,
    })
  })

  it('gives Kenya its president, and Nairobi its governor and her predecessor', async () => {
    expect(await sdk.getRedirect('en', '/ke/president')).toEqual({
      to: '/ke/e/daniel-ochieng',
      permanent: false,
    })
    const governors = await sdk.getActors('en', 'ke', { stage: 'current', office: 'governor' })
    expect(governors.total).toBe(4)
    expect(await sdk.getActor('en', 'ke', 'mutiso-kilonzo')).toMatchObject({
      stage: 'past',
      terms: [{ successor: { slug: 'achieng-wekesa' } }],
    })
    // Kenyan places have Swahili names too. The tests do not switch Swahili on,
    // so the name is read from the record rather than the site.
    const nairobi = await payload.find({
      collection: 'areas',
      where: { slug: { equals: 'nairobi-county' } },
      locale: 'sw',
      overrideAccess: true,
    })
    expect(nairobi.docs[0]?.name).toBe('Kaunti ya Nairobi')
    expect(await sdk.getActor('en', 'ke', 'daniel-ochieng')).toMatchObject({
      stage: 'current',
      seats: [{ office: { slug: 'president' } }],
    })
  })

  it('gives Senegal, Nigeria and Côte d’Ivoire their officials and claims', async () => {
    expect(await sdk.getActor('fr', 'sn', 'aissata-diallo')).toMatchObject({
      seats: [{ office: { slug: 'mayor', name: 'Maire' } }],
    })
    expect((await sdk.getAreas('fr', 'sn', 'senegal')).total).toBe(14)
    const claims = await sdk.getClaims('fr', 'sn')
    expect(claims.total).toBe(3)
    expect(claims.items[0]?.topic?.name).toBeTruthy()
    expect((await sdk.getClaims('en', 'ng')).total).toBe(1)
    expect((await sdk.getClaims('fr', 'ci')).total).toBe(1)
  })

  it('gives Kenya claims on shared topics, with their figures', async () => {
    const claims = await sdk.getClaims('en', 'ke', { actor: 'achieng-wekesa' })
    expect(claims.total).toBe(5)
    expect(claims.figures.total).toBe(5)
    expect(await sdk.getTopic('en', 'housing')).toMatchObject({
      countries: [{ country: { code: 'ke' }, figures: { total: 1 } }],
    })
  })

  it('finds everyone who represents Nairobi, from the president down (section 7.11)', async () => {
    const results = await sdk.search('en', 'Nairobi')
    if ('error' in results) throw new Error('Search is not available in English')
    const [place] = results.places
    expect(place?.area.slug).toBe('nairobi-county')
    const seats = (place?.representatives ?? []).map((seat) => ({
      office: seat.office.slug,
      area: seat.area?.slug ?? null,
      holders: seat.holders.map((h) => h.slug),
    }))
    expect(seats).toContainEqual({ office: 'president', area: null, holders: ['daniel-ochieng'] })
    expect(seats).toContainEqual({
      office: 'governor',
      area: 'nairobi-county',
      holders: ['achieng-wekesa'],
    })
    expect(seats).toContainEqual({
      office: 'senator',
      area: 'nairobi-county',
      holders: ['boniface-kimathi'],
    })
    expect(seats).toContainEqual({
      office: 'member-of-parliament',
      area: 'kibra',
      holders: ['njeri-mwathi'],
    })
  })

  it('lists everyone who answers for Nairobi County on its page, as search does', async () => {
    const area = await sdk.getArea('en', 'ke', 'nairobi-county')
    if (isNotAvailable(area)) throw new Error('Nairobi County is not published in English')
    const holders = area.representatives.flatMap((seat) => seat.holders.map((h) => h.slug))
    expect(holders).toEqual(
      expect.arrayContaining([
        'daniel-ochieng',
        'achieng-wekesa',
        'boniface-kimathi',
        'njeri-mwathi',
      ]),
    )
    // The president's seat is national; the MP's is inside the county.
    expect(area.representatives[0]).toMatchObject({ office: { slug: 'president' }, area: null })
    expect(area.representatives).toContainEqual(
      expect.objectContaining({ area: expect.objectContaining({ slug: 'kibra' }) }),
    )
  })

  it('finds a misspelt county, and a French place without its accents', async () => {
    const misspelt = await sdk.search('en', 'Nairbi')
    expect('places' in misspelt && misspelt.places[0]?.area.slug).toBe('nairobi-county')
    const french = await sdk.search('fr', 'Senegal')
    expect('places' in french && french.places.map((p) => p.area.name)).toContain('Sénégal')
  })

  it('rates claims from their seeded updates, with evidence', async () => {
    const claim = await sdk.getClaim('en', 'ke', 'kibra-housing')
    if (isNotAvailable(claim)) throw new Error('The claim is not public.')
    expect(claim.rating?.slug).toBe('stalled')
    expect(claim.evidence).toHaveLength(3)
    expect(claim.evidence.every((e) => e.url?.startsWith('https://'))).toBe(true)
    const wekesa = await sdk.getActor('en', 'ke', 'achieng-wekesa')
    if (isNotAvailable(wekesa)) throw new Error('The actor is not public.')
    expect(wekesa.latestChanges.length).toBeGreaterThan(0)
    const dakar = await sdk.getClaimHistory('fr', 'sn', 'assainissement-dakar')
    if (isNotAvailable(dakar)) throw new Error('The history is not public in French.')
    expect(dakar.updates.map((u) => u.title)).toContain(
      'Les travaux ont atteint deux quartiers sur neuf',
    )
  })

  it("answers every endpoint in the contract's shape (section 15, rule 3)", async () => {
    const transport = testTransport()
    const [claim] = (await sdk.getClaims('en', 'ke', { actor: 'achieng-wekesa', limit: 1 })).items
    if (!claim) throw new Error("The seed has no claim by Achieng' Wekesa")
    // One call for each endpoint in the contract, on seeded records.
    const calls: [endpoint: string, path: string, query?: Record<string, string>][] = [
      ['/site', '/site'],
      ['/countries', '/countries'],
      ['/countries/{code}', '/countries/ke'],
      ['/countries/{code}/offices', '/countries/ke/offices'],
      ['/countries/{code}/areas', '/countries/ke/areas', { parent: 'kenya' }],
      ['/countries/{code}/areas/{area}', '/countries/ke/areas/nairobi-county'],
      ['/countries/{code}/seats/{office}', '/countries/ke/seats/president'],
      ['/countries/{code}/seats/{area}/{office}', '/countries/ke/seats/nairobi-county/governor'],
      ['/countries/{code}/actors', '/countries/ke/actors', { stage: 'current', limit: '5' }],
      ['/countries/{code}/actors/{slug}', '/countries/ke/actors/achieng-wekesa'],
      ['/countries/{code}/claims', '/countries/ke/claims', { sort: 'deadline' }],
      ['/countries/{code}/claims/{slug}', `/countries/ke/claims/${claim.slug}`],
      ['/countries/{code}/claims/{slug}/history', `/countries/ke/claims/${claim.slug}/history`],
      ['/countries/{code}/articles', '/countries/ke/articles', { about: `claim:${claim.slug}` }],
      ['/countries/{code}/articles/{slug}', '/countries/ke/articles/why-the-housing-money-stopped'],
      ['/topics', '/topics'],
      ['/topics/{slug}', '/topics/housing'],
      ['/themes', '/themes'],
      ['/themes/{slug}', '/themes/water-and-sanitation'],
      ['/pages/list', '/pages/list'],
      ['/pages', '/pages', { path: 'methodology' }],
      ['/overview', '/overview'],
      ['/search', '/search', { q: 'Nairobi', country: 'ke' }],
      ['/redirects', '/redirects', { path: '/ke/president' }],
    ]
    expect(new Set(calls.map(([endpoint]) => endpoint))).toEqual(
      new Set(V1_ENDPOINTS.map((e) => e.path)),
    )
    for (const [endpoint, path, query] of calls) {
      const { status, body } = await transport.get(path, { locale: 'en', ...query })
      expect(status, path).toBe(200)
      const schema = V1_ENDPOINTS.find((e) => e.path === endpoint)?.response
      expect(schema?.safeParse(body).error, path).toBeUndefined()
    }
    // A claim not published in Arabic, which the tests switch on, answers in the
    // contract's "not available" shape (section 8.3).
    const missing = await transport.get(`/countries/ke/claims/${claim.slug}`, { locale: 'ar' })
    expect(missing.status).toBe(404)
    expect(NotAvailable.safeParse(missing.body).error).toBeUndefined()
  })
})
