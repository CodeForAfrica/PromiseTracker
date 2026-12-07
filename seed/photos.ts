import { readFileSync } from 'node:fs'
import path from 'node:path'

import { readCsv } from '@promisetracker/plugin-core'
import type { Payload } from 'payload'

import { imageType } from './media'

/**
 * Photos for the seeded people, countries, places, claims, articles, theme
 * and methodology page: the design's sample photographs from Unsplash, listed in
 * `seed/data/photos.csv` with their credits. The files are in `seed/data/photos`.
 *
 * Like the rest of the seed it never overwrites: a record that has an image,
 * such as one an editor chose, keeps it.
 */

const DATA = path.resolve(import.meta.dirname, 'data')

/** Seeding writes as the system, so every read and write below overrides access. */
const SYSTEM = { overrideAccess: true } as const

const KINDS = ['actor', 'country', 'area', 'claim', 'article', 'theme', 'page'] as const
type PhotoKind = (typeof KINDS)[number]
const isKind = (value: string): value is PhotoKind => (KINDS as readonly string[]).includes(value)

export type Photo = {
  /** Empty for a theme or a page, which belong to no country. */
  code: string
  kind: PhotoKind
  /** A person's or place's name, a claim's English title, a country's name, or a slug for the rest. */
  name: string
  file: string
  credit: string
  source: string
}

export function readPhotos(): Photo[] {
  const { headings, rows } = readCsv({
    filename: 'photos.csv',
    mimeType: 'text/csv',
    data: new Uint8Array(readFileSync(path.join(DATA, 'photos.csv'))),
  })
  const cell = (values: readonly string[], heading: string) =>
    values[headings.indexOf(heading)]?.trim() ?? ''
  return rows.map(({ values }) => {
    const kind = cell(values, 'Kind')
    if (!isKind(kind)) throw new Error(`photos.csv: "${kind}" is not one of ${KINDS.join(', ')}`)
    return {
      code: cell(values, 'Country').toLowerCase(),
      kind,
      name: cell(values, 'Name'),
      file: cell(values, 'File'),
      credit: cell(values, 'Credit'),
      source: cell(values, 'Source'),
    }
  })
}

export type PhotoCounts = { create: number; skip: number; missing: string[] }

const COLLECTIONS = {
  actor: 'actors',
  area: 'areas',
  claim: 'claims',
  article: 'articles',
  theme: 'themes',
  page: 'pages',
} as const

/** Uploads each photo once and gives it to its record when the record has none. */
export async function seedPhotos(payload: Payload): Promise<PhotoCounts> {
  const counts: PhotoCounts = { create: 0, skip: 0, missing: [] }
  const { docs: countries } = await payload.find({
    collection: 'countries',
    depth: 0,
    pagination: false,
    ...SYSTEM,
  })
  for (const photo of readPhotos()) {
    const label = `${photo.code || photo.kind}/${photo.name}`
    const country = countries.find((doc) => doc.code.toLowerCase() === photo.code)
    if (photo.code && !country) {
      counts.missing.push(label)
      continue
    }
    if (photo.kind === 'country') {
      if (!country) {
        counts.missing.push(label)
        continue
      }
      if (country.image) {
        counts.skip += 1
        continue
      }
      await payload.update({
        collection: 'countries',
        id: country.id,
        data: { image: await upload(payload, photo), imageCredit: photo.credit },
        ...SYSTEM,
      })
      counts.create += 1
      continue
    }
    // A person or a place by name and a claim by its English title, within the country.
    // The rest by slug: an article within its country, a theme or a page on its own.
    const collection = COLLECTIONS[photo.kind]
    const named =
      photo.kind === 'actor' || photo.kind === 'area'
        ? { name: { equals: photo.name } }
        : photo.kind === 'claim'
          ? { title: { equals: photo.name } }
          : { slug: { equals: photo.name } }
    const { docs } = await payload.find({
      collection,
      where: { and: [...(country ? [{ country: { equals: country.id } }] : []), named] },
      locale: 'en',
      depth: 0,
      limit: 1,
      ...SYSTEM,
    })
    const [record] = docs
    if (!record) {
      counts.missing.push(label)
      continue
    }
    if (record.image) {
      counts.skip += 1
      continue
    }
    const image = await upload(payload, photo)
    // Articles and themes have no credit field. Their photo's credit stays in photos.csv.
    const credit =
      photo.kind === 'article' || photo.kind === 'theme' ? {} : { imageCredit: photo.credit }
    await payload.update({
      collection,
      id: record.id,
      data: { image, ...credit },
      ...SYSTEM,
    })
    counts.create += 1
  }
  return counts
}

/** The photo's media id, uploading it only when an earlier run has not. */
async function upload(payload: Payload, photo: Photo): Promise<string> {
  const { docs } = await payload.find({
    collection: 'media',
    where: { filename: { equals: photo.file } },
    limit: 1,
    ...SYSTEM,
  })
  const [existing] = docs
  if (existing) return existing.id
  const data = readFileSync(path.join(DATA, 'photos', photo.file))
  const media = await payload.create({
    collection: 'media',
    data: { alt: photo.name },
    file: {
      data,
      mimetype: imageType(photo.file),
      name: photo.file,
      size: data.length,
    },
    ...SYSTEM,
  })
  return media.id
}
