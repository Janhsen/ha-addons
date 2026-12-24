# MCP Memory Service

Self-hosted long-term memory for Claude, ChatGPT and other MCP clients. It packages the official image of
[doobidoo/mcp-memory-service](https://github.com/doobidoo/mcp-memory-service) (Apache-2.0) at a pinned version.

- **Semantic search:** local embeddings (German and English by default), no external API.
- **Your data stays with you:** SQLite in the app data, part of Home Assistant backups.
- **Protected:** OAuth is mandatory, anonymous access is off.
- **Dashboard:** in the sidebar, behind the Home Assistant login.

## Quick start

1. Set `api_key` (at least 24 characters) and `public_url` (HTTPS address of your tunnel, without `/mcp`).
2. Allow only `/mcp`, `/oauth/*` and `/.well-known/*` through the tunnel.
3. Start the app, add `https://<your-domain>/mcp` as a connector and enter the key on the approval page.

Options, tunnel, backups and updates: [DOCS.md](https://github.com/Janhsen/ha-addons/blob/main/mcp-memory-service/DOCS.md).
