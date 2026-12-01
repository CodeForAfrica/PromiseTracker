/**
 * What the public forms share (section 12.1, D32): the captcha's
 * proof-of-work, solved in the browser before sending, and the trap field a
 * person never sees. Each form is its own client component, so a page loads
 * only the form it shows.
 */

type Challenge = { challenge: string; difficulty: number; trapField: string }

const zeroBits = (bytes: Uint8Array): number => {
  let bits = 0
  for (const byte of bytes) {
    if (byte === 0) {
      bits += 8
      continue
    }
    return bits + Math.clz32(byte) - 24
  }
  return bits
}

/** Fetches a challenge and finds a nonce whose hash has enough leading zero bits. */
async function solveCaptcha(locale: string): Promise<{ token: string; trapField: string }> {
  const res = await fetch(`/api/v1/captcha?locale=${encodeURIComponent(locale)}`, {
    cache: 'no-store',
  })
  if (!res.ok) throw new Error('captcha')
  const { data } = (await res.json()) as { data: Challenge }
  const encoder = new TextEncoder()
  for (let nonce = 0; ; nonce++) {
    const token = `${data.challenge}.${nonce}`
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token)))
    if (zeroBits(hash) >= data.difficulty) return { token, trapField: data.trapField }
  }
}

/** The field a bot fills and a person never sees. */
export function Trap() {
  return (
    <div aria-hidden="true" className="sr-only">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  )
}

export async function send(path: string, form: FormData, locale: string): Promise<Response> {
  const { token, trapField } = await solveCaptcha(locale)
  form.set('captcha', token)
  form.set('locale', locale)
  if (!form.has(trapField)) form.set(trapField, '')
  return fetch(`/api/v1${path}`, { method: 'POST', body: form })
}
