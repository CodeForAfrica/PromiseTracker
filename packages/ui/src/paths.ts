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

/** Paths that are not pages, so carry no language: files, the API and the admin. */
const NOT_A_PAGE = /^\/(api|admin)(\/|$)|\.[a-z0-9]{2,5}$/i

/**
 * Where an editor's link goes. A page on this site, such as `/methodology`,
 * opens in the reader's language. A full address, a file such as
 * `/feed.xml`, and the API and admin are left as they are.
 */
export function linkHref(
  site: { locale: string; languages: readonly { code: string }[] },
  url: string,
): string {
  if (!url.startsWith('/') || url.startsWith('//')) return url
  const path = url.split(/[?#]/)[0] ?? url
  if (NOT_A_PAGE.test(path)) return url
  return localePath(
    site.locale,
    withoutLocale(
      url,
      site.languages.map((l) => l.code),
    ),
  )
}
