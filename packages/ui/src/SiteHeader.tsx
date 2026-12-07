import type { CountryListItem, CountrySummary, SiteInfo } from '@promisetracker/contract'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { Container } from './Container'
import { cn } from './cn'
import { Flag } from './Flag'
import { LangToggle } from './LangToggle'
import { MobileMenu } from './MobileMenu'
import { linkHref, localePath } from './paths'
import { SearchIcon, searchPath } from './search'

export type ShellData = {
  site: SiteInfo
  /** Countries published in this language, with how many claims each has. */
  countries: readonly CountryListItem[]
  /** The logo image's address. */
  logo: string
  /** The country this page belongs to, if any. */
  active?: string | undefined
}

export function Logo({
  site,
  logo,
  height = 22,
}: Pick<ShellData, 'site' | 'logo'> & { height?: number }) {
  return (
    <Link
      href={localePath(site.locale)}
      className="block hover:opacity-70"
      aria-label={site.strings.home}
    >
      <Image
        src={logo}
        alt={site.name}
        width={570}
        height={75}
        priority
        style={{ height, width: 'auto' }}
      />
    </Link>
  )
}

const navItem = (on: boolean, compact = false) =>
  cn(
    'flex items-center gap-2 whitespace-nowrap hover:opacity-70',
    compact ? 'py-0' : '-mb-px border-b-2 pt-[30px] pb-[28px]',
    on
      ? 'border-ink font-semibold text-ink hover:text-ink'
      : 'border-transparent font-medium text-ink-2 hover:text-ink-2',
  )

function Divider() {
  return <span aria-hidden="true" className="h-3.5 w-px flex-none self-center bg-line" />
}

/** How many countries the top bar names before the rest go into a dropdown, so it stays one line. */
export const NAV_COUNTRIES = 3

/**
 * The countries the top bar offers: those with published claims, the most
 * first, so a country with nothing to show yet does not take a place.
 */
export function navCountries(countries: readonly CountryListItem[]): CountryListItem[] {
  return countries
    .filter((c) => c.claims > 0)
    .sort((a, b) => b.claims - a.claims || a.name.localeCompare(b.name))
}

const chevron = (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="transition-transform duration-200 group-focus-within:rotate-180 group-hover:rotate-180"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
)

/** A nav item that opens a list of countries on hover or focus. */
function CountryDropdown({
  site,
  trigger,
  heading,
  countries,
}: {
  site: ShellData['site']
  trigger: ReactNode
  heading: string
  countries: readonly CountrySummary[]
}) {
  return (
    <div className="group relative flex items-stretch">
      {trigger}
      <div className="invisible absolute start-0 top-full z-30 min-w-[230px] -translate-y-1 opacity-0 transition-[opacity,transform,visibility] duration-200 ease-out-soft group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <div className="grid rounded-b-[8px] border border-t-0 border-line bg-white py-2 shadow-[0_12px_24px_-12px_rgba(0,0,0,.2)]">
          <span className="px-4 pt-1 pb-2 text-[10px] leading-none font-medium tracking-[.1em] text-muted uppercase">
            {heading}
          </span>
          {countries.map((c) => (
            <Link
              key={c.code}
              href={localePath(site.locale, `/${c.code}`)}
              className="flex min-h-10 items-center gap-2.5 px-4 text-[13px] leading-none font-medium tracking-normal text-ink normal-case hover:bg-surface hover:text-ink"
            >
              <Flag code={c.code} size={16} />
              {c.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Countries, then the editor's navigation links. `compact` is the sticky bar's single line. */
export function NavLinks({
  site,
  countries,
  active,
  compact = false,
}: Omit<ShellData, 'logo'> & { compact?: boolean }) {
  const offered = navCountries(countries)
  const current = compact ? undefined : countries.find((c) => c.code === active)
  const extra = site.navigation.map((link) => (
    <Link key={link.url} href={linkHref(site, link.url)} className={navItem(false, compact)}>
      {link.label}
    </Link>
  ))

  // On a country's pages: that country, with the others on hover or focus.
  if (current) {
    const others = offered.filter((c) => c.code !== current.code)
    const here = (
      <Link
        href={localePath(site.locale, `/${current.code}`)}
        className={navItem(true)}
        aria-current="page"
      >
        <Flag code={current.code} size={14} />
        {current.name}
        {others.length > 0 && chevron}
      </Link>
    )
    return (
      <>
        {others.length > 0 ? (
          <CountryDropdown
            site={site}
            heading={site.strings.otherCountries}
            countries={others}
            trigger={here}
          />
        ) : (
          here
        )}
        {extra.length > 0 && <Divider />}
        {extra}
      </>
    )
  }

  // Elsewhere: the first few, and the rest under More. The menu and the home
  // page's country list still show every country.
  const shown = offered.slice(0, NAV_COUNTRIES)
  const rest = offered.slice(NAV_COUNTRIES)
  return (
    <>
      {shown.map((c) => (
        <Link
          key={c.code}
          href={localePath(site.locale, `/${c.code}`)}
          className={navItem(false, compact)}
        >
          {c.name}
        </Link>
      ))}
      {rest.length > 0 && (
        <CountryDropdown
          site={site}
          heading={site.strings.otherCountries}
          countries={rest}
          trigger={
            <button
              type="button"
              // Buttons do not inherit the nav's capitals.
              className={cn(navItem(false, compact), 'cursor-pointer uppercase')}
            >
              {site.strings.moreCountries}
              {chevron}
            </button>
          }
        />
      )}
      {shown.length > 0 && extra.length > 0 && <Divider />}
      {extra}
    </>
  )
}

/** Full-size rows for the mobile menu. */
function MenuLinks({ site, countries, active }: Omit<ShellData, 'logo'>) {
  const row = (on: boolean) =>
    cn(
      'flex min-h-14 items-center gap-3 border-b border-line-soft py-3 text-[20px] leading-[1.2] text-ink hover:text-ink hover:opacity-70',
      on ? 'font-semibold' : 'font-medium',
    )
  return (
    <>
      <Link href={searchPath(site.locale)} className={row(false)}>
        <SearchIcon size={20} />
        {site.strings.search}
      </Link>
      {countries.map((c) => (
        <Link
          key={c.code}
          href={localePath(site.locale, `/${c.code}`)}
          className={row(active === c.code)}
          aria-current={active === c.code ? 'page' : undefined}
        >
          <Flag code={c.code} size={20} />
          {c.name}
        </Link>
      ))}
      {site.navigation.map((link) => (
        <Link key={link.url} href={linkHref(site, link.url)} className={row(false)}>
          {link.label}
        </Link>
      ))}
    </>
  )
}

/** A link to the search page that looks like a search box, for the sticky bar. */
export function SearchPill({ site, className }: { site: SiteInfo; className?: string }) {
  return (
    <Link
      href={searchPath(site.locale)}
      className={cn(
        'inline-flex min-h-11 max-w-[270px] min-w-11 flex-[0_1_270px] items-center gap-[9px] overflow-hidden rounded-full border border-ink px-4 py-2.5 text-[12px] leading-none whitespace-nowrap text-muted hover:text-muted hover:opacity-70 max-sm:flex-none max-sm:justify-center max-sm:px-0 nav:min-h-0',
        className,
      )}
    >
      <SearchIcon size={14} className="flex-none text-ink" />
      <span className="sr-only">{site.strings.search}: </span>
      <span className="truncate max-sm:sr-only">{site.strings.searchPlaceholder}</span>
    </Link>
  )
}

/** The mobile menu, with the language switch at its foot. */
export function SiteMenu(data: ShellData) {
  const { site } = data
  const t = site.strings
  return (
    <MobileMenu
      labels={{ open: t.menu, close: t.closeMenu, nav: t.countriesNav }}
      logo={<Logo site={site} logo={data.logo} />}
      footer={<LangToggle locale={site.locale} languages={site.languages} label={t.language} />}
    >
      <MenuLinks site={site} countries={data.countries} active={data.active} />
    </MobileMenu>
  )
}

/**
 * The masthead: logo and verification line, country nav, search and language.
 * The homepage leaves search out, since its hero has the search box.
 */
export function SiteHeader({
  overlay = false,
  search = true,
  ...data
}: ShellData & { overlay?: boolean; search?: boolean }) {
  const { site } = data
  const t = site.strings
  const hasNav = data.countries.length > 0 || site.navigation.length > 0
  return (
    <header
      className={cn(
        'border-b',
        // Over the homepage hero, which leaves MASTHEAD_HEIGHT free for it. The homepage has its
        // own bar that slides in once the hero's search scrolls away; every other page keeps
        // this one at the top as it scrolls.
        overlay
          ? 'absolute inset-x-0 top-0 z-10 h-[74px] border-ink/10'
          : 'sticky top-0 z-40 border-line bg-white/95 backdrop-blur-md backdrop-saturate-[1.3]',
      )}
    >
      {/* The gap is a minimum, so a narrower one on phones changes nothing until space runs
          short, and lets three languages fit beside the logo from 390px. */}
      <Container className={cn('flex items-center gap-x-4 sm:gap-x-7', overlay && 'h-full')}>
        <div className="grid flex-none gap-[7px] py-4">
          <Logo site={site} logo={data.logo} />
          <span className="inline-flex items-center gap-1.5 text-[9.5px] leading-none font-medium tracking-[.1em] text-muted uppercase">
            <i aria-hidden="true" className="block size-[5px] rounded-full bg-verified" />
            {t.verified}
          </span>
        </div>
        {hasNav && (
          <nav
            aria-label={t.countriesNav}
            // Never narrower than its links, so the search box shrinks instead of
            // sliding under them.
            className="hidden flex-1 items-stretch gap-x-[26px] text-[11.5px] leading-none tracking-[.13em] uppercase nav:flex"
          >
            <NavLinks site={site} countries={data.countries} active={data.active} />
          </nav>
        )}
        <div className="ms-auto flex min-w-0 items-center gap-2 sm:gap-3 nav:ms-0">
          {search && (
            // On a phone there is no room beside the language switch, so
            // search is the menu's first link.
            <SearchPill site={site} className={hasNav ? 'max-sm:hidden' : ''} />
          )}
          {/* Below 390px a third language no longer fits beside the logo, and the menu
              repeats the switch at its foot. */}
          <span
            className={cn('contents', hasNav && site.languages.length > 2 && 'max-[389px]:hidden')}
          >
            <LangToggle locale={site.locale} languages={site.languages} label={t.language} />
          </span>
          {hasNav && <SiteMenu {...data} />}
        </div>
      </Container>
    </header>
  )
}
