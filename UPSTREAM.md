# Provenance / sync

| Field | Value |
|-------|--------|
| Upstream | https://github.com/deco-pro1234/sys2027 |
| Synced to | `8f8d9f4` (finance category edit mode #108 + custom sort #109; prior: collapse #107 / security #106 / Entity Hub E4–E6) |
| Owned copy | https://github.com/11theridings-hk/ridings2027 |

## Local deltas vs upstream

- Package name `ridings2027`; README ownership note.
- User-facing brand **SK-11+** (metadata, nav/login, print footers); icon `public/brand/sk11-plus-icon.jpg` + `src/app/{favicon.ico,icon.png,apple-icon.png}` — not upstream `deco sys`.
- `docs/PORT_FINDINGS_REPORT.md` — port/security findings for both sides.
- `docs/reference/*.pdf` omitted (link in `docs/reference/README.md`).
- PDF.js worker loads from jsDelivr instead of vendored `public/vendor/pdf.worker.min.mjs` (Cursor secret-scan).

To resync later:

```bash
git fetch upstream
git checkout -b cursor/sync-upstream-xxxx
git checkout upstream/main -- .
# re-apply deltas above, then PR
```
