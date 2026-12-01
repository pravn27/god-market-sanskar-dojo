import { describe, expect, it, vi } from 'vitest'

import { createHttpDojoApi } from './httpApi'

const tradeGate = {
  getTradeGateStatus: vi.fn(),
  logTradePlan: vi.fn(),
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const savedWeapon = {
  id: 4,
  kind: 'entry',
  text: 'Weapon candle closed above the 5 EMA',
  created_at: '2026-12-01T09:00:00+05:30',
  updated_at: '2026-12-01T09:00:00+05:30',
}

describe('createHttpDojoApi criteria', () => {
  it('lists the criteria with their id, kind and text', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ profile: 'praveen', criteria: [savedWeapon] }))
    const list = await createHttpDojoApi({ tradeGate, fetchImpl }).listCriteria()

    expect(fetchImpl.mock.calls[0][0]).toBe('/api/v1/profiles/praveen/criteria')
    expect(list).toEqual([{ id: 4, kind: 'entry', text: 'Weapon candle closed above the 5 EMA' }])
  })

  it('posts a criterion with its kind and text', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(savedWeapon, 201))
    const created = await createHttpDojoApi({ tradeGate, fetchImpl }).createCriterion({
      kind: 'entry',
      text: 'Weapon candle closed above the 5 EMA',
    })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/criteria')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ kind: 'entry', text: 'Weapon candle closed above the 5 EMA' })
    expect(created.kind).toBe('entry')
  })

  it('puts an edited criterion to its id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ...savedWeapon, kind: 'exit' }))
    const updated = await createHttpDojoApi({ tradeGate, fetchImpl }).updateCriterion(4, { kind: 'exit', text: 'Trail the stop' })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/criteria/4')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ kind: 'exit', text: 'Trail the stop' })
    expect(updated.kind).toBe('exit')
  })

  it('deletes a criterion by id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ deleted: 4 }))
    await createHttpDojoApi({ tradeGate, fetchImpl }).deleteCriterion(4)

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/profiles/praveen/criteria/4')
    expect(init.method).toBe('DELETE')
  })
})
