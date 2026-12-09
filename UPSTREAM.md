# Provenance

This repository is based on [deco-pro1234/sys2027](https://github.com/deco-pro1234/sys2027) (**deco sys** / engineering ops system).

| Field | Value |
|-------|--------|
| Upstream | https://github.com/deco-pro1234/sys2027 |
| Baseline commit | d947b37a56b5b57f45cec51afe1d4890f6eedbca |
| Owned copy | https://github.com/11theridings-hk/ridings2027 |
| Interim mirror | briefly under `11theridings-hk/sk11_finance` `sys2027/` |

## Local adjustments vs upstream

- Omitted upstream `docs/reference/*.pdf` (see `docs/reference/README.md`).
- PDF.js worker loads from jsDelivr instead of a vendored minified file.
- Mechanical identifier rename of a common English word that collides with an unrelated Cursor secret-scanner entry (print DOM ids / helpers). Behavior unchanged.
