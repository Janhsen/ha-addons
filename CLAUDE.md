# Working rules for Claude – ha-addons

Public Home Assistant add-on store repository (`https://github.com/Janhsen/ha-addons`). Everything in this repository is public.

## Public-repo rule (always)
- Never write personal data into files, commits, issues or test data: no real names, no places or addresses, no employer, no phone numbers, e-mail addresses, IDs, secret paths or tokens. Use invented examples (Alex, Sam, `+491701234567`).
- Do not describe the owner's private setup (their automations, devices, family, work). Keep text technical.
- Before every push: run a search over the diff and the changed files for such terms and read the result.

## Layout
- `garmin-relay/`: add-on metadata only (`config.yaml`, `README.md`, `DOCS.md`, `CHANGELOG.md`, `translations/`). These files are written by the release workflow of the add-on's source repository. **Do not edit them here.**
- `recorder-db-mcp/`: full source of the Recorder DB MCP add-on (`server.py`, `Dockerfile`, `config.yaml`, `DOCS.md`, `CHANGELOG.md`, `translations/`, `tests/`).
- `mcp-memory-service/`: wrapper add-on around the official upstream image (`Dockerfile` with pinned version, `run.sh`, `ingress_proxy.py`, `config.yaml`, `DOCS.md`, `CHANGELOG.md`, `translations/`). Workflows: `mcp-memory-service.yml` (hadolint, shellcheck, smoke test, image build) and `mcp-memory-service-update.yml` (daily upstream check, newest release older than 5 days, no wait for security fixes, auto-merge of patch/minor after a green smoke test, issue for major).
- `openwa/`: wrapper add-on around the official OpenWA image (`Dockerfile` with pinned version, `bridge/`, `config.yaml`, `DOCS.md`, `CHANGELOG.md`, `translations/`, `tests/`). Workflows: `openwa.yml` (hadolint, unit tests, smoke test, image build) and `openwa-update.yml` (weekly, newest release older than 5 days, auto-merge after a green smoke test, issue for major).
- `ferienhaus/`: app metadata only. The image is built in the app's source repository and carries these files in `/app/store`; `ferienhaus-update.yml` copies them from the newest public image. **Do not edit them here.**
- `fitness-card/`: Lovelace custom card (`fitness-card.js`, loaded via jsDelivr with a fixed commit). Copied here by the workflow of the card's source repository. **Do not edit it here.**
- `.github/workflows/recorder-db-mcp.yml`: tests, `pip-audit`, `bandit`, `hadolint`, then the image build to `ghcr.io/janhsen/amd64-addon-recorder-db-mcp`.

## Recorder DB MCP
- Read-only by design: one SQL statement per query, read-only transaction, time/row/size limits, database role with SELECT only. Never add write access.
- Never log or repeat the secret endpoint path or the database URL.
- Change checklist: `server.py` and `requirements.txt` → raise `version` in `config.yaml` → `CHANGELOG.md` (German) → `DOCS.md` and `translations/` if options change.
- Tests: `python -m pytest recorder-db-mcp/tests -q` with `TEST_DB_URL` pointing at a PostgreSQL database and a read-only role (see the workflow for the exact setup). Also `pip-audit -r recorder-db-mcp/requirements.txt` and `bandit -q -r recorder-db-mcp/server.py -s B104,B105,B608`.
- Set the `image:` line in `config.yaml` only after the image exists on GHCR and the package is public. Home Assistant shows a new version only after the store is reloaded (check updates).
- Do not commit `__pycache__/` or `*.pyc` (covered by `.gitignore`).

## MCP Memory Service
- Wrapper only: never fork or patch upstream code. Everything is done through environment variables in `run.sh`, the ingress proxy and `config.yaml`. Use only environment variables documented upstream; do not invent names.
- Plug and play: `options:` in `config.yaml` holds only `api_key` and `public_url`. Every other setting is optional in `schema` (`?`) and has its default in `run.sh` (`opt NAME DEFAULT`). Keep `DOCS.md` (defaults) and `translations/` in step.
- Security safeguards (never weaken):
  - OAuth stays mandatory, `MCP_ALLOW_ANONYMOUS_ACCESS=false`, start fails without an `api_key` of at least 24 characters.
  - Only `/mcp`, `/oauth/*` and `/.well-known/*` are meant for the tunnel. The dashboard and REST API listen on `127.0.0.1:8000` only and are reached through ingress (`ingress_proxy.py` on 8099). Never publish 8000 or 8099 as a port.
  - The ingress proxy accepts only the ingress gateway (`172.30.32.2`) and loopback. It may only change `<base href>`, `Location` and `frame-ancestors` (to `'self'`); no other rewriting, so upstream CSP hashes stay valid.
  - Never log the API key, tokens or signing keys.
- Updates: `mcp-memory-service-update.yml` checks upstream every day and merges patch/minor releases to `main` on its own after a green smoke test; majors only open an "Upstream major release" issue. `.github/scripts/memory_update.py` picks the version: the newest release older than 5 days, or a fixed release without the wait when an upstream security advisory covers the current version (maintainer decision). Tests: `python3 -m unittest discover -s .github/tests`. Do not remove the wait for normal releases, the smoke test or the major gate. The weekly update check reports a stuck update.
- The smoke test runs the real image with only the required options and must keep checking: start fails without key, OAuth metadata, anonymous `/mcp` refused, wrong key refused, signing keys persist, dashboard through the proxy (base href, frame-ancestors), proxy refuses other clients, full tool list, an upgrade from the published image keeps stored memories. Add a check for every new feature.
- Version scheme `<upstream>-<n>`: raise `<n>` for wrapper changes, write the German `CHANGELOG.md` section first. Changes to this add-on go directly to `main` (maintainer decision). The image is built only after a green smoke test, so Home Assistant may already offer a version whose image does not exist yet: check the CI run before updating in Home Assistant, and fix a red run right away.

## OpenWA
- Wrapper only: never fork or patch upstream code. Settings go through environment variables documented upstream (`bridge/lib.mjs`).
- Security safeguards (never weaken): sending is off by default; clients may call only read tools and, with `allow_send`, the send tools (`allowedTools`); the admin key and the client key never leave the container and are never logged; the Supervisor token is not passed to the gateway; the ingress page accepts only `172.30.32.2` and loopback; port 2785 is never published.
- Per-user separation: `visibleAccounts` decides from the Supervisor headers (`X-Remote-User-*`), every request of the page and of `/mcp` through ingress uses a key limited to these accounts (`scopedKey`). Never use the admin key for a chat, search, media, send or MCP request; the chat list uses it only after the account check.
- MCP refuses upstream keys with `deniedPermissions`, so the tool filter lives in the bridge.
- Never log message texts or phone numbers.
- Local checks: `node --test openwa/tests/lib.test.mjs`; `node --test openwa/tests/bridge.test.mjs` (simulated gateway, needs an MQTT broker on port 1883); `tests/smoke.sh` runs inside the container (see the workflow).
- Version scheme `<upstream>-<n>` as for the MCP Memory Service.

## Icons and README
- Every app folder has `icon.png` (128x128), `logo.png` (250x100), `README.md` (short text shown on the app page in the store) and `DOCS.md` (full documentation). The root `README.md` lists every app.
- Every change that adds, removes or changes a function, option or tool updates the matching `README.md` and `DOCS.md` in the same commit. No version numbers in a README, they go stale.
- Icons: change the SVG in `artwork/` and run `python3 artwork/build.py`. Style: rounded tile with a bright colour gradient (one colour per app), white glyph; no black or dark backgrounds. The rendered `garmin-relay` files are also copied to its source repository. Never use third-party logos.
- `python3 artwork/check.py` (workflow `docs-check.yml`) fails when a file is missing, an option is not documented or the root README does not list the app.

## Workflow
- Docs in English. Exception: `CHANGELOG.md` files are German.
- Commit trailer: `Co-Authored-By` and the session link as required by the session.
- Ask the maintainer whether a change goes to a branch or directly to `main` (exception: `mcp-memory-service/` always goes to `main`).
- Local checks for `mcp-memory-service/`: `hadolint mcp-memory-service/Dockerfile` and `shellcheck mcp-memory-service/run.sh`.
- Tests must not create directories in the filesystem root; use a temporary directory.
