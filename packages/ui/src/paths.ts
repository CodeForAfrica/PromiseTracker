/** A site path in a language: `localePath('fr', '/ke')` is `/fr/ke`. */
export function localePath(locale: string, path = '/'): string {
  return path === '/' || path === '' ? `/${locale}` : `/${locale}${path}`
}

/** The path without its language: `/fr/ke` gives `/ke`. */
export function withoutLocale(pathname: string, locales: readonly string[]): string {
  const [, first, ...rest] = pathname.split('/')
  if (first && locales.includes(first)) return rest.length ? `/${rest.join('/')}` : '/'
  return pathname || '/'
}

/** A claim's page: `/{lang}/{cc}/p/{claim}` (section 11.1). */
export const claimPath = (locale: string, code: string, slug: string): string =>
  localePath(locale, `/${code}/p/${slug}`)

/** An area's page: `/{lang}/{cc}/{area}` (section 11.1). */
export const areaPath = (locale: string, code: string, slug: string): string =>
  localePath(locale, `/${code}/${slug}`)

/**
 * A link an editor typed in Settings: a site path such as `/methodology` gets
 * the page's language, since every public page sits under one. A full address
 * or a path that already names a language is left alone.
 */
export function settingsHref(
  locale: string,
  url: string,
  languages: readonly { code: string }[] = [],
): string {
  if (!url.startsWith('/') || url.startsWith('//')) return url
  const first = url.split('/')[1] ?? ''
  return first === locale || languages.some((l) => l.code === first) ? url : localePath(locale, url)
}
