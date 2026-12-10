import type { Where, WidgetServerProps } from 'payload'
import type { ReactNode } from 'react'

import { userCan } from './access'
import { EMPTY_SEARCH_DAYS, emptySearches } from './search'
import { SUBMISSIONS, WAITING_SUBMISSIONS } from './submissions'
import { AWAITING_VERIFICATION, whereToQuery } from './verificationQueue'

/**
 * Admin dashboard widgets. They run on the server, as signed-in users, and
 * Payload loads them by path, such as
 * `@promisetracker/plugin-core/widgets#AwaitingVerification`.
 */

/**
 * Payload's own widget card, as its collection-query widget draws it. Payload
 * does not export the component, but its styles ship with the admin, so the
 * same markup looks the same. `pt-widget` classes in custom.css add the rest.
 */
function WidgetCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card widget-card pt-widget">
      <div className="widget-card__header">
        <h3 className="widget-card__title">{title}</h3>
      </div>
      {children}
    </section>
  )
}

/** A count with what it counts, linking to the list behind it when there is one. */
function Figure({
  value,
  label,
  link,
  attention = false,
}: {
  value: number
  label: string
  link?: { href: string; text: string }
  attention?: boolean
}) {
  const className = `pt-widget__figure${attention ? ' pt-widget__figure--attention' : ''}`
  const content = (
    <>
      <span className="pt-widget__value">{value}</span>
      <span className="pt-widget__label">{label}</span>
      {link ? <span className="pt-widget__action">{link.text}</span> : null}
    </>
  )
  return link ? (
    <a className={className} href={link.href}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  )
}

const shortDate = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * How many claims wait for verification, linking to the queue (section 5.1).
 * Shows nothing when no claim waits, so the dashboard holds only work to do.
 */
export async function AwaitingVerification({ req }: WidgetServerProps) {
  const { totalDocs } = await req.payload.count({
    collection: 'claims' as never,
    where: AWAITING_VERIFICATION,
    overrideAccess: false,
    req,
  })
  if (totalDocs === 0) return null
  // The same filter as the saved view, under the admin's configured route.
  const queue = `${req.payload.config.routes.admin}/collections/claims?${whereToQuery(AWAITING_VERIFICATION)}`
  return (
    <WidgetCard title="Awaiting verification">
      <Figure
        value={totalDocs}
        label={`${totalDocs === 1 ? 'claim waits' : 'claims wait'} for a reviewer`}
        link={{ href: queue, text: 'Open the queue' }}
        attention
      />
    </WidgetCard>
  )
}

/**
 * Submissions waiting for a moderator, linking to the queue, and how many
 * changed the record: those accepted, each of which became a claim update.
 */
export async function WaitingSubmissions({ req }: WidgetServerProps) {
  // Only those who moderate may read submissions.
  if (!userCan(req.user, 'moderateSubmissions')) return null
  const count = (where: Where) =>
    req.payload.count({ collection: SUBMISSIONS, where, overrideAccess: false, req })
  const [waiting, accepted] = await Promise.all([
    count(WAITING_SUBMISSIONS),
    count({ status: { equals: 'accepted' } }),
  ])
  const queue = `${req.payload.config.routes.admin}/collections/${SUBMISSIONS}?${whereToQuery(WAITING_SUBMISSIONS)}`
  const n = waiting.totalDocs
  const changed = accepted.totalDocs
  return (
    <WidgetCard title="Submissions">
      <div className="pt-widget__figures">
        <Figure
          value={n}
          label={`${n === 1 ? 'submission waits' : 'submissions wait'} for a moderator`}
          link={{ href: queue, text: 'Open the queue' }}
          attention={n > 0}
        />
        <Figure
          value={changed}
          label={`${changed === 1 ? 'submission has' : 'submissions have'} changed the record`}
        />
      </div>
    </WidgetCard>
  )
}

/** How many claims the review widget lists. */
const REVIEW_LIST = 5

/**
 * The claims not reviewed for the longest time (section 8.4): never reviewed
 * first, then the oldest last-reviewed date. Shows nothing when there are no
 * claims to list.
 */
export async function LeastRecentlyReviewed({ req }: WidgetServerProps) {
  const find = (where: Where, sort: string, limit: number) =>
    req.payload.find({
      collection: 'claims' as never,
      where: { and: [{ recordStatus: { not_equals: 'archived' } }, where] },
      sort,
      limit,
      depth: 0,
      select: { title: true, lastReviewedAt: true } as never,
      overrideAccess: false,
      req,
    })
  const never = await find({ lastReviewedAt: { exists: false } }, 'createdAt', REVIEW_LIST)
  const reviewed =
    never.docs.length < REVIEW_LIST
      ? await find(
          { lastReviewedAt: { exists: true } },
          'lastReviewedAt',
          REVIEW_LIST - never.docs.length,
        )
      : { docs: [] }
  const claims = [...never.docs, ...reviewed.docs] as {
    id: string
    title?: string | null
    lastReviewedAt?: string | null
  }[]
  if (claims.length === 0) return null
  const admin = req.payload.config.routes.admin
  return (
    <WidgetCard title="Longest since review">
      <ul className="widget-card__rows">
        {claims.map((claim) => (
          <li className="widget-card__row" key={claim.id}>
            <a className="widget-card__row-link" href={`${admin}/collections/claims/${claim.id}`}>
              <span className="widget-card__row-main">
                <span className="widget-card__row-title">{claim.title ?? 'Untitled'}</span>
              </span>
              <span className="widget-card__row-meta">
                {claim.lastReviewedAt
                  ? `Reviewed ${shortDate.format(new Date(claim.lastReviewedAt))}`
                  : 'Never reviewed'}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </WidgetCard>
  )
}

/**
 * Searches that found nothing in the last 30 days (sections 16.4 and 18). Only
 * editors and super-admins see any: the log holds what people typed.
 */
export async function EmptySearches({ req, user }: WidgetServerProps) {
  const rows = await emptySearches(req.payload, user ?? null)
  return (
    <WidgetCard title="Searches that found nothing">
      <p className="pt-widget__intro">
        The last {EMPTY_SEARCH_DAYS} days, most often first. A place here may be missing from the
        record, or spelt another way.
      </p>
      {rows.length === 0 ? (
        <p className="widget-card__empty">Every search found something.</p>
      ) : (
        <ul className="widget-card__rows">
          {rows.map((row) => (
            <li className="widget-card__row pt-widget__row" key={row.query}>
              <span className="widget-card__row-main">
                <span className="widget-card__row-title">{row.query}</span>
              </span>
              <span className="widget-card__row-meta">
                {row.times} {row.times === 1 ? 'time' : 'times'}, last{' '}
                {shortDate.format(new Date(row.last))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}
