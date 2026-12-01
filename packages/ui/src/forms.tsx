'use client'

import type { Strings } from '@promisetracker/contract'
import type { FormEvent } from 'react'
import { useState } from 'react'

import { send, Trap } from './captcha'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * The newsletter sign-up. The privacy notice is linked from the footer's
 * legal links, right below it.
 */
export function SubscribeForm({ strings: t, locale }: { strings: Strings; locale: string }) {
  const [status, setStatus] = useState<'idle' | 'invalid' | 'sending' | 'done' | 'failed'>('idle')

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (!EMAIL.test(String(form.get('email') ?? '').trim())) {
      setStatus('invalid')
      return
    }
    setStatus('sending')
    try {
      const res = await send('/subscriptions', form, locale)
      setStatus(res.ok ? 'done' : 'failed')
    } catch {
      setStatus('failed')
    }
  }

  if (status === 'done') {
    return (
      <p role="status" className="text-[14px] leading-normal text-verified-ink">
        {t.subscribeDone}
      </p>
    )
  }

  const problem =
    status === 'invalid' ? t.subscribeInvalid : status === 'failed' ? t.formFailed : ''
  return (
    <form onSubmit={onSubmit} noValidate className="relative grid w-full max-w-[340px] gap-2">
      <Trap />
      <div className="flex items-center gap-2 rounded-full border border-line-2 bg-surface py-1 pr-1 pl-5 focus-within:border-ink">
        <label htmlFor="subscribe-email" className="sr-only">
          {t.subscribeEmail}
        </label>
        <input
          id="subscribe-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.org"
          aria-invalid={status === 'invalid'}
          aria-describedby={problem ? 'subscribe-error' : undefined}
          onChange={() => status === 'invalid' && setStatus('idle')}
          className="min-w-0 flex-1 bg-transparent text-[14px] leading-none text-ink outline-none placeholder:text-faint"
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className="flex-none cursor-pointer rounded-full bg-ink px-[22px] py-[13px] text-[14px] leading-none font-semibold text-white hover:opacity-85 disabled:cursor-wait disabled:opacity-60"
        >
          {t.subscribe}
        </button>
      </div>
      {problem && (
        <p id="subscribe-error" className="pl-5 text-[12.5px] leading-snug text-alert">
          {problem}
        </p>
      )}
    </form>
  )
}
