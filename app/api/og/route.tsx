/**
 * Dynamic Open Graph images via Next.js built-in ImageResponse.
 * No extra packages — ships with Next.js App Router.
 *
 * Usage:
 *   /api/og                          → default homepage OG
 *   /api/og?title=Elden Ring&platform=steam&price=59.99&free=true
 *   /api/og?platform=epic            → platform page OG
 *   /api/og?count=12                 → "12 free games" OG
 */

import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'

export const runtime = 'edge'

const ACCENT = '#6366F1'
const GREEN  = '#10B981'
const BG     = '#0A0A0F'
const SURFACE = '#111118'
const MUTED  = '#4B5563'

const PLATFORM_COLORS: Record<string, string> = {
  epic:      '#0078F2',
  steam:     '#1B2838',
  gog:       '#7B2FBE',
  prime:     '#00A8E1',
  humble:    '#CC2929',
  itch:      '#FA5C5C',
  fanatical: '#E4000F',
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const title    = searchParams.get('title')
  const platform = searchParams.get('platform')
  const price    = searchParams.get('price')
  const isFree   = searchParams.get('free') === 'true'
  const count    = searchParams.get('count')
  const image    = searchParams.get('image')   // cover image URL

  // ── Variant: specific deal ──────────────────────────────────────────
  if (title) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '1200px', height: '630px',
            backgroundColor: BG,
            display: 'flex', flexDirection: 'column',
            fontFamily: 'system-ui, sans-serif',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Background cover image blurred */}
          {image && (
            <img
              src={image}
              style={{
                position: 'absolute', inset: 0,
                width: '100%', height: '100%',
                objectFit: 'cover', opacity: 0.15,
                filter: 'blur(20px)',
              }}
            />
          )}

          {/* Left: game cover */}
          {image && (
            <div style={{
              position: 'absolute', left: '64px', top: '50%',
              transform: 'translateY(-50%)',
              width: '280px', height: '157px',
              borderRadius: '12px', overflow: 'hidden',
              boxShadow: '0 0 80px rgba(99,102,241,0.3)',
              display: 'flex',
            }}>
              <img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}

          {/* Right: info */}
          <div style={{
            position: 'absolute',
            left: image ? '400px' : '64px',
            right: '64px',
            top: '50%', transform: 'translateY(-50%)',
            display: 'flex', flexDirection: 'column', gap: '16px',
          }}>
            {/* Platform badge */}
            {platform && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                backgroundColor: (PLATFORM_COLORS[platform] ?? MUTED) + '33',
                border: `1px solid ${PLATFORM_COLORS[platform] ?? MUTED}66`,
                borderRadius: '20px', padding: '4px 12px',
                fontSize: '13px', color: PLATFORM_COLORS[platform] ?? '#FFFFFF',
                fontWeight: '600', width: 'fit-content',
              }}>
                {platform.toUpperCase()}
              </div>
            )}

            {/* Title */}
            <div style={{
              fontSize: title.length > 30 ? '36px' : '48px',
              fontWeight: '800', color: '#FFFFFF',
              lineHeight: '1.1', letterSpacing: '-1px',
            }}>
              {title}
            </div>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {isFree ? (
                <div style={{
                  fontSize: '32px', fontWeight: '800',
                  color: GREEN,
                  backgroundColor: GREEN + '22',
                  border: `2px solid ${GREEN}44`,
                  borderRadius: '10px', padding: '6px 20px',
                }}>
                  FREE NOW
                </div>
              ) : price ? (
                <>
                  <div style={{ fontSize: '32px', fontWeight: '700', color: '#FFFFFF' }}>
                    ${price}
                  </div>
                  <div style={{ fontSize: '18px', color: GREEN, fontWeight: '600' }}>
                    Heavy discount
                  </div>
                </>
              ) : null}
            </div>
          </div>

          {/* FreeShelf branding */}
          <div style={{
            position: 'absolute', bottom: '32px', right: '48px',
            fontSize: '18px', fontWeight: '700', color: ACCENT,
            letterSpacing: '-0.5px',
          }}>
            FreeShelf
          </div>
        </div>
      ),
      { width: 1200, height: 630 }
    )
  }

  // ── Variant: homepage / default ─────────────────────────────────────
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px', height: '630px',
          backgroundColor: BG,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          gap: '24px',
        }}
      >
        {/* Logo */}
        <div style={{ fontSize: '56px', fontWeight: '800', color: '#FFFFFF', letterSpacing: '-2px' }}>
          Free<span style={{ color: ACCENT }}>Shelf</span>
        </div>

        {/* Tagline */}
        <div style={{ fontSize: '28px', fontWeight: '600', color: GREEN }}>
          Click · Claim · Play
        </div>

        {/* Count if provided */}
        {count && (
          <div style={{
            fontSize: '18px', color: MUTED,
            backgroundColor: SURFACE, borderRadius: '10px',
            padding: '12px 28px', border: `1px solid #1E1E2E`,
          }}>
            {count} paid title{Number(count) !== 1 ? 's' : ''} free right now
          </div>
        )}

        {/* Platform pills */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' }}>
          {['Epic', 'Steam', 'GOG', 'Prime Gaming', 'Humble', 'itch.io'].map(p => (
            <div key={p} style={{
              fontSize: '13px', fontWeight: '600',
              backgroundColor: SURFACE,
              border: '1px solid #1E1E2E',
              borderRadius: '20px', padding: '6px 16px',
              color: '#9CA3AF',
            }}>
              {p}
            </div>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
