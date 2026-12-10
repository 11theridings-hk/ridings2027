# ridings2027（SK-11+）— 工程作業系統

Greenfield 專案：**報價 → 正式訂單 → 項目（動態／排程／後加單）→ 財務 → WhatsApp Gateway 催收**。

產品站名 **SK-11+**（程式庫／部署仍用 `ridings2027`）。不是舊 deco_sys 項目管理的延續。

本倉庫為 `11theridings-hk/ridings2027`，與上游 [deco-pro1234/sys2027](https://github.com/deco-pro1234/sys2027) 對齊的獨立開發副本。詳見 [`UPSTREAM.md`](./UPSTREAM.md)。

| 文件 | 用途 |
|------|------|
| [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md) | **接手慣例**：分層、模組 ID、WA 技能、測試 |
| [`docs/DEVELOPMENT_REPORT.md`](docs/DEVELOPMENT_REPORT.md) | **開發報告**：計劃、分期現況、架構、下一步 |
| [`docs/DEVELOPMENT_LOG.md`](docs/DEVELOPMENT_LOG.md) | **開發日誌**：逐日／逐 PR，方便接續 |
| [`docs/SHIPPING_ROADMAP.md`](docs/SHIPPING_ROADMAP.md) | 精簡路線圖 |
| [`docs/ops-system-greenfield-dev-report.md`](docs/ops-system-greenfield-dev-report.md) | 早期產品規格 |
| [`docs/RAILWAY_DEPLOY.md`](docs/RAILWAY_DEPLOY.md) | Railway 部署 |

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- PostgreSQL + Prisma 6
- jose session auth
- WhatsApp via external Cloud Gateway (HTTPS only)

## Setup（本機）

```bash
cp .env.example .env
# fill DATABASE_URL, AUTH_SECRET, WhatsApp secrets

npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

預設 admin：`admin` / `admin123`（可用 `SEED_ADMIN_PASSWORD` 覆蓋）。

## Scripts

| Script | 說明 |
|--------|------|
| `npm run dev` | 開發伺服器 |
| `npm run build` / `start` | 建置／啟動 |
| `npm run start:prod` | migrate deploy → seed → start |
| `npm run db:seed` | 種子資料 |
| `npm run test` | Vitest |
| `npm run lint` | ESLint |

## Deploy

見 [`docs/RAILWAY_DEPLOY.md`](docs/RAILWAY_DEPLOY.md)。Ridings 使用**自己的** Railway；`APP_BASE_URL` 與 WhatsApp inbound webhook 必須指向 Ridings 網址，不可共用上游 `sys2027.up.railway.app`。

| Host | Brand you will see |
|------|--------------------|
| [`sk11-2027.up.railway.app`](https://sk11-2027.up.railway.app) (`APP_BASE_URL`) | **SK-11+** + yacht R icon |
| [`sys2027.up.railway.app`](https://sys2027.up.railway.app) (upstream only) | **deco sys** + purple deco logo |

Gateway webhook（註冊用）：`https://sk11-2027.up.railway.app/api/whatsapp/inbound`（可選別名 `/api/webhooks/whatappbot`）。

If an iOS share sheet still shows deco after opening the Ridings URL, hard-refresh / remove the home-screen PWA shortcut so Safari re-reads icons.
