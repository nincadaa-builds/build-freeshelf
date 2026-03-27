import { NextRequest, NextResponse } from 'next/server'
import { searchGames, getGamePrices } from '@/lib/fetchers/search'

export const dynamic = 'force-dynamic'

// GET /api/search?q=hollow+knight              → search suggestions
// GET /api/search?id=X&title=Y&slug=Z          → full price data for selected game
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const query = searchParams.get('q')
  const id    = searchParams.get('id')
  const title = searchParams.get('title') ?? ''
  // slug is the canonical ITAD identifier (e.g. "grand-theft-auto-v")
  // passed from whichever search result the user clicked
  const slug  = searchParams.get('slug') ?? ''

  if (id) {
    const data = await getGamePrices(id, title, slug)
    if (!data) return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    return NextResponse.json(data)
  }

  if (query) {
    const results = await searchGames(query)
    return NextResponse.json({ results })
  }

  return NextResponse.json({ error: 'Missing q or id parameter' }, { status: 400 })
}
