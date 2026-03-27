/**
 * KV Cache
 * - Local dev (no env vars): pure in-memory Map, works with zero setup
 * - Production (Upstash env vars set): uses Upstash Redis
 */
import type { NormalizedDeal } from '@/types'

// ─── In-memory fallback ───────────────────────────────────────────────
const mem = new Map<string, { v: unknown; exp: number }>()

const memory = {
  get<T>(key: string): T | null {
    const e = mem.get(key)
    if (!e) return null
    if (Date.now() > e.exp) { mem.delete(key); return null }
    return e.v as T
  },
  set(key: string, value: unknown, ttl: number) {
    mem.set(key, { v: value, exp: Date.now() + ttl * 1000 })
  },
  del(key: string) { mem.delete(key) },
}

// ─── Upstash Redis (production only) ────────────────────────────────
async function getRedis() {
  const url   = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  try {
    const { Redis } = await import('@upstash/redis')
    return new Redis({ url, token })
  } catch {
    return null
  }
}

// ─── Unified get / set / del ────────────────────────────────────────
async function kvGet<T>(key: string): Promise<T | null> {
  const redis = await getRedis()
  if (redis) {
    try { return await redis.get<T>(key) } catch { /* fall through */ }
  }
  return memory.get<T>(key)
}

async function kvSet(key: string, value: unknown, ttl: number) {
  const redis = await getRedis()
  if (redis) {
    try { await redis.set(key, value, { ex: ttl }); return } catch { /* fall through */ }
  }
  memory.set(key, value, ttl)
}

async function kvDel(key: string) {
  const redis = await getRedis()
  if (redis) {
    try { await redis.del(key); return } catch { /* fall through */ }
  }
  memory.del(key)
}

// ─── TTLs ────────────────────────────────────────────────────────────
const TTL = { DEALS: 7200, FLASH: 600, META: 7200 }

const KEYS = {
  ALL:      'deals:all',
  FLASH:    'deals:flash',
  SALE:     'deals:sale',
  MID_SALE: 'deals:mid-sale',    // 30-69% off on trusted stores
  RESELLER: 'deals:reseller',    // 30%+ off on reseller storefronts
  FETCHED:  'meta:lastFetched',
}

// ─── Public API ──────────────────────────────────────────────────────
export const getCachedDeals  = () => kvGet<NormalizedDeal[]>(KEYS.ALL)
export const setCachedDeals  = async (d: NormalizedDeal[]) => {
  await kvSet(KEYS.ALL, d, TTL.DEALS)
  await kvSet(KEYS.FETCHED, new Date().toISOString(), TTL.META)
}
export const getFlashDeals   = () => kvGet<NormalizedDeal[]>(KEYS.FLASH)
export const setFlashDeals   = (d: NormalizedDeal[]) => kvSet(KEYS.FLASH, d, TTL.FLASH)
export const getSaleDeals    = () => kvGet<NormalizedDeal[]>(KEYS.SALE)
export const setSaleDeals    = (d: NormalizedDeal[]) => kvSet(KEYS.SALE, d, TTL.DEALS)
export const getMidSaleDeals = () => kvGet<NormalizedDeal[]>(KEYS.MID_SALE)
export const setMidSaleDeals = (d: NormalizedDeal[]) => kvSet(KEYS.MID_SALE, d, TTL.DEALS)
export const getResellerDeals = () => kvGet<NormalizedDeal[]>(KEYS.RESELLER)
export const setResellerDeals = (d: NormalizedDeal[]) => kvSet(KEYS.RESELLER, d, TTL.DEALS)
export const getLastFetched  = () => kvGet<string>(KEYS.FETCHED)
export const invalidateCache = async () => {
  await kvDel(KEYS.ALL)
  await kvDel(KEYS.FLASH)
  await kvDel(KEYS.SALE)
  await kvDel(KEYS.MID_SALE)
  await kvDel(KEYS.RESELLER)
  await kvDel(KEYS.FETCHED)
}
