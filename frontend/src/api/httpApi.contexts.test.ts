import { describe, expect, it, vi } from 'vitest'

import { createHttpDojoApi } from './httpApi'

const tradeGate = {
  getTradeGateStatus: vi.fn(),
  logTradePlan: vi.fn(),
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const savedEvents = {
  id: 7,
  text: 'Major Events',
  created_at: '2026-12-01T09:00:00+05:30',
  updated_at: '2026-12-01T09:00:00+05:30',
}

describe('createHttpDojoApi contexts', () => {
  it('lists the context items with their id and text', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ profile: 'praveen', contexts: [savedEvents] }))
    const list = await createHttpDojoApi({ tradeGate, fetchImpl }).listContexts()

    expect(fetchImpl.mock.calls[0][0]).toBe('/api/v1/profiles/praveen/contexts')
    expect(list).toEqual([{ id: 7, text: 'Major Events' }])
  })

  it('posts a context item with its text', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(savedEvents, 201))
    const created = await createHttpDojoApi({ tradeGate, fetchImpl }).createContext({ text: 'Major Events' })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/contexts')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ text: 'Major Events' })
    expect(created).toEqual({ id: 7, text: 'Major Events' })
  })

  it('puts an edited context item to its id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ...savedEvents, text: 'Major Events, weekly' }))
    const updated = await createHttpDojoApi({ tradeGate, fetchImpl }).updateContext(7, { text: 'Major Events, weekly' })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/contexts/7')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ text: 'Major Events, weekly' })
    expect(updated.text).toBe('Major Events, weekly')
  })

  it('deletes a context item by id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ deleted: 7 }))
    await createHttpDojoApi({ tradeGate, fetchImpl }).deleteContext(7)

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/contexts/7')
    expect(init.method).toBe('DELETE')
  })
})
