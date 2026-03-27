import { NextResponse } from 'next/server'

/** Dev-only: diagnose API key setup */
export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Dev only' }, { status: 403 })
  }

  const itadKey = process.env.ITAD_API_KEY

  let itadStatus = 'not set'
  if (itadKey) {
    try {
      const url = new URL('https://api.isthereanydeal.com/deals/v2')
      url.searchParams.set('key', itadKey)
      url.searchParams.set('country', 'US')
      url.searchParams.set('limit', '1')
      url.searchParams.set('price_max', '0')
      url.searchParams.set('cut_min', '100')

      const res = await fetch(url.toString(), {
        signal: AbortSignal.timeout(10_000),
        cache: 'no-store',
      })
      const text = await res.text()
      itadStatus = res.ok
        ? `OK — response: ${text.slice(0, 150)}`
        : `HTTP ${res.status}: ${text.slice(0, 150)}`
    } catch (e: unknown) {
      itadStatus = `fetch error: ${e}`
    }
  }

  return NextResponse.json({
    ITAD_API_KEY: itadKey ? `set, ${itadKey.length} chars` : 'NOT SET',
    itadTest: itadStatus,
    supabase: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'set' : 'NOT SET',
    clerk: process.env.CLERK_SECRET_KEY ? 'set' : 'NOT SET',
    cron_secret: process.env.CRON_SECRET ? 'set' : 'empty (open in dev)',
  })
}
