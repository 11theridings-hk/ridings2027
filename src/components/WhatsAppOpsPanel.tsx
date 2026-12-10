'use client'

import { useMemo, useState, useTransition } from 'react'
import {
  probeWhatsAppGatewayAction,
  sendWhatsAppTestMessageAction,
  syncWhatsAppRoutingAction,
} from '@/app/actions/whatsapp'

export type TestPreset = {
  kind: 'group' | 'dm'
  label: string
  value: string
}

/** Production Flight often turns thrown Server Action errors into React #441. */
function actionErrorMessage(err: unknown, fallback: string) {
  if (!(err instanceof Error)) return fallback
  const msg = err.message || ''
  if (/Minified React error #441|Server Components render/i.test(msg)) {
    return `${fallback}（伺服器內部錯誤；若 Gateway 已回 200，訊息可能已送出，請查 Railway logs）`
  }
  return msg || fallback
}

export default function WhatsAppOpsPanel({
  testPresets = [],
}: {
  testPresets?: TestPreset[]
}) {
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [probe, setProbe] = useState<string>('')
  const [testResult, setTestResult] = useState<string>('')
  const [kind, setKind] = useState<'group' | 'dm'>(
    testPresets.some((p) => p.kind === 'group') ? 'group' : 'dm'
  )
  const [to, setTo] = useState(() => {
    const firstGroup = testPresets.find((p) => p.kind === 'group')
    const firstDm = testPresets.find((p) => p.kind === 'dm')
    return (firstGroup || firstDm)?.value || ''
  })
  const [text, setText] = useState('')

  const presetsForKind = useMemo(
    () => testPresets.filter((p) => p.kind === kind),
    [testPresets, kind]
  )

  function sync(phonesOnly = false) {
    setError('')
    setMessage('')
    startTransition(async () => {
      try {
        const result = await syncWhatsAppRoutingAction({ phonesOnly })
        if (!result.ok) {
          setError(result.error || '同步失敗')
          return
        }
        setMessage(
          phonesOnly
            ? '已同步電話白名單至 Gateway（略過群組；群組仍可能留在其他專案）。'
            : '已同步白名單／群組至 Gateway。'
        )
      } catch (err) {
        setError(actionErrorMessage(err, '同步失敗'))
      }
    })
  }

  const showPhonesOnlyHint = /routing_conflict|路由衝突/i.test(error)

  function probeGateway() {
    setError('')
    setProbe('')
    startTransition(async () => {
      try {
        const result = await probeWhatsAppGatewayAction()
        setProbe(JSON.stringify(result, null, 2))
        if (result.healthError || result.routingError) {
          setError(
            [result.healthError, result.routingError].filter(Boolean).join('；') || '探測有警告'
          )
        } else {
          setMessage('Gateway health／routing 正常。')
        }
      } catch (err) {
        setError(actionErrorMessage(err, '探測失敗'))
      }
    })
  }

  function sendTest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')
    setTestResult('')
    const fd = new FormData(e.currentTarget)
    // Controlled radios are not always reliable in FormData — force kind from state.
    fd.set('kind', kind)
    fd.set('to', to)
    if (text.trim()) fd.set('text', text.trim())
    startTransition(async () => {
      try {
        const result = await sendWhatsAppTestMessageAction(fd)
        if (!result.ok) {
          setError(result.error)
          return
        }
        setMessage(
          result.auditError
            ? `已排隊測試訊息 → ${result.to}（審計寫入失敗：${result.auditError}）`
            : `已排隊測試訊息 → ${result.to}`
        )
        setTestResult(JSON.stringify(result, null, 2))
      } catch (err) {
        setError(actionErrorMessage(err, '測試發送失敗'))
      }
    })
  }

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900">營運操作</h2>
        <p className="mt-1 text-xs text-zinc-500">
          將本系統用戶電話與群組 JID 推送到 Gateway routing；探測 health；並可發一則測試出站到群／個人。
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => sync(false)}
          className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? '處理中…' : '同步 Routing 至 Gateway'}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => sync(true)}
          className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 disabled:opacity-50"
          title="群組 JID 跨專案互斥；電話可多專案並列。遇 routing_conflict 時用此略過群組。"
        >
          {pending ? '處理中…' : '只同步電話白名單'}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={probeGateway}
          className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 disabled:opacity-50"
        >
          探測 Gateway
        </button>
      </div>

      {showPhonesOnlyHint ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
          <strong>routing_conflict</strong>
          ：Gateway 拒絕把<strong>群組</strong>掛到本專案（多半仍掛在 deco1 等其他專案）。本系統<strong>不會強搶</strong>
          。請到 Gateway 管理台從占用專案移除該群，或先按「只同步電話白名單」讓私訊／轉#sk11a 先通。
        </p>
      ) : null}

      <form
        onSubmit={sendTest}
        className="space-y-3 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3"
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          測試發送（群／個人）
        </h3>
        <p className="text-[11px] text-zinc-500">
          經 Gateway <code className="rounded bg-white px-1">POST /v1/messages</code>
          。群組用完整 <code className="rounded bg-white px-1">…@g.us</code>
          ；個人用純數字電話（如 8529…）。發送前建議先同步 Routing；agent 須 online。
        </p>

        <input type="hidden" name="kind" value={kind} />

        <div className="flex flex-wrap gap-3 text-sm">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="radio"
              value="group"
              checked={kind === 'group'}
              onChange={() => {
                setKind('group')
                const next = testPresets.find((p) => p.kind === 'group')
                if (next) setTo(next.value)
              }}
            />
            群組
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="radio"
              value="dm"
              checked={kind === 'dm'}
              onChange={() => {
                setKind('dm')
                const next = testPresets.find((p) => p.kind === 'dm')
                if (next) setTo(next.value)
              }}
            />
            個人（私訊）
          </label>
        </div>

        {presetsForKind.length > 0 ? (
          <label className="block text-xs text-zinc-600">
            快速選取
            <select
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
              value={presetsForKind.some((p) => p.value === to) ? to : ''}
              onChange={(e) => {
                if (e.target.value) setTo(e.target.value)
              }}
            >
              <option value="">— 選擇已存目的地 —</option>
              {presetsForKind.map((p) => (
                <option key={`${p.kind}:${p.value}`} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="block text-xs text-zinc-600">
          目的地
          <input
            name="to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
            placeholder={
              kind === 'group' ? '貼上真實群組 JID（…@g.us）' : '8529…（純數字）'
            }
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm"
          />
        </label>

        <label className="block text-xs text-zinc-600">
          訊息（可留空用預設測試句）
          <input
            name="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="留空＝自動產生 [SK-11+ 測試] …"
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={pending || !to.trim()}
          className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? '發送中…' : '發送測試訊息'}
        </button>
      </form>

      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {testResult ? (
        <pre className="max-h-64 overflow-auto rounded-xl bg-zinc-50 p-3 text-[11px] text-zinc-700">
          {testResult}
        </pre>
      ) : null}
      {probe ? (
        <pre className="max-h-64 overflow-auto rounded-xl bg-zinc-50 p-3 text-[11px] text-zinc-700">
          {probe}
        </pre>
      ) : null}
    </section>
  )
}
