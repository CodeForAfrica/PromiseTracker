'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import { cn } from './cn'
import type { OfficialRowData, OfficialsLabels } from './officials'
import { initials, Photo } from './Photo'
import { TierBar } from './ratings'

export type OfficialsSort = 'kept' | 'claims' | 'name'
type Key = 'office' | 'area' | 'party'
export type OfficialsQuery = Partial<Record<Key, string>>

/** Which row field each filter matches, and which one names it. */
const FIELD = {
  office: ['officeSlug', 'office'],
  area: ['placeSlug', 'place'],
  party: ['partySlug', 'party'],
} as const

const KEYS: readonly Key[] = ['office', 'area', 'party']

/** How many rows show before "Show the remaining". */
const SHOW = 4

const selectClass =
  'max-w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent py-3 ps-[13px] pe-8 text-[16px] text-ink outline-none sm:py-2.5 sm:text-[12px]'

/** A filter. Capped in width, since a party's full name would stretch it across the row. */
function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: ReadonlyArray<{ value: string; label: string }>
  onChange: (v: string) => void
}) {
  return (
    <label
      className={cn(
        'relative inline-flex max-w-full min-w-0 items-center rounded-lg border text-[12px] leading-none sm:max-w-[240px]',
        value ? 'border-ink font-medium' : 'border-line',
      )}
    >
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {label}: {o.label}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute end-[13px] text-[10px]">
        ▾
      </span>
    </label>
  )
}

const share = (r: OfficialRowData) => (r.total === 0 ? -1 : r.kept / r.total)

/**
 * The officials index: filters, sort and filter chips, as the redesign's
 * client table. The filters start from the address (section 11.1), so a
 * shared link opens filtered, and changing them rewrites it.
 */
export function OfficialsIndex({
  rows,
  labels: t,
  initial,
  initialSort,
}: {
  rows: readonly OfficialRowData[]
  labels: OfficialsLabels
  initial: OfficialsQuery
  initialSort: OfficialsSort | ''
}) {
  const [filters, setFilters] = useState<OfficialsQuery>(initial)
  const [sort, setSort] = useState<OfficialsSort | ''>(initialSort)
  const [all, setAll] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    for (const k of KEYS) {
      const value = filters[k]
      if (value) params.set(k, value)
      else params.delete(k)
    }
    if (sort) params.set('sort', sort)
    else params.delete('sort')
    const query = params.toString()
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}`,
    )
  }, [filters, sort])

  const options = (k: Key) => {
    const [value, label] = FIELD[k]
    const seen = new Map<string, string>()
    for (const r of rows) if (r[value]) seen.set(r[value], r[label])
    return [...seen]
      .map(([v, l]) => ({ value: v, label: l }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }

  const shown = useMemo(() => {
    const list = rows.filter((r) => KEYS.every((k) => !filters[k] || r[FIELD[k][0]] === filters[k]))
    const s = sort || 'kept'
    return [...list].sort((a, b) =>
      s === 'name'
        ? a.name.localeCompare(b.name)
        : s === 'claims'
          ? b.total - a.total || a.name.localeCompare(b.name)
          : share(b) - share(a) || b.total - a.total || a.name.localeCompare(b.name),
    )
  }, [rows, filters, sort])

  const labelOf = (k: Key, value: string) =>
    rows.find((r) => r[FIELD[k][0]] === value)?.[FIELD[k][1]] ?? value
  const sortLabel: Record<OfficialsSort, string> = {
    kept: t.mostKeptFirst,
    claims: t.mostPromises,
    name: t.name,
  }
  const chips: Array<{ key: string; label: string; clear: () => void }> = [
    ...KEYS.flatMap((k) => {
      const value = filters[k]
      return value
        ? [
            {
              key: k,
              label: labelOf(k, value),
              clear: () => setFilters((f) => ({ ...f, [k]: '' })),
            },
          ]
        : []
    }),
    ...(sort ? [{ key: 'sort', label: sortLabel[sort], clear: () => setSort('') }] : []),
  ]
  const office = filters.office ? labelOf('office', filters.office) : null
  const visible = all ? shown : shown.slice(0, SHOW)
  const cols = 'md:grid-cols-[minmax(0,2fr)_160px_minmax(0,2.2fr)_90px]'

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <span className="me-1 text-[9.5px] leading-none font-semibold tracking-[.14em] text-muted uppercase">
          {t.filter}
        </span>
        <Select
          label={t.title}
          value={filters.office ?? ''}
          options={options('office')}
          onChange={(v) => setFilters((f) => ({ ...f, office: v }))}
        />
        <Select
          label={t.where}
          value={filters.area ?? ''}
          options={options('area')}
          onChange={(v) => setFilters((f) => ({ ...f, area: v }))}
        />
        {options('party').length > 0 && (
          <Select
            label={t.party}
            value={filters.party ?? ''}
            options={options('party')}
            onChange={(v) => setFilters((f) => ({ ...f, party: v }))}
          />
        )}
        <span className="flex-1" />
        <label
          className={cn(
            'relative inline-flex max-w-full min-w-0 items-center rounded-lg border text-[12px] leading-none',
            sort ? 'border-ink font-medium' : 'border-line',
          )}
        >
          <span className="sr-only">{t.sort}</span>
          <select
            value={sort}
            onChange={(e) => {
              const v = e.target.value
              setSort(v === 'kept' || v === 'claims' || v === 'name' ? v : '')
            }}
            className={selectClass}
          >
            <option value="">{t.sort}</option>
            <option value="kept">
              {t.sort}: {t.mostKept.toLowerCase()}
            </option>
            <option value="claims">
              {t.sort}: {t.mostPromises.toLowerCase()}
            </option>
            <option value="name">
              {t.sort}: {t.name.toLowerCase()}
            </option>
          </select>
          <span aria-hidden="true" className="pointer-events-none absolute end-[13px] text-[10px]">
            ▾
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-5 border-b border-line-soft pb-5">
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.clear}
              aria-label={t.remove.replace('{name}', c.label)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-surface px-[11px] py-[9px] text-[11.5px] leading-none hover:bg-line-2"
            >
              {c.label}
              <span aria-hidden="true" className="text-muted">
                ✕
              </span>
            </button>
          ))}
          {chips.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFilters({})
                setSort('')
              }}
              className="cursor-pointer text-[11.5px] leading-none text-link hover:text-link-hover"
            >
              {t.clearAll}
            </button>
          )}
        </div>
        <div className="text-end">
          <div className="text-[40px] leading-none font-semibold tracking-[-.02em]">
            {shown.length}
          </div>
          <div className="mt-[3px] text-[10.5px] leading-normal tracking-[.05em] text-muted uppercase">
            {office ? t.trackedAs.replace('{title}', office) : t.trackedAll}
          </div>
        </div>
      </div>

      {/* A real table, laid out as the redesign's grid of rows. */}
      <table className="mt-1 grid gap-px overflow-hidden rounded-lg bg-tile">
        <thead className="contents">
          <tr
            className={cn(
              'hidden gap-5 bg-surface px-[18px] py-[11px] text-[9.5px] leading-none font-semibold tracking-[.14em] text-muted uppercase md:grid',
              cols,
            )}
          >
            <th scope="col" className="text-start font-semibold">
              {t.official}
            </th>
            <th scope="col" className="text-start font-semibold">
              {t.answersFor}
            </th>
            <th scope="col" className="text-start font-semibold">
              {t.record}
            </th>
            <th scope="col" className="text-end font-semibold">
              {t.kept}
            </th>
          </tr>
        </thead>
        <tbody className="contents">
          {visible.length === 0 && (
            <tr className="block bg-white p-6 text-[14px] text-ink-2">
              <td>{t.noneMatch}</td>
            </tr>
          )}
          {visible.map((r) => (
            <tr
              key={r.slug}
              className={cn(
                'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2.5 bg-white px-[18px] py-[15px]',
                cols,
              )}
            >
              <td className="flex items-center gap-3">
                <span
                  className="relative size-[34px] flex-none overflow-hidden rounded-full border-2"
                  style={{ borderColor: r.ring }}
                >
                  <Photo
                    image={r.image && { ...r.image, alt: '' }}
                    sizes="34px"
                    className="size-full"
                    imgClassName="grayscale"
                    fallback={<span className="text-[11px]">{initials(r.name)}</span>}
                  />
                </span>
                <span className="min-w-0">
                  <Link
                    href={r.href}
                    className="block text-[14.5px] leading-[1.3] font-medium text-ink hover:text-ink hover:opacity-70"
                  >
                    {r.name}
                  </Link>
                  <span className="text-[10px] leading-[1.3] font-medium tracking-[.1em] text-muted uppercase">
                    {r.party}
                  </span>
                </span>
              </td>
              <td className="text-[12.5px] leading-[1.4] text-ink-2 max-md:col-start-1">
                {r.placeHref ? (
                  <Link href={r.placeHref} className="text-ink-2 hover:text-ink">
                    {r.place}
                  </Link>
                ) : (
                  r.place
                )}
              </td>
              <td className="max-md:col-span-2">
                {r.keptPct === null || !r.scale ? (
                  <span className="text-[12px] leading-normal text-muted">{r.keptLabel}</span>
                ) : (
                  <TierBar scale={r.scale} counts={r.counts} className="h-4 gap-[3px] rounded-lg" />
                )}
              </td>
              <td
                className={cn(
                  'text-end text-[14px] leading-none max-md:col-start-2 max-md:row-start-1',
                  r.keptPct === null ? 'text-[12px] text-muted' : 'font-medium',
                )}
              >
                {r.keptPct === null ? '—' : `${r.keptPct}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!all && shown.length > SHOW && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-[18px] cursor-pointer text-[12.5px] font-medium tracking-[.03em] text-link hover:text-link-hover"
        >
          {t.showRemaining.replace('{n}', String(shown.length - SHOW))}
        </button>
      )}
    </>
  )
}
