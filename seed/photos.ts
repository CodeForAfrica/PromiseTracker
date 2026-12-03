import { readFileSync } from 'node:fs'
import path from 'node:path'

import { readCsv } from '@promisetracker/plugin-core'
import type { Payload } from 'payload'

import { imageType } from './media'

/**
 * Photos of the seeded people, countries and claims, from Wikimedia Commons
 * under free licences, listed in `seed/data/photos.csv` with the credit each
 * licence asks for. The files are in `seed/data/photos`.
 *
 * Like the rest of the seed it never overwrites: a record that has an image,
 * such as one an editor chose, keeps it.
 */

const DATA = path.resolve(import.meta.dirname, 'data')

/** Seeding writes as the system, so every read and write below overrides access. */
const SYSTEM = { overrideAccess: true } as const

const KINDS = ['actor', 'country', 'claim'] as const
type PhotoKind = (typeof KINDS)[number]
const isKind = (value: string): value is PhotoKind => (KINDS as readonly string[]).includes(value)

export type Photo = {
  code: string
  kind: PhotoKind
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
    const country = countries.find((doc) => doc.code.toLowerCase() === photo.code)
    if (!country) {
      counts.missing.push(`${photo.code}/${photo.name}`)
      continue
    }
    if (photo.kind === 'country') {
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
    // A person by name, a claim by its English title, both within the country.
    const collection = photo.kind === 'claim' ? 'claims' : 'actors'
    const named =
      photo.kind === 'claim' ? { title: { equals: photo.name } } : { name: { equals: photo.name } }
    const { docs } = await payload.find({
      collection,
      where: { and: [{ country: { equals: country.id } }, named] },
      locale: 'en',
      depth: 0,
      limit: 1,
      ...SYSTEM,
    })
    const [record] = docs
    if (!record) {
      counts.missing.push(`${photo.code}/${photo.name}`)
      continue
    }
    if (record.image) {
      counts.skip += 1
      continue
    }
    await payload.update({
      collection,
      id: record.id,
      data: { image: await upload(payload, photo), imageCredit: photo.credit },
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
