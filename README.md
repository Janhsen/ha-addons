# Home Assistant Apps (Janhsen)

App (add-on) repository for Home Assistant.

[![Add repository to Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FJanhsen%2Fha-addons)

Use the button, or add this address by hand in the app store of Home Assistant (⋮ → Repositories):

```
https://github.com/Janhsen/ha-addons
```

## Apps

| | App | What it does |
|---|---|---|
| <img src="garmin-relay/icon.png" width="56" alt=""> | [**Garmin inReach Relay**](garmin-relay/DOCS.md) | Receives and sends Garmin Messenger (inReach) messages in Home Assistant. |
| <img src="recorder-db-mcp/icon.png" width="56" alt=""> | [**Recorder DB MCP**](recorder-db-mcp/README.md) | Read-only MCP server for the recorder database (PostgreSQL): history, statistics and SQL for AI assistants. |
| <img src="mcp-memory-service/icon.png" width="56" alt=""> | [**MCP Memory Service**](mcp-memory-service/README.md) | Self-hosted long-term memory for AI assistants, based on [doobidoo/mcp-memory-service](https://github.com/doobidoo/mcp-memory-service). |
| <img src="openwa/icon.png" width="56" alt=""> | [**OpenWA**](openwa/README.md) | WhatsApp for automations and AI assistants, based on [rmyndharis/OpenWA](https://github.com/rmyndharis/OpenWA). Unofficial WhatsApp client. |
| <img src="ferienhaus/icon.png" width="56" alt=""> | [**Ferienhaus**](ferienhaus/README.md) | Private guide and booking for a single holiday home (German user interface, contains no content). |

All apps are prebuilt for **amd64** and downloaded from the GitHub Container Registry; nothing is built on the
Home Assistant host. The installed version and the changes are shown on the page of each app.

## Dashboard card

- [**Fitness card**](fitness-card/README.md): custom card `custom:fitness-card` for Garmin sensors. It is a dashboard resource, not an app.

## About the files

- `recorder-db-mcp/`, `mcp-memory-service/` and `openwa/` hold the complete source of the app or wrapper. New upstream
  versions of the last two are picked up by a workflow after a waiting time and a smoke test.
- `garmin-relay/` and `fitness-card/` are written by the workflows of their source repositories. Do not edit them here.
- `ferienhaus/` is copied out of the published image by `ferienhaus-update.yml`. Do not edit it here.
- `artwork/` holds the icons as SVG; `python3 artwork/build.py` renders `icon.png` and `logo.png`.

Garmin and inReach are trademarks of Garmin, WhatsApp is a trademark of WhatsApp LLC. The apps are not affiliated with these companies.
