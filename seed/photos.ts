import { readFileSync } from 'node:fs'
import path from 'node:path'

import { readCsv } from '@promisetracker/plugin-core'
import type { Payload } from 'payload'

/**
 * Photos of the seeded people, countries and their counties or regions, from
 * Wikimedia Commons under free licences, listed in `seed/data/photos.csv` with
 * the credit each licence asks for. The files are in `seed/data/photos`.
 *
 * Like the rest of the seed it never overwrites: a record that has an image,
 * such as one an editor chose, keeps it.
 */

const DATA = path.resolve(import.meta.dirname, 'data')

/** Seeding writes as the system, so every read and write below overrides access. */
const SYSTEM = { overrideAccess: true } as const

export type Photo = {
  code: string
  kind: 'actor' | 'area'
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
  return rows.map(({ values }) => ({
    code: cell(values, 'Country').toLowerCase(),
    kind: cell(values, 'Kind') === 'actor' ? 'actor' : 'area',
    name: cell(values, 'Name'),
    file: cell(values, 'File'),
    credit: cell(values, 'Credit'),
    source: cell(values, 'Source'),
  }))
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
    const collection = photo.kind === 'actor' ? 'actors' : 'areas'
    const { docs } = await payload.find({
      collection,
      where: { and: [{ country: { equals: country.id } }, { name: { equals: photo.name } }] },
      depth: 0,
      limit: 1,
      locale: 'en',
      ...SYSTEM,
    })
    const [record] = docs
    if (!record) {
      counts.missing.push(`${photo.code}/${photo.name}`)
      continue
    }
    // The country's own record carries the photo its page shows, as well as its area.
    const isCountry = photo.kind === 'area' && 'type' in record && record.type === 'country'
    const needsRecord = !record.image
    const needsCountry = isCountry && !country.image
    if (!needsRecord && !needsCountry) {
      counts.skip += 1
      continue
    }
    const image = await upload(payload, photo)
    if (needsRecord) {
      await payload.update({
        collection,
        id: record.id,
        data: { image, imageCredit: photo.credit },
        ...SYSTEM,
      })
    }
    if (needsCountry) {
      await payload.update({
        collection: 'countries',
        id: country.id,
        data: { image, imageCredit: photo.credit },
        ...SYSTEM,
      })
    }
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
      mimetype: photo.file.endsWith('.png') ? 'image/png' : 'image/jpeg',
      name: photo.file,
      size: data.length,
    },
    ...SYSTEM,
  })
  return media.id
}
