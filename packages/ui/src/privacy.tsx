import type { SiteInfo } from '@promisetracker/contract'
import Link from 'next/link'

import { Container } from './Container'
import { localePath } from './paths'

/** The privacy notice (section 13.9): what the forms collect, and why. */
export function PrivacyNotice({ site }: { site: SiteInfo }) {
  const t = site.strings
  return (
    <Container className="py-24">
      <h1 className="mb-7 max-w-[24ch] text-[36px] leading-[1.1] font-semibold tracking-[-.02em]">
        {t.privacyTitle}
      </h1>
      <div className="grid max-w-[64ch] gap-4 text-[15px] leading-[1.65] text-ink-2">
        {t.privacyBody.split(/\n{2,}/).map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </Container>
  )
}

/** What a newsletter confirmation link shows. */
export function SubscriptionConfirmed({ site, confirmed }: { site: SiteInfo; confirmed: boolean }) {
  const t = site.strings
  return (
    <Container className="py-24">
      <h1 className="mb-3 max-w-[24ch] text-[36px] leading-[1.1] font-semibold tracking-[-.02em]">
        {t.confirmTitle}
      </h1>
      <p role="status" className="mb-7 max-w-[56ch] text-[15px] leading-[1.65] text-ink-2">
        {confirmed ? t.confirmDone : t.confirmFailed}
      </p>
      <Link href={localePath(site.locale)} className="text-[12.5px] font-medium tracking-[.03em]">
        {t.backHome}
      </Link>
    </Container>
  )
}
