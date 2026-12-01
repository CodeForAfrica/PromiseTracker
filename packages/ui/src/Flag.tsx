import Image from 'next/image'

import { cn } from './cn'

/** Flags the site has as a drawing, served from `/images/flags/{code}.svg`. */
const DRAWN = new Set(['ke'])

/** Flags drawn as three vertical stripes, as the redesign draws them. */
const STRIPES: Readonly<Record<string, readonly string[]>> = {
  sn: ['#00853F', '#FDEF42', '#E31B23'],
  ng: ['#0F7B3D', '#FFFFFF', '#0F7B3D'],
  ci: ['#E8721C', '#FFFFFF', '#0F7B3D'],
}

/**
 * A round country flag. Flags are decorative: the country's name is always
 * beside one, so screen readers skip it. A country with neither a drawing nor
 * stripes falls back to the system's flag glyph.
 */
export function Flag({
  code,
  size = 17,
  ring = 'dark',
  className,
}: {
  code: string
  size?: number
  ring?: 'dark' | 'light'
  className?: string
}) {
  const ringClass =
    ring === 'light'
      ? 'shadow-[0_0_0_2px_rgba(255,255,255,.6)]'
      : 'shadow-[0_0_0_1px_rgba(22,24,28,.12)]'
  if (DRAWN.has(code)) {
    return (
      <Image
        src={`/images/flags/${code}.svg`}
        alt=""
        width={size}
        height={size}
        unoptimized
        className={cn('flex-none rounded-full object-cover', ringClass, className)}
        style={{ width: size, height: size }}
      />
    )
  }
  const stripes = STRIPES[code]
  if (stripes) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex flex-none overflow-hidden rounded-full',
          ringClass,
          className,
        )}
        style={{ width: size, height: size }}
      >
        {stripes.map((colour, i) => (
          // Three fixed stripes, in order.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above
          <i key={i} className="min-w-0 flex-1" style={{ backgroundColor: colour }} />
        ))}
        {code === 'sn' && (
          <i
            className="absolute inset-0 flex items-center justify-center leading-none text-[#0F7B3D] not-italic"
            style={{ fontSize: size * 0.65 }}
          >
            ★
          </i>
        )}
      </span>
    )
  }
  // Regional indicator letters, which most systems draw as the flag.
  const glyph = code
    .toUpperCase()
    .replace(/[A-Z]/g, (letter) => String.fromCodePoint(0x1f1a5 + letter.charCodeAt(0)))
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex flex-none items-center justify-center overflow-hidden rounded-full bg-tile leading-none',
        ringClass,
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.9 }}
    >
      {glyph}
    </span>
  )
}
