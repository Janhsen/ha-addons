# Recorder DB MCP

Gives AI assistants **read-only** access to the recorder database of Home Assistant (PostgreSQL, for example the
TimescaleDB app) through the Model Context Protocol (MCP).

- **Ready-made tools:** daily values, comparison of several sensors, gaps, summaries, latest values, time per state and long-term statistics.
- **Free SQL:** one reading statement per query, with limits for time, rows and size.
- **Read-only by design:** read-only transactions, a database role with SELECT only and a secret endpoint path.
- **Honest results:** warnings for incomplete days, missing hours and unavailable values.

## Quick start

1. Create a read-only database role (SQL example in the documentation).
2. Enter the address in the option `db_url` and start the app.
3. Read the secret path from the log (shown in full only at the first start).
4. Publish the port through an HTTPS tunnel and add `https://<your-domain>/<secret>/mcp` as a connector.

Whoever knows the secret path can read everything the role can see. Treat it like a password.

Setup, options, tools and security: [DOCS.md](https://github.com/Janhsen/ha-addons/blob/main/recorder-db-mcp/DOCS.md) (German).
