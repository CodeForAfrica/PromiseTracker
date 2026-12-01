import type { PartialDate } from '@promisetracker/contract'

/**
 * Dates and numbers as the redesign writes them: "4 Sep 2026", "Aug 2022",
 * "4 September 2026", "1,204". English and French follow the redesign's own
 * tables, since Intl writes "Sept" and puts the month first in English. Other
 * languages use Intl.
 */

const MONTHS_SHORT: Readonly<Record<string, readonly string[]>> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  fr: ['jan', 'fév', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'],
}
const MONTHS_LONG: Readonly<Record<string, readonly string[]>> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  fr: [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ],
}

/** Year, month (0–11) and day of an ISO date or date-time, or a partial date's value. */
function parts(iso: string): { y: number; m: number; d: number } {
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return { y, m: m - 1, d }
}

const intl = (locale: string, iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
    new Date(`${iso.slice(0, 10).padEnd(10, '-01').slice(0, 10)}T00:00:00Z`),
  )

/** "Aug 2022" */
export function monthYear(iso: string, locale: string): string {
  const { y, m } = parts(iso)
  const months = MONTHS_SHORT[locale]
  return months ? `${months[m]} ${y}` : intl(locale, iso, { year: 'numeric', month: 'short' })
}

/** "4 Sep 2026" */
export function shortDate(iso: string, locale: string): string {
  const { y, m, d } = parts(iso)
  const months = MONTHS_SHORT[locale]
  return months
    ? `${d} ${months[m]} ${y}`
    : intl(locale, iso, { year: 'numeric', month: 'short', day: 'numeric' })
}

/** "August 2027" */
export function longMonthYear(iso: string, locale: string): string {
  const { y, m } = parts(iso)
  const months = MONTHS_LONG[locale]
  return months ? `${months[m]} ${y}` : intl(locale, iso, { year: 'numeric', month: 'long' })
}

/** "4 September 2026" */
export function longDate(iso: string, locale: string): string {
  const { y, m, d } = parts(iso)
  const months = MONTHS_LONG[locale]
  return months
    ? `${d} ${months[m]} ${y}`
    : intl(locale, iso, { year: 'numeric', month: 'long', day: 'numeric' })
}

/** "2027", "August 2027" or "9 August 2027", as precise as the date is. */
export function formatPartialDate(locale: string, date: PartialDate): string {
  if (date.precision === 'year') return date.value.slice(0, 4)
  return date.precision === 'month'
    ? longMonthYear(date.value, locale)
    : longDate(date.value, locale)
}

/** "2027", "Aug 2027" or "9 Aug 2027": the short form for cards. */
export function shortPartialDate(locale: string, date: PartialDate): string {
  if (date.precision === 'year') return date.value.slice(0, 4)
  return date.precision === 'month' ? monthYear(date.value, locale) : shortDate(date.value, locale)
}

/** 1,204 in English, 1 204 (with a narrow no-break space) in French. */
export function num(value: number, locale: string): string {
  if (locale === 'en' || locale === 'fr') {
    return Math.round(value)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, locale === 'fr' ? ' ' : ',')
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)
}

/** A whole percentage, 0 when there is nothing to divide. */
export function pct(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100)
}
