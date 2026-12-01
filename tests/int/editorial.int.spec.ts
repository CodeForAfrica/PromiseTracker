import { readFileSync } from 'node:fs'
import path from 'node:path'

import { getPayload } from '@promisetracker/cms'
import type { CountryCode, ImportTarget } from '@promisetracker/plugin-core'
import {
  csvImporter,
  guessMapping,
  runImportPlan,
  setTagRefresher,
} from '@promisetracker/plugin-core'
import { sectionField } from '@promisetracker/plugin-site'
import { createSdk, isNotAvailable } from '@promisetracker/sdk'
import type { CollectionSlug, Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { richText } from '../../seed/seed'
import { unusedCountryCodes } from '../countries'
import { testTransport } from './transport'

/**
 * The editorial layer against the database (sections 7.7, 10.3, 10.6 and
 * 11.2): editor pages and their addresses, articles and their bylines,
 * themes, picks and section overrides, and rich text made safe to show.
 */
describe('editorial content', () => {
  let payload: Payload
  let code: CountryCode
  let country: string
  let actor: string
  let claim: string
  let heldClaim: string
  const sdk = createSdk(testTransport())
  const word = crypto.randomUUID().slice(0, 8)
  const made: { collection: CollectionSlug; id: string }[] = []

  const create = async (collection: CollectionSlug, data: Record<string, unknown>) => {
    const doc = await payload.create({
      collection,
      data: data as never,
      locale: 'en',
      overrideAccess: true,
    })
    made.unshift({ collection, id: String(doc.id) })
    return String(doc.id)
  }

  beforeAll(async () => {
    payload = await getPayload()
    setTagRefresher(async () => {})
    ;[code = 'cv'] = (await unusedCountryCodes(payload, 1)) as CountryCode[]
    country = await create('countries', { code, recordStatus: 'ready' })
    actor = await create('actors', {
      name: `Ilvanne ${word}`,
      kind: 'person',
      country,
      recordStatus: 'ready',
    })
    // A person appears once their first term starts.
    const office = await create('offices', {
      name: 'President',
      areaType: 'country',
      holdersPerSeat: 1,
      order: 1,
      country,
    })
    await create('terms', { actor, office, startsOn: '2022-09-13T12:00:00.000Z' })
    const topic = await create('topics', { name: `${word} water` })
    // A claim is published with a topic and a source, once verified (sections 5.1 and 8.1).
    const ready = {
      topic,
      sourceUrl: 'https://example.org/manifesto',
      recordStatus: 'ready',
      verification: { verdict: 'verified' },
    }
    claim = await create('claims', { title: `Pipe ${word} water`, actor, ...ready })
    heldClaim = await create('claims', {
      title: `Pave ${word} roads`,
      actor,
      ...ready,
      recordStatus: 'hold',
    })
  })

  afterAll(async () => {
    await payload.updateGlobal({
      slug: 'site',
      data: {
        picks: { featuredClaim: null, inFocus: null, featuredArea: null },
        countryPicks: [],
        sections: {},
      } as never,
      overrideAccess: true,
    })
    for (const { collection, id } of made) {
      await payload.delete({ collection, id, overrideAccess: true, trash: true }).catch(() => {})
    }
  })

  describe('editor pages (section 11.2)', () => {
    it.each([
      ['ke', 'two letters, which are for countries'],
      ['topics', 'one of the site’s own words'],
      ['themes', 'one of the site’s own words'],
      ['search', 'one of the site’s own words'],
      ['opengraph-image', 'one of the site’s own words'],
      ['officials', 'a word a country’s addresses use'],
    ])('refuses the slug "%s": %s', async (slug) => {
      await expect(
        payload.create({
          collection: 'pages',
          data: { title: `Page ${word}`, slug } as never,
          locale: 'en',
          overrideAccess: true,
        }),
      ).rejects.toThrow(/two-letter|used by the site/)
    })

    it('nests pages, moves those under one that moves, and leads a link page to the sister site', async () => {
      const about = await create('pages', {
        title: 'About',
        slug: `about-${word}`,
        body: richText([{ p: 'Who we are.' }]),
        recordStatus: 'ready',
      })
      await create('pages', {
        title: 'Guides',
        slug: 'guides',
        parent: about,
        recordStatus: 'ready',
      })
      await create('pages', {
        title: 'Fact-checks',
        slug: 'fact-checks',
        parent: about,
        link: 'https://pesacheck.org',
        recordStatus: 'ready',
      })
      const page = await sdk.getPage('en', `about-${word}`)
      if (isNotAvailable(page)) throw new Error('The page is not public.')
      expect(page.body).toBe('<p>Who we are.</p>')
      expect(page.children.map((c) => [c.path, c.link])).toEqual([
        [`about-${word}/guides`, null],
        [`about-${word}/fact-checks`, 'https://pesacheck.org'],
      ])
      const guides = await sdk.getPage('en', `about-${word}/guides`)
      if (isNotAvailable(guides)) throw new Error('The page is not public.')
      expect(guides.parents.map((p) => p.title)).toEqual(['About'])

      await payload.update({
        collection: 'pages',
        id: about,
        data: { slug: `who-we-are-${word}` },
        overrideAccess: true,
      })
      const moved = await sdk.getPage('en', `who-we-are-${word}/guides`)
      expect(isNotAvailable(moved) ? null : moved.title).toBe('Guides')
    })

    it('refuses a second page at the same address', async () => {
      await create('pages', { title: 'Team', slug: `team-${word}` })
      await expect(
        payload.create({
          collection: 'pages',
          data: { title: 'Team again', slug: `team-${word}` } as never,
          locale: 'en',
          overrideAccess: true,
        }),
      ).rejects.toThrow(/Another page/)
    })
  })

  describe('articles (section 7.7)', () => {
    it('shows a byline only when set and not hidden, and lists articles about a record', async () => {
      const body = richText([
        { p: 'What changed.' },
        { link: { text: 'A safe source', url: 'https://example.org/source' } },
        { link: { text: 'An unsafe one', url: 'javascript:alert(1)' } },
      ])
      const base = { country, about: { relationTo: 'claims', value: claim }, recordStatus: 'ready' }
      await create('articles', {
        ...base,
        title: `First look ${word}`,
        date: '2024-01-10',
        body,
      })
      await create('articles', {
        ...base,
        title: `Second look ${word}`,
        date: '2024-03-01',
        byline: 'A. Writer',
      })
      await create('articles', {
        ...base,
        title: `Third look ${word}`,
        date: '2024-02-01',
        byline: 'B. Writer',
        hideByline: true,
      })
      const list = await sdk.getArticles('en', code, { about: `claim:pipe-${word}-water` })
      // The latest first.
      expect(list.items.map((a) => [a.title, a.byline])).toEqual([
        [`Second look ${word}`, 'A. Writer'],
        [`Third look ${word}`, null],
        [`First look ${word}`, null],
      ])
      const found = await sdk.getClaim('en', code, `pipe-${word}-water`)
      if (isNotAvailable(found)) throw new Error('The claim is not public.')
      expect(found.analysis).toHaveLength(3)

      const first = await sdk.getArticle('en', code, `first-look-${word}`)
      if (isNotAvailable(first)) throw new Error('The article is not public.')
      // A link to anything but the web, email or this site loses its address.
      expect(first.body).toContain('href="https://example.org/source"')
      expect(first.body).not.toContain('javascript:')
      expect(first.body).toContain('href="#"')
    })

    it('leaves out an article whose subject is not public, and refuses one in another country', async () => {
      await create('articles', {
        country,
        about: { relationTo: 'claims', value: heldClaim },
        title: `Held subject ${word}`,
        date: '2024-04-01',
        recordStatus: 'ready',
      })
      const list = await sdk.getArticles('en', code)
      expect(list.items.map((a) => a.title)).not.toContain(`Held subject ${word}`)

      const [elsewhere = 'ls'] = (await unusedCountryCodes(payload, 1)) as CountryCode[]
      const otherCountry = await create('countries', { code: elsewhere, recordStatus: 'ready' })
      await expect(
        payload.create({
          collection: 'articles',
          data: {
            country: otherCountry,
            about: { relationTo: 'claims', value: claim },
            title: `Wrong country ${word}`,
            date: '2024-04-01',
          } as never,
          locale: 'en',
          overrideAccess: true,
        }),
      ).rejects.toThrow(/in the article’s country/)
    })
  })

  describe('themes, picks and sections', () => {
    it('lists only published claims in a theme, and gives the picks only while they are public', async () => {
      const theme = await create('themes', {
        title: `Water ${word}`,
        claims: [heldClaim, claim],
        countries: [country],
        recordStatus: 'ready',
      })
      const found = await sdk.getTheme('en', `water-${word}`)
      if (isNotAvailable(found)) throw new Error('The theme is not public.')
      expect(found.claims.map((c) => c.slug)).toEqual([`pipe-${word}-water`])
      expect(found.figures.map((f) => f.country.code)).toEqual([code])

      // Saved as an editor would, who can pick a claim still on hold.
      const editor = await create('users', {
        email: `editor-${word}@example.org`,
        password: `pw-${crypto.randomUUID()}`,
        name: 'Editor',
        roles: ['super-admin'],
      })
      await payload.updateGlobal({
        slug: 'site',
        user: {
          ...(await payload.findByID({ collection: 'users', id: editor, overrideAccess: true })),
          collection: 'users',
        },
        data: {
          picks: { featuredClaim: heldClaim, inFocus: theme },
          countryPicks: [{ country, actors: [actor], claims: [heldClaim, claim] }],
        } as never,
        overrideAccess: true,
      })
      const site = await sdk.getSiteInfo('en')
      // The held claim is not public, so it is no pick.
      expect(site.picks.featuredClaim).toBeNull()
      expect(site.picks.inFocus).toBe(`water-${word}`)
      const picked = await sdk.getCountry('en', code)
      if (isNotAvailable(picked)) throw new Error('The country is not public.')
      expect(picked.picks.actors.map((a) => a.name)).toEqual([`Ilvanne ${word}`])
      expect(picked.picks.claims.map((c) => c.slug)).toEqual([`pipe-${word}-water`])
    })

    it('tells the site which sections an editor forced on or off, and no others', async () => {
      await payload.updateGlobal({
        slug: 'site',
        data: {
          sections: {
            [sectionField('home.partners')]: 'off',
            [sectionField('country.officials')]: 'on',
            [sectionField('home.tracked')]: 'auto',
          },
        } as never,
        overrideAccess: true,
      })
      const site = await sdk.getSiteInfo('en')
      expect(site.sections).toEqual({ 'home.partners': 'off', 'country.officials': 'on' })
    })

    it('keeps interface text an editor saved, per language, and fills the rest', async () => {
      await payload.updateGlobal({
        slug: 'site',
        locale: 'fr',
        data: { strings: { inFocus: 'En ce moment' } } as never,
        overrideAccess: true,
      })
      const fr = await sdk.getSiteInfo('fr')
      expect(fr.strings.inFocus).toBe('En ce moment')
      expect(fr.strings.latestAnalysis).toBe('Dernières analyses')
      const en = await sdk.getSiteInfo('en')
      expect(en.strings.inFocus).toBe('In focus')
      await expect(
        payload.updateGlobal({
          slug: 'site',
          locale: 'fr',
          data: { strings: { notAString: 'x' } } as never,
          overrideAccess: true,
        }),
      ).rejects.toThrow()
      await payload.updateGlobal({
        slug: 'site',
        locale: 'fr',
        data: { strings: null } as never,
        overrideAccess: true,
      })
    })
  })
  describe('rich text and renamed addresses (sections 7.7 and 11.2)', () => {
    /** A paragraph with a link to a record, as the admin's link feature saves it. */
    const linkTo = (relationTo: string, value: string, label: string) => ({
      type: 'paragraph',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      textFormat: 0,
      textStyle: '',
      children: [
        {
          type: 'link',
          format: '',
          indent: 0,
          version: 3,
          direction: 'ltr',
          fields: { linkType: 'internal', newTab: false, doc: { relationTo, value } },
          children: [
            {
              type: 'text',
              text: label,
              format: 0,
              style: '',
              mode: 'normal',
              detail: 0,
              version: 1,
            },
          ],
        },
      ],
    })

    it('gives internal links their public address, keeps hidden ones as text, and shows images', async () => {
      // One pixel, so the upload is a real image.
      const png = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      )
      const image = await payload.create({
        collection: 'media',
        data: { alt: `Pipes ${word}` },
        file: { data: png, mimetype: 'image/png', name: `pipes-${word}.png`, size: png.length },
        overrideAccess: true,
      })
      made.unshift({ collection: 'media', id: String(image.id) })
      const body = richText([{ p: 'Read on.' }]) as { root: { children: unknown[] } }
      body.root.children.push(
        linkTo('claims', claim, 'The pledge'),
        linkTo('claims', heldClaim, 'A held pledge'),
        linkTo('actors', actor, 'The president'),
        {
          type: 'upload',
          format: '',
          version: 3,
          relationTo: 'media',
          value: String(image.id),
          fields: null,
        },
      )
      await create('articles', {
        country,
        about: { relationTo: 'claims', value: claim },
        title: `Linked ${word}`,
        date: '2024-04-01',
        body,
        recordStatus: 'ready',
      })
      const article = await sdk.getArticle('en', code, `linked-${word}`)
      if (isNotAvailable(article)) throw new Error('The article is not public.')
      expect(article.body).toContain(`href="/en/${code}/p/pipe-${word}-water"`)
      expect(article.body).toContain(`href="/en/${code}/e/ilvanne-${word}"`)
      // A record the reader cannot see is named, without a link to it.
      expect(article.body).toContain('A held pledge')
      expect(article.body).not.toContain('href="#"')
      expect(article.body).toMatch(/<img[^>]+alt="Pipes /)

      const page = await create('pages', {
        title: 'Images',
        slug: `images-${word}`,
        body,
        recordStatus: 'ready',
      })
      expect(page).toBeTruthy()
      const shown = await sdk.getPage('en', `images-${word}`)
      if (isNotAvailable(shown)) throw new Error('The page is not public.')
      expect(shown.body).toMatch(/<img[^>]+alt="Pipes /)
    })

    it('leads a renamed article and a renamed theme to their new addresses', async () => {
      const article = await create('articles', {
        country,
        about: { relationTo: 'claims', value: claim },
        title: `Old name ${word}`,
        date: '2024-05-01',
        recordStatus: 'ready',
      })
      await payload.update({
        collection: 'articles',
        id: article,
        data: { slug: `new-name-${word}` },
        overrideAccess: true,
      })
      expect(await sdk.getRedirect('en', `/${code}/a/old-name-${word}`)).toEqual({
        to: `/${code}/a/new-name-${word}`,
        permanent: true,
      })
      const theme = await create('themes', {
        title: `Roads ${word}`,
        claims: [claim],
        countries: [country],
        recordStatus: 'ready',
      })
      await payload.update({
        collection: 'themes',
        id: theme,
        data: { slug: `transport-${word}` },
        overrideAccess: true,
      })
      expect(await sdk.getRedirect('en', `/themes/roads-${word}`)).toEqual({
        to: `/themes/transport-${word}`,
        permanent: true,
      })
      expect(await sdk.getRedirect('en', `/themes/never-${word}`)).toBeNull()
    })

    it('refuses a page under a parent that no longer exists', async () => {
      const gone = await create('pages', { title: 'Gone', slug: `gone-${word}` })
      await payload.delete({ collection: 'pages', id: gone, overrideAccess: true })
      await expect(
        payload.create({
          collection: 'pages',
          data: { title: 'Orphan', slug: `orphan-${word}`, parent: gone } as never,
          locale: 'en',
          overrideAccess: true,
        }),
      ).rejects.toThrow(/no longer exists|invalid/i)
    })
  })
})

/**
 * What the redesign's cards and pages show (sections 10.2 and 12.1): a
 * claim's sources and place, an actor's record and term, the share-kept and
 * claim-count sorts, and the figures of an area and a country. With the
 * fictional records in tests/fixtures, in a small country no one tracks.
 */
describe('what the cards show', () => {
  let payload: Payload
  let code: CountryCode
  let country: string
  const topics: string[] = []
  const sdk = createSdk(testTransport())

  const load = async (target: ImportTarget, name: string) => {
    const data = readFileSync(path.resolve(import.meta.dirname, '../fixtures', name))
    const content = { filename: name, mimeType: 'text/csv', data: new Uint8Array(data) }
    const { headings } = await csvImporter.inspect(content, {} as never)
    const rows = []
    for await (const row of csvImporter.rows(content, {} as never)) rows.push(row)
    const mapping =
      target === 'areas'
        ? { name: 'Name', type: 'Type', parent: 'Parent' }
        : guessMapping(target, headings)
    return runImportPlan(payload, {
      target,
      country,
      headings,
      rows,
      mapping,
      commit: true,
      ...(target === 'claims' || target === 'claim-updates'
        ? { onCreate: { recordStatus: 'ready' } }
        : {}),
    })
  }

  beforeAll(async () => {
    payload = await getPayload()
    setTagRefresher(async () => {})
    ;[code = 'sc'] = (await unusedCountryCodes(payload, 1)) as CountryCode[]
    // Test set-up writes as the system.
    country = (
      await payload.create({
        collection: 'countries',
        locale: 'en',
        data: { code, recordStatus: 'ready' },
        overrideAccess: true,
      })
    ).id
    for (const [target, name] of [
      ['offices', 'kenya-offices.csv'],
      ['areas', 'kenya-areas.csv'],
      ['actors', 'kenya-actors.csv'],
      ['terms', 'kenya-terms.csv'],
    ] as const) {
      expect((await load(target, name)).errors).toEqual([])
    }
    await payload.update({
      collection: 'actors',
      where: { country: { equals: country } },
      data: { recordStatus: 'ready' },
      overrideAccess: true,
    })
    // The fixtures' claims name Housing and Health, which another test may have made.
    for (const name of ['Housing', 'Health']) {
      const { totalDocs } = await payload.count({
        collection: 'topics',
        where: { name: { equals: name } },
        overrideAccess: true,
      })
      if (totalDocs === 0) {
        const created = await payload.create({
          collection: 'topics',
          locale: 'en',
          data: { name },
          overrideAccess: true,
        })
        topics.push(created.id)
      }
    }
    expect((await load('claims', 'kenya-claims.csv')).errors).toEqual([])
    expect((await load('claim-updates', 'kenya-claim-updates.csv')).errors).toEqual([])
  })

  afterAll(async () => {
    for (const collection of ['claims', 'terms', 'actors', 'areas', 'offices'] as const) {
      await payload.delete({
        collection,
        where: { country: { equals: country } },
        overrideAccess: true,
      })
    }
    await payload.delete({ collection: 'countries', id: country, overrideAccess: true })
    for (const id of topics) {
      await payload.delete({ collection: 'topics', id, trash: true, overrideAccess: true })
    }
  })

  it('counts a claim’s sources, and gives its place and last review', async () => {
    const claim = await sdk.getClaim('en', code, 'a-clinic-in-every-county')
    if (isNotAvailable(claim)) throw new Error('The claim is not public.')
    // Three updates, each with its own piece of evidence.
    expect(claim.sources).toBe(3)
    expect(claim.lastReviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // The President's claim is national, so it names no place.
    expect(claim.place).toBeNull()
    const { items } = await sdk.getClaims('en', code, { actor: 'amani-otieno' })
    expect(items[0]).toMatchObject({ sources: 3, image: null })
  })

  it('filters claims by the people holding an area’s seats today', async () => {
    const claims = await sdk.getClaims('en', code, { area: 'nairobi-county' })
    expect(claims.items.map((c) => c.actor.slug)).toEqual(['achieng-wekesa', 'achieng-wekesa'])
    expect((await sdk.getClaims('en', code, { area: 'mombasa-county' })).total).toBe(0)
    expect((await sdk.getClaims('en', code, { area: 'nowhere' })).total).toBe(0)
  })

  it('gives each actor their record and latest term, and sorts by claims and share kept', async () => {
    const byClaims = await sdk.getActors('en', code, { kind: 'person', sort: 'claims' })
    expect(byClaims.items[0]).toMatchObject({
      slug: 'achieng-wekesa',
      record: { total: 2 },
      term: { startsOn: '2022-08-25', endsOn: null, seat: { office: { slug: 'governor' } } },
    })
    // Amani Otieno's one claim is in progress, in the first tier; Achieng Wekesa's are not.
    const byKept = await sdk.getActors('en', code, { kind: 'person', sort: 'kept' })
    expect(byKept.items[0]?.slug).toBe('amani-otieno')
    expect(byKept.items.find((a) => a.slug === 'baraka-njoroge')?.term).toMatchObject({
      endsOn: '2022-08-25',
    })
  })

  it('counts an actor’s updates in the last year, and gives their latest term', async () => {
    const actor = await sdk.getActor('en', code, 'amani-otieno')
    if (isNotAvailable(actor)) throw new Error('The actor is not public.')
    // The fixtures' updates are from 2023 and 2024.
    expect(actor.changedLastYear).toBe(0)
    expect(actor.term?.seat?.office.slug).toBe('president')
    expect(actor.record.total).toBe(1)
  })

  it('gives an area its officials and their combined figures', async () => {
    const area = await sdk.getArea('en', code, 'nairobi-county')
    if (isNotAvailable(area)) throw new Error('The area is not public.')
    expect(area).toMatchObject({ officials: 3, figures: { total: 2 }, image: null })
    expect(area.description).toBeNull()
  })

  it('gives a country its figures, officials and latest review', async () => {
    const found = await sdk.getCountry('en', code)
    if (isNotAvailable(found)) throw new Error('The country is not public.')
    expect(found.figures.total).toBe(3)
    expect(found.officials).toBe(found.counts.currentHolders)
    expect(found.lastReviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // No party in the fixtures has claims of its own.
    expect(found.parties).toEqual([])
    const list = await sdk.getCountries('en')
    expect(list.items.find((c) => c.code === code)).toMatchObject({
      figures: { total: 3 },
      officials: found.officials,
    })
  })

  it('says what evidence each default rating needs, in each language', async () => {
    const requirement = async (locale: 'en' | 'fr') =>
      (await sdk.getSiteInfo(locale)).ratingScales
        .flatMap((scale) => scale.ratings)
        .find((r) => r.slug === 'completed')?.requirement
    expect(await requirement('en')).toBe('Evidence of delivery')
    expect(await requirement('fr')).toBe('Preuve de livraison')
  })
})
