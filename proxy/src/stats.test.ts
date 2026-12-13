import { describe, expect, it, vi } from 'vitest'
import { countScan, dayKey, type ScanCountDb } from './stats'

describe('countScan', () => {
  it('upserts one row per token per UTC day', () => {
    const run = vi.fn().mockResolvedValue({})
    const bind = vi.fn().mockReturnValue({ run })
    const prepare = vi.fn().mockReturnValue({ bind })
    const waitUntil = vi.fn()
    countScan({ prepare } as ScanCountDb, 'MINT', { waitUntil }, '2026-12-13')
    expect(prepare.mock.calls[0][0]).toContain('ON CONFLICT (mint, day) DO UPDATE SET n = n + 1')
    expect(bind).toHaveBeenCalledWith('MINT', '2026-12-13')
    expect(waitUntil).toHaveBeenCalledOnce()
  })

  it('does nothing without a database and swallows database errors', async () => {
    expect(() => countScan(undefined, 'MINT')).not.toThrow()
    const run = vi.fn().mockRejectedValue(new Error('d1 down'))
    const db = { prepare: () => ({ bind: () => ({ run }) }) } as ScanCountDb
    countScan(db, 'MINT')
    await Promise.resolve()
    expect(run).toHaveBeenCalled()
  })

  it('formats the day in UTC', () => {
    expect(dayKey(new Date('2026-12-13T23:59:59Z'))).toBe('2026-12-13')
  })
})
