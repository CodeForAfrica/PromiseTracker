import type { SocialLink } from '@promisetracker/contract'
import type { ReactNode } from 'react'

const LABELS: Record<SocialLink['platform'], string> = {
  facebook: 'Facebook',
  whatsapp: 'WhatsApp',
  x: 'X',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  tiktok: 'TikTok',
}

/** The redesign's line icons. YouTube and TikTok are drawn in the same style. */
const ICONS: Record<SocialLink['platform'], ReactNode> = {
  facebook: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.6 21.5v-8.2h2.8l.4-3.3h-3.2V8c0-.9.3-1.6 1.6-1.6h1.7V3.5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.4v3.3h2.8v8.2z" />
    </svg>
  ),
  whatsapp: (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.6 20.4l1.2-4.1a8.4 8.4 0 1 1 3.1 3z" />
      <path
        d="M9.2 8.3c-.3 2.9 3.4 6.8 6.5 6.5l.8-1.5-1.9-.9-.9.8c-.9-.4-2.1-1.6-2.5-2.5l.8-.9-.9-1.9z"
        fill="currentColor"
        strokeWidth="1"
      />
    </svg>
  ),
  x: (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#16181C"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 3.5h4.2l11.8 17h-4.2z" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M20 3.5l-6.9 7.6M4 20.5l6.9-7.6" />
    </svg>
  ),
  instagram: (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r=".9" fill="currentColor" stroke="none" />
    </svg>
  ),
  linkedin: (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
      <path d="M8.2 10.6v5.9M8.2 7.7v.1M11.8 16.5v-5.9M11.8 13.2c0-1.7 1-2.7 2.4-2.7s2 1 2 2.7v3.3" />
    </svg>
  ),
  youtube: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" strokeWidth="1" />
    </svg>
  ),
  tiktok: (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13.5 3.5v11.8a3.7 3.7 0 1 1-3.7-3.7M13.5 3.5c.4 2.6 2.3 4.4 5 4.6" />
    </svg>
  ),
}

/** The site's social accounts as icon links, in the order editors set. */
export function SocialIcons({ links }: { links: readonly SocialLink[] }) {
  return (
    <span className="flex items-center gap-[18px] text-ink-2">
      {links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          aria-label={LABELS[link.platform]}
          title={LABELS[link.platform]}
          rel="noopener"
          className="text-ink-2 hover:text-ink hover:opacity-70"
        >
          {ICONS[link.platform]}
        </a>
      ))}
    </span>
  )
}
