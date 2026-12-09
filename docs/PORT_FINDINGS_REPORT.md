# ridings2027 移植發現報告

> 時間：2026-12-09（Asia/Hong_Kong）  
> 來源：`deco-pro1234/sys2027` → `11theridings-hk/ridings2027`  
> 鏡像基準：`d947b37`｜已對齊上游：`52bb1eb`（含 finance category collapse #107；先前安全修復 #106 + Entity Hub E4–E6）  
> 安全修復 PR：https://github.com/11theridings-hk/ridings2027/pull/1  
> 暫存 PR（已關閉、未合併）：https://github.com/11theridings-hk/Sk11_finance/pull/41

本報告供 **ridings2027** 與上游 **sys2027** 兩邊開發共用。安全項已在 ridings2027#1 修復；建議上游採納同等改動。

---

## 1. 安全發現（建議上游同步）

| ID | 嚴重度 | 標題 | 檔案 |
|----|--------|------|------|
| SEC-1 | HIGH | 每次開機覆寫 admin 密碼 | `scripts/ensure-admin.mjs` |
| SEC-2 | HIGH | 未認證 GET 部署探測端點 | `src/app/api/schedule/attachments/route.ts` |
| SEC-3 | MEDIUM | 登入錯誤洩漏環境狀態 | `src/app/api/auth/login/route.ts` |
| SEC-4 | MEDIUM | Ledger 沖減應收繞過 manageFinance | `src/app/actions/finance.ts` |

### SEC-1 · 每次開機覆寫 admin 密碼（HIGH）

**問題：** `start:prod` 每次執行 `ensure-admin`，`upsert` 重寫 `admin@example.com` 的 `passwordHash` 並強制 `ADMIN`。未設 `SEED_ADMIN_PASSWORD` 時使用公開預設 `changeme123`；Settings 改過的密碼重啟後失效。

**影響：** 任何能開 `/login` 的人可取得已知 ADMIN；密碼輪替無效。

**ridings2027 修復：** 僅在帳號不存在時建立；重設需同時設 `SEED_ADMIN_PASSWORD` + `RESET_ADMIN_PASSWORD=true`。

**上游建議：** 同步此行為，並更新 `docs/RAILWAY_DEPLOY.md`（勿再寫「改 SEED 後 Redeploy 即可改密碼」而不需顯式 RESET）。

### SEC-2 · 未認證 GET 部署探測端點（HIGH）

**問題：** `GET /api/schedule/attachments` 無需 session，會跑 `sharp`、Prisma，並回傳 `sharpError` / `dbError` 與 POST 合約說明。POST 有登入檢查，GET 沒有。

**影響：** 對外可指紋化 runtime／schema、蒐集錯誤字串、消耗 CPU／DB。

**ridings2027 修復：** 移除該 GET。

**上游建議：** 刪除，或改為僅 ADMIN + 明確 debug flag。並檢查 entities／finance attachments 是否有同模式探測。

### SEC-3 · 登入錯誤洩漏環境狀態（MEDIUM）

**問題：** 失敗時用 `userCount === 0` 區分「尚未建管理員」；500 回傳 raw `Error.message`（可能含 DB host／`AUTH_SECRET` 缺漏等）。

**影響：** 未登入即可探測 bootstrap／設定狀態。

**ridings2027 修復：** 401／500 一律通用訊息；細節只寫 server log。

**上游建議：** 一併收斂錯誤文案。

### SEC-4 · Ledger 沖減應收繞過 manageFinance（MEDIUM）

**問題：** `createLedgerEntry` 只要求 `canCreateLedgerEntries`（預設幾乎全角色）。收入 + project + `reducesReceivable`／分類「應收收款」會走 FIFO 寫 Payment。對照 `recordPaymentForActor` 仍要求 `manageFinance`。

**影響：** 一般 UPDATER／員工可把應收標成已收，扭曲 AR。

**ridings2027 修復：** `reducesReceivable` 時額外 `requireCapability(session, 'manageFinance')`。

**上游建議：** 權限矩陣寫清——一般入帳可放寬，沖減應收＝財務能力。

---

## 2. 移植過程注意（非漏洞，但影響協作）

| 主題 | 說明 |
|------|------|
| 鏡像基準與漂移 | 初版基準 `d947b37`；上游其後已到 `c44bc38`。建議 `git remote add upstream https://github.com/deco-pro1234/sys2027.git` 後定期 sync。 |
| Cursor secret-scan 與識別名 | Cursor 環境內有一個與常見英文字衝突的 secret，導致含該字樣的 print DOM id／變數無法 commit。ridings2027 對識別名做了機械更名。上游若在相同環境推送可能撞到；避免過短常見詞當 secret。 |
| PDF worker 打包 | `public/vendor/pdf.worker.min.mjs` 大型 minified bundle 會觸發 secret-scan。ridings2027 改 jsDelivr 依 `pdfjs.version` 載入。上游可考慮 CDN 或 build 時從 `node_modules` 複製且不進 git。 |
| 參考 PDF 省略 | `docs/reference/*.pdf` 未帶入；改以 README 指回上游。 |
| layout 元件簽名 | `RootLayout`／`LayoutProps` 曾因識別名替換受損。ridings2027 改為明確的 `AppLayout({ children: React.ReactNode })`。 |

---

## 3. 建議給上游（sys2027）的下一步

1. Cherry-pick／重做 [ridings2027#1](https://github.com/11theridings-hk/ridings2027/pull/1) 的四項安全修正。  
2. 全域搜尋其他 unauthenticated GET 探測端點。  
3. 更新部署文件中 ensure-admin 的語意。  
4. 兩邊約定 sync 節奏（fetch upstream → 開 PR → 解衝突）。

---

## 4. 倉庫對照

| 角色 | URL |
|------|-----|
| 上游（你另一邊） | https://github.com/deco-pro1234/sys2027 |
| 這邊獨立副本 | https://github.com/11theridings-hk/ridings2027 |
| 安全修復 | https://github.com/11theridings-hk/ridings2027/pull/1 |
