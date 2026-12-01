import { describe, expect, it, vi } from 'vitest'

import { createHttpDojoApi } from './httpApi'

const tradeGate = {
  getTradeGateStatus: vi.fn(),
  logTradePlan: vi.fn(),
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const savedFomo = {
  id: 12,
  phase: 'during',
  text: 'FOMO',
  created_at: '2026-12-01T09:00:00+05:30',
  updated_at: '2026-12-01T09:00:00+05:30',
}

describe('createHttpDojoApi emotional states', () => {
  it('lists the items with their id, phase and text', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ profile: 'praveen', emotional_states: [savedFomo] }))
    const list = await createHttpDojoApi({ tradeGate, fetchImpl }).listEmotionalStates()

    expect(fetchImpl.mock.calls[0][0]).toBe('/api/v1/profiles/praveen/emotional-states')
    expect(list).toEqual([{ id: 12, phase: 'during', text: 'FOMO' }])
  })

  it('posts an item with its phase and text', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(savedFomo, 201))
    const created = await createHttpDojoApi({ tradeGate, fetchImpl }).createEmotionalState({ phase: 'during', text: 'FOMO' })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/emotional-states')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ phase: 'during', text: 'FOMO' })
    expect(created).toEqual({ id: 12, phase: 'during', text: 'FOMO' })
  })

  it('puts an edited item, with a new phase, to its id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ...savedFomo, phase: 'after' }))
    const updated = await createHttpDojoApi({ tradeGate, fetchImpl }).updateEmotionalState(12, { phase: 'after', text: 'FOMO' })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/emotional-states/12')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ phase: 'after', text: 'FOMO' })
    expect(updated.phase).toBe('after')
  })

  it('deletes an item by id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ deleted: 12 }))
    await createHttpDojoApi({ tradeGate, fetchImpl }).deleteEmotionalState(12)

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/emotional-states/12')
    expect(init.method).toBe('DELETE')
  })
})
