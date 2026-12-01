'use client'

import { useState } from 'react'

/**
 * "Copy citation" (section 10.2): copies the claim's permanent address and
 * the date its rating was last reviewed. A path is made absolute with the
 * address the reader is on, for a site with no public address set.
 */
export function CopyCitation({
  url,
  text,
  label,
  done,
}: {
  url: string
  text: string
  label: string
  done: string
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    // The address comes after the title, so its last match is the address, whatever the title says.
    const at = text.lastIndexOf(url)
    const full =
      url.startsWith('/') && at >= 0
        ? text.slice(0, at) + window.location.origin + text.slice(at)
        : text
    try {
      await navigator.clipboard.writeText(full)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // No clipboard, such as on an insecure page: the reader can still select the text.
      window.prompt(label, full)
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="cursor-pointer text-[12px] leading-normal font-medium text-verified hover:opacity-70"
    >
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  )
}
