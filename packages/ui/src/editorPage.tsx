import type { Page, RatingScale, SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { Container } from './Container'
import { cn } from './cn'
import { pageHref, RichText } from './editorial'
import { counted, fill } from './fill'
import { HeroKicker, HeroLede, HeroTitle, PhotoHero } from './hero'
import { orderedRatings, RatingChip } from './ratings'
import { Kicker, SectionLabel } from './Text'

/**
 * An editor page in the redesign's layout (the methodology screen): a hero
 * with the page's photograph, title and summary, then its text. The text is
 * laid out from its own structure, so editors shape it in the rich-text
 * editor:
 *
 * - the paragraphs before the first heading are the opening, set large;
 * - the first section that is only a numbered list is the "in short" box
 *   beside it; a later one is an ordinary section;
 * - a section made only of short h3 sub-sections is a labelled group, its
 *   sub-sections side by side ("What we will and will not do");
 * - when every other section is short, they sit side by side; otherwise the
 *   text reads straight down.
 */

type Section = {
  /** The heading's text, for measuring and naming. */
  heading: string
  /** What is inside the heading, as written: entities and inline formatting kept. */
  head: string
  /** The heading tag as written, with its attributes, such as an anchor id. */
  tag: string
  html: string
}

/*
 * These read the API's HTML with plain string scanning rather than regular
 * expressions, so their time grows only with the length of the text, however
 * it is written (CodeQL js/polynomial-redos).
 */

/** Text of a fragment of HTML, for measuring and for headings: tags dropped, spaces collapsed. */
export function plain(html: string): string {
  let out = ''
  let inTag = false
  let space = false
  for (const ch of html) {
    if (ch === '<') inTag = true
    else if (ch === '>' && inTag) {
      inTag = false
      space = true
    } else if (!inTag) {
      if (ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r') space = true
      else {
        if (space && out) out += ' '
        space = false
        out += ch
      }
    }
  }
  return out
}

/** Whether a heading tag opens at this index: `<h2` then a space or `>`. */
const opensHeading = (html: string, i: number, tag: 'h2' | 'h3'): boolean =>
  html.startsWith(`<${tag}`, i) && (html[i + 3] === '>' || html[i + 3] === ' ')

/** HTML split at its headings of one level: what comes before them, and each section. */
function splitAt(body: string, tag: 'h2' | 'h3'): { opening: string; sections: Section[] } {
  const starts: number[] = []
  for (let i = body.indexOf(`<${tag}`); i !== -1; i = body.indexOf(`<${tag}`, i + 3)) {
    if (opensHeading(body, i, tag)) starts.push(i)
  }
  const opening = body.slice(0, starts[0] ?? body.length).trim()
  const sections = starts.map((start, n) => {
    const chunk = body.slice(start, starts[n + 1] ?? body.length)
    const open = chunk.indexOf('>')
    const close = chunk.indexOf(`</${tag}>`)
    return open !== -1 && close > open
      ? {
          heading: plain(chunk.slice(open + 1, close)),
          head: chunk.slice(open + 1, close),
          tag: chunk.slice(0, close + 5),
          html: chunk.slice(close + 5).trim(),
        }
      : { heading: '', head: '', tag: '', html: chunk }
  })
  return { opening, sections }
}

/** The body split at its h2 headings: what comes before them, and each section. */
export const sectionsOf = (body: string): { opening: string; sections: Section[] } =>
  splitAt(body, 'h2')

/** A fragment of the API's HTML, styled by the caller rather than as body text. */
function Html({ html, className }: { html: string; className: string }) {
  return (
    <div
      className={className}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the API makes it from structured content, and checks link addresses
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** Whether an ol tag opens at this index: `<ol` then a space or `>`. */
const opensOl = (html: string, i: number): boolean =>
  html.startsWith('<ol', i) && (html[i + 3] === '>' || html[i + 3] === ' ')

/**
 * A section that is one numbered list and nothing else: it opens with an ol
 * and that list closes only at the end, so lists inside it may nest.
 */
export function isList(section: Pick<Section, 'html'>): boolean {
  const { html } = section
  if (!opensOl(html, 0) || !html.endsWith('</ol>')) return false
  let depth = 0
  for (let i = html.indexOf('<'); i !== -1; i = html.indexOf('<', i + 1)) {
    if (opensOl(html, i)) depth += 1
    else if (html.startsWith('</ol>', i)) {
      depth -= 1
      if (depth === 0) return i === html.length - 5
    }
  }
  return false
}

/** Short enough to sit beside others: a few sentences. */
const SHORT = 600

/**
 * The rating scale, tier by tier: each rating with its definition and what it
 * requires, for the methodology page. It comes from the scale editors define,
 * so it is never out of step with the ratings on the site (D22).
 */
export function RatingsByTier({ site, scale }: { site: SiteInfo; scale: RatingScale }) {
  const t = site.strings
  const ratings = orderedRatings(scale).filter((r) => !r.retired)
  return (
    <section aria-labelledby="ratings-require">
      <Container className="pt-7 pb-8">
        <SectionLabel id="ratings-require" rule>
          {t.ratingsRequire}
        </SectionLabel>
        <div className="grid gap-[26px]">
          {scale.tiers.map((tier) => {
            const own = ratings.filter((r) => r.tier === tier.slug)
            if (own.length === 0) return null
            const deadlines = own.every((r) => r.needsDeadline)
            return (
              <div key={tier.slug}>
                <div className="mb-3 flex flex-wrap items-baseline gap-3">
                  <h3 className="text-[18px] leading-[1.25] font-semibold">{tier.label}</h3>
                  <span className="text-[11.5px] leading-normal text-muted">
                    {counted(own.length, t.tierRatingCountOne, t.tierRatingCount)}
                    {deadlines && `, ${t.eachNeedsDeadline}`}
                  </span>
                </div>
                <ul className="grid gap-px overflow-hidden rounded-lg bg-tile">
                  {own.map((r) => (
                    <li
                      key={r.slug}
                      className="grid items-baseline gap-x-[22px] gap-y-2 bg-white px-[18px] py-[15px] md:grid-cols-[170px_minmax(0,1fr)_190px]"
                    >
                      <RatingChip rating={r} className="justify-self-start" />
                      <span className="text-[13.5px] leading-[1.6] text-ink-2">{r.definition}</span>
                      <span
                        className={cn(
                          'text-[11px] leading-normal tracking-[.04em] uppercase',
                          r.needsDeadline ? 'text-ink' : 'text-muted',
                        )}
                      >
                        {r.needsDeadline
                          ? t.deadlineRequired
                          : r.isStarting
                            ? t.startingRating
                            : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

/** Short sections side by side, each with its own heading, as the redesign sets them. */
function SideBySide({ sections, as: Heading }: { sections: Section[]; as: 'h2' | 'h3' }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-8">
      {sections.map((section, i) => (
        // Headings can repeat, or be missing, so they cannot be the key.
        // biome-ignore lint/suspicious/noArrayIndexKey: the sections are fixed for the page
        <section key={i}>
          <Heading
            className="mb-2 text-[15.5px] leading-[1.35] font-medium"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: the API makes it from structured content
            dangerouslySetInnerHTML={{ __html: section.head }}
          />
          <Html
            html={section.html}
            className="text-[13px] leading-[1.6] text-ink-2 [&_a]:underline [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:ps-5"
          />
        </section>
      ))}
    </div>
  )
}

/**
 * A section that is only short sub-sections under h3 headings, such as
 * "What we will and will not do": its heading becomes the label over them,
 * side by side. Null for any other section.
 */
export function groupOf(section: Pick<Section, 'html'>): Section[] | null {
  const { opening, sections } = splitAt(section.html, 'h3')
  if (opening || sections.length < 2) return null
  return sections.every((s) => s.heading && plain(s.html).length <= SHORT) ? sections : null
}

/** The navigation's name for this page, such as "Methodology", for the line over its title. */
const navLabel = (site: SiteInfo, page: Page): string | undefined =>
  site.navigation.find((link) => link.url === `/${page.path}` || link.url === page.path)?.label

/** An editor page: its hero, its text laid out by its structure, and the pages under it. */
export function EditorPageView({
  site,
  page,
  scale = null,
}: {
  site: SiteInfo
  page: Page
  /** The rating scale to explain, on the methodology page. */
  scale?: RatingScale | null
}) {
  const t = site.strings
  const { opening, sections } = sectionsOf(page.body ?? '')
  const listIndex = sections.findIndex(isList)
  const list = listIndex >= 0 ? sections[listIndex] : undefined
  const rest = sections.filter((_, i) => i !== listIndex)
  const grouped = rest.length > 0 && rest.every((s) => groupOf(s) !== null)
  const sideBySide =
    !grouped && rest.length >= 2 && rest.every((s) => plain(s.html).length <= SHORT)
  const [parent] = page.parents.slice(-1)
  const kicker = page.parents.length === 0 ? navLabel(site, page) : undefined
  const breadcrumb = page.parents.length > 0 && (
    <nav aria-label={t.breadcrumb} className="mb-3">
      <ol
        className={cn(
          'flex flex-wrap gap-2 text-[11px] leading-[1.6] font-medium tracking-[.12em] uppercase',
          page.image ? 'text-white' : 'text-muted',
        )}
      >
        {page.parents.map((p) => (
          <li key={p.path} className="after:ms-2 after:content-['›'] last:after:content-['']">
            <Link
              href={pageHref(site.locale, p)}
              className={page.image ? 'text-white hover:text-white' : 'text-muted hover:text-ink'}
            >
              {p.title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
  return (
    <article>
      {page.image ? (
        <PhotoHero image={page.image.url} className="min-h-[480px]">
          {breadcrumb}
          {kicker && <HeroKicker>{kicker}</HeroKicker>}
          <HeroTitle>{page.title}</HeroTitle>
          {page.summary && <HeroLede>{page.summary}</HeroLede>}
          {page.image.credit && (
            <p className="mt-3 text-[11px] text-line-2/80">
              {fill(t.photoCredit, { credit: page.image.credit })}
            </p>
          )}
        </PhotoHero>
      ) : (
        <section className="border-b border-line-soft">
          <Container className="pt-12 pb-10">
            {breadcrumb}
            {kicker && (
              <p className="mb-3 text-[11px] leading-[1.6] font-medium tracking-[.12em] text-muted uppercase">
                {kicker}
              </p>
            )}
            <h1 className="max-w-[24ch] text-[36px] leading-[1.02] font-semibold tracking-[-.028em] text-balance sm:text-[48px]">
              {page.title}
            </h1>
            {page.summary && (
              <p className="mt-3.5 max-w-[54ch] text-[16px] leading-[1.6] text-ink-2 sm:text-[18px]">
                {page.summary}
              </p>
            )}
          </Container>
        </section>
      )}

      {(opening || list) && (
        <Container className="pt-9 pb-8">
          <div
            className={cn(
              'grid items-start gap-[52px]',
              opening && list && 'md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]',
            )}
          >
            {opening && (
              <Html
                html={opening}
                className="max-w-[28ch] text-[28px] leading-[1.18] font-semibold tracking-[-.022em] text-balance text-ink sm:text-[34px] [&_a]:underline [&_p]:mb-4 [&_p:last-child]:mb-0"
              />
            )}
            {list && (
              <div className="rounded-lg bg-surface px-6 py-[22px]">
                <Kicker>
                  {/* biome-ignore lint/security/noDangerouslySetInnerHtml: the API makes it from structured content */}
                  <span dangerouslySetInnerHTML={{ __html: list.head }} />
                </Kicker>
                <Html
                  html={list.html}
                  className="grid gap-3.5 [counter-reset:step] [&_li]:flex [&_li]:gap-3 [&_li]:text-[13.5px] [&_li]:leading-[1.6] [&_li]:text-ink-2 [&_li]:[counter-increment:step] [&_li]:before:flex-none [&_li]:before:text-[12px] [&_li]:before:leading-normal [&_li]:before:font-medium [&_li]:before:text-faint [&_li]:before:content-[counter(step,decimal-leading-zero)] [&_ol]:grid [&_ol]:gap-3.5"
                />
              </div>
            )}
          </div>
        </Container>
      )}

      {scale && <RatingsByTier site={site} scale={scale} />}

      {grouped &&
        rest.map((section, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the sections are fixed for the page
          <Container key={i} className="pt-7 pb-8">
            <section>
              <h2
                className="mb-6 border-t border-line pt-4 text-[12px] leading-none font-semibold tracking-[.18em] text-ink uppercase"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: the API makes it from structured content
                dangerouslySetInnerHTML={{ __html: section.head }}
              />
              <SideBySide sections={groupOf(section) ?? []} as="h3" />
            </section>
          </Container>
        ))}

      {rest.length > 0 &&
        !grouped &&
        (sideBySide ? (
          <Container className="pt-7 pb-8">
            <div className="border-t border-line pt-6">
              <SideBySide sections={rest} as="h2" />
            </div>
          </Container>
        ) : (
          <Container className="pt-7 pb-8">
            <RichText html={rest.map((s) => s.tag + s.html).join('')} />
          </Container>
        ))}

      {page.children.length > 0 && (
        <Container className="pt-7 pb-8">
          <section aria-labelledby="pages-below" className="max-w-[440px]">
            <SectionLabel id="pages-below" rule as="h2">
              {parent ? `${parent.title} · ${t.pagesBelow}` : t.pagesBelow}
            </SectionLabel>
            <ul className="grid gap-2.5">
              {page.children.map((child) => (
                <li key={child.path}>
                  <Link
                    href={pageHref(site.locale, child)}
                    className="inline-flex items-center gap-[9px] text-[12.5px] leading-normal font-medium tracking-[.03em] text-link hover:text-link-hover"
                  >
                    <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
                      →
                    </span>
                    {child.title}
                    {child.link && <span className="sr-only"> ({t.leavesSite})</span>}
                  </Link>
                  {child.summary && (
                    <p className="ms-[21px] mt-0.5 text-[13px] text-ink-2">{child.summary}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </Container>
      )}
    </article>
  )
}
