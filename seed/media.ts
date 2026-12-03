import path from 'node:path'

const IMAGE_TYPES: Readonly<Record<string, string>> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

/**
 * The media type of a seeded image, from its extension. One lookup for logos
 * and photos, so a new kind of file is either named here or refused, never
 * uploaded under the wrong type.
 */
export function imageType(file: string): string {
  const type = IMAGE_TYPES[path.extname(file).toLowerCase()]
  if (!type) throw new Error(`${file} is not a JPEG, PNG or WebP image.`)
  return type
}
