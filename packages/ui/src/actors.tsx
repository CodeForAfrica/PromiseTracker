import type { SeatRef } from '@promisetracker/contract'

import { localePath } from './paths'

/** An actor's page: `/{lang}/{cc}/e/{actor}` (section 11.1). */
export const actorPath = (locale: string, code: string, slug: string): string =>
  localePath(locale, `/${code}/e/${slug}`)

/** "Governor, Nairobi County", or the office alone for a national seat. */
export const seatLabel = ({ office, area }: SeatRef): string =>
  area ? `${office.name}, ${area.name}` : office.name
