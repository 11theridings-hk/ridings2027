# Provenance / sync

| Field | Value |
|-------|--------|
| Upstream | https://github.com/deco-pro1234/sys2027 |
| Synced to | `7d21271` (contacts + personal modules / storefront #138–#139; search quote lines + all records; entity preview / report cols / audit CJK; prior: `9912359` global fuzzy search #136 / WA P11) |
| Owned copy | https://github.com/11theridings-hk/ridings2027 |

## Local deltas vs upstream

- Package name `ridings2027`; README ownership note.
- User-facing brand **SK-11+** (metadata incl. `appleWebApp.title`, nav/login, print footers); icon `public/brand/sk11-plus-icon.jpg` + `src/app/{favicon.ico,icon.png,apple-icon.png}` — not upstream `deco sys`.
- Live branding: **SK-11+** only on Ridings’ own Railway host. Upstream live [`sys2027.up.railway.app`](https://sys2027.up.railway.app) always shows **deco sys** — do not treat that URL as this product.
- `docs/PORT_FINDINGS_REPORT.md` — port/security findings for both sides.
- `docs/DATA_MIGRATION_FROM_SK11.md` — SK11 ETL notes (Ridings-only).
- `docs/reference/*.pdf` omitted (link in `docs/reference/README.md`).
- PDF.js worker loads from jsDelivr instead of vendored `public/vendor/pdf.worker.min.mjs` (Cursor secret-scan).

To resync later:

```bash
git fetch upstream
git checkout -b cursor/sync-upstream-xxxx
git checkout upstream/main -- .
# re-apply deltas above, then PR
```
