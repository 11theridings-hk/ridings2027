# Provenance / sync

| Field | Value |
|-------|--------|
| Upstream | https://github.com/deco-pro1234/sys2027 |
| Synced to | `6830096` (entity AR/AP FIFO settlement; `4d13c38` change contact on in-progress projects; prior: `a292e59` entity PDF originals intact; `9785849` due-urgency list colors) |
| Owned copy | https://github.com/11theridings-hk/ridings2027 |

## Local deltas vs upstream

- Package name `ridings2027`; README ownership note.
- User-facing brand **SK-11+** (metadata incl. `appleWebApp.title`, nav/login, print footers); icon `public/brand/sk11-plus-icon.jpg` + `src/app/{favicon.ico,icon.png,apple-icon.png}` — not upstream `deco sys`.
- Live branding: **SK-11+** only on Ridings’ own Railway host. Upstream live [`sys2027.up.railway.app`](https://sys2027.up.railway.app) always shows **deco sys** — do not treat that URL as this product.
- `APP_BASE_URL` + Gateway inbound = `https://sk11-2027.up.railway.app` (`/api/whatsapp/inbound`; optional alias `/api/webhooks/whatappbot`).
- `docs/PORT_FINDINGS_REPORT.md` — port/security findings for both sides.
- `docs/DATA_MIGRATION_FROM_SK11.md` — SK11 ETL notes (Ridings-only).
- `docs/reference/*.pdf` omitted (link in `docs/reference/README.md`).
- Entity settlement fixes: `payEntityPayables` rolls back overpayments inside the transaction; `EntityPayablePayForm` resets without `currentTarget`; `LedgerEntryForm` clears entity state after save; unlinked `應收收款` income is still accepted.
- PDF.js worker loads from jsDelivr instead of vendored `public/vendor/pdf.worker.min.mjs` (Cursor secret-scan).

To resync later:

```bash
git fetch upstream
git checkout -b cursor/sync-upstream-xxxx
git checkout upstream/main -- .
# re-apply deltas above, then PR
```
