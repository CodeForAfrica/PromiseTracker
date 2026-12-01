import type { NavLink, SiteInfo } from '@promisetracker/contract'
import Image from 'next/image'
import Link from 'next/link'

import { Container } from './Container'
import { cn } from './cn'
import { SubscribeForm } from './forms'
import { localePath, settingsHref } from './paths'
import { SocialIcons } from './SocialIcons'

/** The privacy notice (section 13.9), linked from the public forms and the footer. */
export const privacyPath = (locale: string) => localePath(locale, '/privacy')

/** A link that leaves the site opens as a plain anchor. */
function FooterLink({
  site,
  link,
  className,
}: {
  site: SiteInfo
  link: NavLink
  className: string
}) {
  return /^https?:\/\//.test(link.url) ? (
    <a href={link.url} rel="noopener" className={className}>
      {link.label}
    </a>
  ) : (
    <Link href={settingsHref(site.locale, link.url, site.languages)} className={className}>
      {link.label}
    </Link>
  )
}

/**
 * The footer (section 10.2): partners, the newsletter sign-up, what the site
 * is, the editor's links, social accounts and the legal line. On a country's
 * pages the partners are the ones working there, and those working everywhere.
 * On the homepage they are its Who we work with section, which an editor can
 * turn off (section 10.3).
 */
export function SiteFooter({
  site,
  logo,
  country,
  partners: showPartners = true,
}: {
  site: SiteInfo
  logo: string
  country?: string | undefined
  partners?: boolean
}) {
  const t = site.strings
  const partners = showPartners
    ? site.partners.filter(
        (p) => !country || p.countries.length === 0 || p.countries.includes(country),
      )
    : []
  const { footer } = site
  return (
    <footer className="mt-auto">
      {partners.length > 0 && (
        <Container className="pt-9 pb-5">
          <div className="mb-1 text-[12px] leading-[1.4] font-medium text-muted">
            {t.whoWeWorkWith}
          </div>
          {/* On a wide screen the logos shrink to stay on one line, however many partners there are. */}
          <ul className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 md:flex-nowrap">
            {partners.map((p) => {
              const logoImage = p.logo ? (
                <Image
                  src={p.logo.url}
                  alt={p.name}
                  width={412}
                  height={190}
                  className="block aspect-[412/190] h-auto w-full object-contain"
                />
              ) : (
                <span className="flex aspect-[412/190] items-center justify-center text-[14px] font-semibold text-ink-2">
                  {p.name}
                </span>
              )
              return (
                <li key={p.name} className="w-[150px] min-w-24 flex-[0_1_150px]">
                  {p.url ? (
                    <a href={p.url} rel="noopener" className="block hover:opacity-70">
                      {logoImage}
                    </a>
                  ) : (
                    logoImage
                  )}
                </li>
              )
            })}
          </ul>
        </Container>
      )}

      <div className="border-y border-line">
        <Container className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-10">
          <div>
            <h2 className="text-[32px] leading-[1.1] font-bold tracking-[-.025em] text-ink">
              {t.subscribe}
            </h2>
            <p className="mt-2 text-[15px] leading-normal text-ink-2">{t.subscribeLine}</p>
          </div>
          <SubscribeForm strings={t} locale={site.locale} />
        </Container>
      </div>

      <Container className="pt-8 pb-6">
        <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-6">
          <div className="max-w-[660px] flex-[1_1_460px]">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
              <Image
                src={logo}
                alt={site.name}
                width={570}
                height={75}
                style={{ height: 28, width: 'auto' }}
              />
              <span className="text-[12.5px] leading-none text-ink-2">{t.initiative}</span>
              <span className="text-[15px] leading-none font-bold tracking-[-.015em] text-ink">
                Code for <span className="text-link">Africa</span>
              </span>
            </div>
            {footer.about && (
              <p className="mt-4 text-[14px] leading-[1.7] whitespace-pre-line text-ink-2">
                {footer.about}
              </p>
            )}
          </div>
          {footer.badge && <Badge lines={footer.badge.lines} url={footer.badge.url} />}
        </div>

        {footer.links.length > 0 && (
          <nav
            aria-label={t.footerNav}
            className="mt-9 flex flex-wrap gap-x-[30px] gap-y-2.5 border-y border-line-soft py-[22px] text-[15px] leading-[1.3]"
          >
            {footer.links.map((link) => (
              <FooterLink
                key={link.url}
                site={site}
                link={link}
                className="text-ink-2 hover:text-ink"
              />
            ))}
          </nav>
        )}

        <div className="mt-[22px] flex flex-wrap items-center justify-between gap-x-7 gap-y-3.5 text-[13.5px] leading-[1.4] text-muted">
          {footer.social.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2.5">
              <span>{t.follow}</span>
              <SocialIcons links={footer.social} />
            </div>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap gap-x-7 gap-y-2">
            <span>{t.copyright}</span>
            {footer.legal.map((link) => (
              <FooterLink
                key={link.url}
                site={site}
                link={link}
                className="text-muted hover:text-ink"
              />
            ))}
          </div>
        </div>
      </Container>
    </footer>
  )
}

/** The round mark, such as "IFCN / SIGNATORY / PesaCheck ✓". */
function Badge({ lines, url }: { lines: readonly string[]; url: string | null }) {
  const className = cn(
    'flex size-[100px] flex-none items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#6E7278,#3A3D42)] text-center text-[9px] leading-[1.4] font-bold tracking-[.05em] text-white shadow-[inset_0_0_0_3px_rgba(255,255,255,.14)]',
    url && 'hover:text-white hover:opacity-85',
  )
  const text = lines.map((line, i) => (
    <span key={line}>
      {i > 0 && <br />}
      {line}
    </span>
  ))
  return url ? (
    <a href={url} rel="noopener" className={className}>
      <span>{text}</span>
    </a>
  ) : (
    <div className={className}>
      <span>{text}</span>
    </div>
  )
}
