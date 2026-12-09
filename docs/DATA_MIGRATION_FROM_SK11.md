# SK11_finance → ridings2027 資料轉移方案

> 狀態：方案稿（待你在 Railway 建好新服務後再執行）  
> 來源：https://github.com/11theridings-hk/Sk11_finance（FINNE18）  
> 目標：https://github.com/11theridings-hk/ridings2027（deco sys）

## 結論

兩邊是**不同產品**、不同 Prisma schema。  
**不能**把舊 Railway Postgres 直接掛到新專案，也**不要** `pg_dump`／整庫 restore。  
應使用 **選擇性 ETL**（讀舊庫 → 轉換 → 寫新庫），兩套獨立 `DATABASE_URL`。

---

## 產品差異（為何不能整庫搬）

| | SK11_finance | ridings2027 |
|--|--|--|
| 定位 | 公／私帳＋合約活動＋薪金 HR | 報價→訂單→項目→應收／Ledger→WA |
| 金錢 | `Record` + `PrivateRecord` + `CapitalPool` | `LedgerEntry` + `Receivable`／`Payment` |
| 主體 | `Category` hub 樹 | `Customer` + Entity Hub + `Project` |
| 密碼 | SHA-256 + `PWD_SALT` | bcrypt `passwordHash` |

---

## 建議映射（第一刀）

| 來源 | 目標 | 可行度 | 說明 |
|--|--|--|--|
| `User` | `User` | 部分 | email／姓名可搬；**密碼不可直接複製**，強制重設 |
| `Category` 主體節點 | `Entity` + Binding | 轉換 | 公司／人等 → Entity；分類樹寫入 `CompanyProfile` |
| `Record`（建議僅 APPROVED） | `LedgerEntry` | 可搬 | 重建 category 路徑；丟棄審批鏈／資金池 |
| `Contract` | `EntityContract` | 部分 | 需綁 Entity |
| `Activity` | `EntityTask` | 部分 | 公開活動優先 |
| `Document`／`Attachment` | `Attachment` | 部分 | 改掛 entity／ledger；注意 data URL 體積 |
| `WhatsAppBinding` | `WhatsAppTarget` | 可搬 | 電話白名單 |
| 私帳／薪金／資金池／循環帳 | — | **不搬** | 目標 v1 無對應模型 |

目標獨有、來源沒有的（報價／訂單／項目／應收流水線等）保持空，用新系統重新產生。

---

## 推薦策略（排序）

1. **選擇性 ETL + ID 對照表（推薦）**  
   一趟 Node／Prisma 腳本：`SOURCE_DATABASE_URL` 只讀、`TARGET_DATABASE_URL` 寫入空庫。可重跑、可審計。

2. **先上線空系統，歷史帳第二期再灌**  
   先遷用戶／Entity／WA；Ledger 暫留舊站只讀。風險最低。

3. **pg_dump／整庫 restore — 不建議**  
   表語意不同，會弄壞 deco schema。

---

## Railway 建好後的執行順序

1. 部署 ridings2027 + **全新** Postgres；`migrate deploy` + seed／ensure-admin。  
2. 準備雙連線（舊 SK11 URL 只讀、新 ridings URL）。  
3. 建立 `legacy_id → new_id` 對照（處理 `admin@` 衝突）。  
4. 匯入順序：Users（重設密碼）→ Entity／分類樹 → 核准公帳 → 合約／任務 → 附件 → WA Target。  
5. 驗收：登入、分類路徑、Ledger 抽樣、Entity 附件、WA 路由。  
6. 切換流量；舊站只讀保留一段時間核對。

---

## 你稍後執行前需決定

- 哪些 `Category` hub（COMPANY／PERSON／…）要變成 Entity  
- 公帳只遷 `APPROVED`，還是含其他狀態  
- 非 admin 用戶預設 `UserRole`（建議 `UPDATER` 或 `FINANCE`）  
- 附件是否全量搬（可能很大）還是先抽樣  

---

## 明確不搬

`PrivateRecord`、薪金／借支／`UserProfile` PII、`CapitalPool`、循環帳、Memo 串、WA 聊天紀錄、提醒信 log、把 Contact 目錄硬塞成銷售 `Customer`（除非你要 CRM 種子）。

---

## 成功標準（第一刀）

用戶能重設密碼登入；看得到 Entity；歷史公帳在 Ledger 且分類路徑合理；合約／附件可開；WA 綁定號碼可路由——**不**假裝薪金／私帳已進新系統。
