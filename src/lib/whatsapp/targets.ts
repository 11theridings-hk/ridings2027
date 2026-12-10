import { prisma } from '@/lib/prisma'
import { putRouting, type RoutingSnapshot } from './gateway'

/** Upsert or remove a USER whitelist row linked to a system user. */
export async function syncUserWhatsAppTarget(opts: {
  userId: string
  name: string
  phoneDigits: string | null
  enabled?: boolean
}) {
  const enabled = opts.enabled !== false

  // Remove previous rows for this user (phone may have changed).
  await prisma.whatsAppTarget.deleteMany({
    where: { userId: opts.userId, kind: 'USER' },
  })

  if (!opts.phoneDigits || !enabled) {
    return null
  }

  return prisma.whatsAppTarget.upsert({
    where: {
      kind_address: { kind: 'USER', address: opts.phoneDigits },
    },
    update: {
      label: opts.name,
      enabled: true,
      userId: opts.userId,
    },
    create: {
      kind: 'USER',
      address: opts.phoneDigits,
      label: opts.name,
      enabled: true,
      userId: opts.userId,
    },
  })
}

export async function removeUserWhatsAppTargets(userId: string) {
  await prisma.whatsAppTarget.deleteMany({ where: { userId, kind: 'USER' } })
}

function pickGatewayDetail(json: unknown): string {
  if (!json || typeof json !== 'object') return ''
  const body = json as Record<string, unknown>
  const parts: string[] = []
  for (const key of [
    'message',
    'detail',
    'details',
    'conflict',
    'conflicts',
    'jid',
    'groupJid',
    'heldBy',
    'ownerProjectId',
    'projectId',
    'conflictingProjectId',
  ]) {
    const v = body[key]
    if (v == null || v === '') continue
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      parts.push(`${key}=${v}`)
    } else {
      try {
        parts.push(`${key}=${JSON.stringify(v)}`)
      } catch {
        /* ignore */
      }
    }
  }
  return parts.join(' · ')
}

/** Human-readable Gateway PUT /v1/routing failures (esp. 409 routing_conflict). */
export function formatRoutingSyncError(
  res: { status: number; json: unknown },
  snapshot: RoutingSnapshot
): string {
  const errCode =
    res.json && typeof res.json === 'object' && 'error' in res.json
      ? String((res.json as { error?: string }).error || '')
      : ''
  const detail = pickGatewayDetail(res.json)
  const groupList = snapshot.groups.map((g) => g.jid).filter(Boolean)
  const phoneCount = snapshot.allowedPhones.length

  if (res.status === 409 || errCode === 'routing_conflict') {
    const bits = [
      'Gateway 路由衝突（HTTP 409 · routing_conflict）。',
      '群組 JID 跨 active 專案互斥——多半已被其他專案占用（例如 deco1）；電話可多專案並列，唔會因為電話本身而 409。',
      '勿在本系統強搶群組。',
    ]
    if (groupList.length > 0) {
      bits.push(`本快照含群組：${groupList.join('、')}。`)
    } else {
      bits.push(
        `本快照電話 ${phoneCount} 個、群組 0 個——若仍 409，請用「探測 Gateway」對照管理台，或確認 token 所屬專案。`
      )
    }
    bits.push(
      '處理：Gateway 管理台從占用專案移除該群後再同步；或先按「只同步電話白名單」略過群組。'
    )
    if (detail) bits.push(`Gateway 詳情：${detail}`)
    return bits.join(' ')
  }

  return `Gateway 同步失敗（HTTP ${res.status}${errCode ? ` · ${errCode}` : ''}）${
    detail ? ` · ${detail}` : ''
  }`
}

export type SyncRoutingOptions = {
  /** Omit GROUP targets — safe when a group JID is held by another Gateway project. */
  phonesOnly?: boolean
}

/** Best-effort push of local whitelist to Gateway. Never throws to callers. */
export async function trySyncRoutingToGateway(
  opts: SyncRoutingOptions = {}
): Promise<{ ok: boolean; error?: string; phonesOnly?: boolean }> {
  if (!process.env.WA_PROJECT_TOKEN?.trim()) {
    return { ok: false, error: 'WA_PROJECT_TOKEN 未設定（本地白名單已更新）' }
  }
  try {
    const targets = await prisma.whatsAppTarget.findMany({ where: { enabled: true } })
    const phonesOnly = Boolean(opts.phonesOnly)
    const snapshot: RoutingSnapshot = {
      allowedPhones: targets.filter((t) => t.kind === 'USER').map((t) => t.address),
      groups: phonesOnly
        ? []
        : targets
            .filter((t) => t.kind === 'GROUP')
            .map((t) => ({ jid: t.address, label: t.label, enabled: t.enabled })),
    }
    // Whatappbot guide: empty PUT overwrites and clears cloud whitelist — refuse empty sync.
    if (snapshot.allowedPhones.length === 0 && snapshot.groups.length === 0) {
      return {
        ok: false,
        phonesOnly,
        error: phonesOnly
          ? '電話白名單為空，已略過同步'
          : '白名單為空，已略過同步（避免清空 Gateway 路由）',
      }
    }
    const res = await putRouting(snapshot)
    if (!res.ok) {
      return {
        ok: false,
        phonesOnly,
        error: formatRoutingSyncError(res, snapshot),
      }
    }
    return { ok: true, phonesOnly }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gateway 同步失敗',
    }
  }
}
