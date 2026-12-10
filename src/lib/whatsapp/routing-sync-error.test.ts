import { describe, expect, it } from 'vitest'
import { formatRoutingSyncError } from './targets'

describe('formatRoutingSyncError', () => {
  it('explains 409 routing_conflict with group JIDs and no force-steal', () => {
    const msg = formatRoutingSyncError(
      {
        status: 409,
        json: {
          error: 'routing_conflict',
          jid: '120363xxx@g.us',
          heldBy: 'deco1',
        },
      },
      {
        allowedPhones: ['85261110253'],
        groups: [{ jid: '120363xxx@g.us', label: '大眾群', enabled: true }],
      }
    )
    expect(msg).toMatch(/routing_conflict/)
    expect(msg).toMatch(/互斥/)
    expect(msg).toMatch(/120363xxx@g\.us/)
    expect(msg).toMatch(/勿.*強搶/)
    expect(msg).toMatch(/只同步電話/)
    expect(msg).toMatch(/heldBy=deco1/)
  })

  it('keeps generic HTTP errors readable', () => {
    const msg = formatRoutingSyncError(
      { status: 401, json: { error: 'unauthorized' } },
      { allowedPhones: ['85261110253'], groups: [] }
    )
    expect(msg).toMatch(/HTTP 401/)
    expect(msg).toMatch(/unauthorized/)
  })
})
