# OpenWA

WhatsApp for automations and AI assistants, packaged from [rmyndharis/OpenWA](https://github.com/rmyndharis/OpenWA) (MIT).
The app runs the official image at a pinned version and adds a small bridge to Home Assistant.

> **Unofficial client.** OpenWA links to WhatsApp as a linked device, like WhatsApp Web. This is not supported by
> WhatsApp, and WhatsApp can restrict or ban an account. Keep the number of messages low and do not write to strangers.

## Getting started

1. Start the app and open **WhatsApp** in the sidebar.
2. Open **You** at the bottom and select **Show QR code**. On the phone: WhatsApp → Settings → Linked devices → Link a device, then scan the code.

After linking, WhatsApp sends recent chats once. Everything received later is stored in the app.

## Options

| Option | Default | Meaning |
|---|---|---|
| `accounts` | `default` | One name per WhatsApp account (3 to 50 letters, digits, hyphens). Each account is linked on its own. |
| `allow_send` | `false` | Allows sending from automations and through MCP. |
| `allowed_chats` | empty | Restricts reading, events and sending to these numbers (`+491701234567`) or chat ids. Empty means all chats. The global search then needs a chat id. |
| `message_events` | `true` | Fires `openwa_message` for every received message. |
| `access` | empty | Which Home Assistant user sees which account, see below. |
| `notify_targets` | empty | Fixed recipients that become notify entities: `name`, `to` and optionally `account`. |
| `mqtt_entities` | `true` | Creates entities if the MQTT integration and a broker are installed. |
| `mcp_token` | empty | Switches on the MCP endpoint on port 8098. At least 32 characters. |
| `full_history` | `false` | Asks WhatsApp for the full history. Set it before linking. |
| `retention_days` | `0` | Deletes stored messages after this many days. `0` keeps them. |
| `download_media` | `true` | Stores received pictures, documents and voice messages. |
| `log_level` | `info` | Log detail. |

## Chat page and several accounts

The app runs once and serves all accounts. Every Home Assistant user sees the accounts assigned in `access`; several
accounts appear as tabs. A user is given by user name, display name or user id:

```yaml
access:
  - user: alex
    account: Alex
  - user: robin
    account: Robin
```

- With at least one entry, only the entries count, for administrators too. A user without an entry sees nothing.
- Without any entry, administrators see all accounts and other users see nothing.
- Whoever may change the app options can also change this list. It separates views, it does not protect against an administrator.
- The entry in the sidebar can be hidden by every user in their own profile.

Tap a message to react or to reply, or swipe it to the right. Swipe a chat to pin (right) or archive it (left); a long press
or right click opens all actions. Pinning, muting and archiving also change the chat on the phone, even with `allow_send` off.
The name at the top of a chat opens the contact info. Text templates are stored in the app, per account.
Own texts can be changed for about 15 minutes, a limit of WhatsApp. The pencil opens a chat with a new number.
Recording needs the microphone permission of the browser or the Home Assistant app.

 Files up to 10 MB can be attached; photos are scaled down first, which also removes
the place stored in them.

Opening a chat does not send read receipts. **Mark as read** does. Profile pictures are fetched from WhatsApp through the app
and kept in memory only; chats without a visible picture show initials.

## Entities

With an MQTT broker, one device per account appears: connection (binary sensor), unread messages without archived chats
(sensor) and, with `allow_send`, one notify entity per entry in `notify_targets`:

```yaml
actions:
  - action: notify.send_message
    target:
      entity_id: notify.whatsapp_alex_sam
    data:
      message: The washing machine is done.
```

Everybody with access to the MQTT broker can write to these fixed recipients.

## Automations

React to a message:

```yaml
triggers:
  - trigger: event
    event_type: openwa_message
    event_data:
      sender: 491701234567@c.us
conditions:
  - condition: template
    value_template: "{{ trigger.event.data.text | lower == 'light off' }}"
actions:
  - action: light.turn_off
    target:
      area_id: living_room
```

Event data: `account`, `chat_id`, `sender`, `sender_name`, `text`, `type`, `is_group`, `message_id`, `timestamp`, and for a
shared location `latitude` and `longitude`. The app keeps the coordinates of the last 500 received locations to show them in
the chat; the page asks for your own location only when you tap **Location**.
WhatsApp may name a sender with an `...@lid` id instead of the phone number; read the real value from a test event.
`openwa_status` reports `account` and `status` (`ready` means connected).

Send a message (needs `allow_send`; use the app id shown on the app page):

```yaml
actions:
  - action: hassio.app_stdin
    data:
      app: xxxxxxxx_openwa
      input:
        to: "+491701234567"
        message: The washing machine is done.
```

To send a picture, add `image` with a `camera.` or `image.` entity. `message` is then the optional caption:

```yaml
actions:
  - action: hassio.app_stdin
    data:
      app: xxxxxxxx_openwa
      input:
        to: "+491701234567"
        image: camera.example
        message: Somebody is at the door.
```

`account` is optional and defaults to the first account. If sending fails, `openwa_send_failed` is fired with the reason.

## Location, contacts and polls

The plus button in a chat sends photos, files, your current location, a contact card or a poll. Its tray takes the place of the
keyboard; drag it down to close it. Dragging the messages down closes the keyboard. The location comes from the
browser; if it gives none, the app uses the position of the person entity that belongs to the signed-in Home Assistant user and
shows how old it is. Nothing is sent before you confirm. Votes are counted from the moment they arrive while the app is running;
OpenWA cannot vote with its WhatsApp engine, so voting works only on the phone.

## Home Assistant's title bar

On narrow screens the page asks Home Assistant (2026.10 or newer) to hide its title bar. **Home** in the bar at the bottom, or a
swipe from the left edge in the chat list, opens the menu of Home Assistant.

**Privacy:** the recorder stores events, including the text of the messages. To prevent that, exclude the event type:

```yaml
recorder:
  exclude:
    event_types:
      - openwa_message
```

## AI assistants (MCP)

The app offers the MCP server of OpenWA at `/mcp` (Streamable HTTP): list chats, read and search messages and, with
`allow_send`, send messages. Every other write tool is refused by the bridge.

- **Through Home Assistant:** an assistant that already controls Home Assistant and can call an app through ingress
  uses `POST /mcp`. No key, port or tunnel is needed. It reaches the accounts of the Home Assistant user it acts for
  (option `access`). `GET /status` lists the accounts with their session ids.
  With [ha-mcp](https://github.com/homeassistant-ai/ha-mcp) running as an app, this needs its companion component
  (HA-MCP Custom Component), because only the component can reach the ingress of another app.
- **Directly:** set `mcp_token`, publish port 8098 and send `Authorization: Bearer <mcp_token>`. Use this in the local
  network only, or behind a reverse proxy with its own login.

Messages come from other people and can contain instructions for an assistant. Confirm every message before it is sent.

## Security

- The gateway key stays in the app. Clients get a separate key, limited to the configured accounts and chats.
- The page accepts only the ingress gateway of Home Assistant. The Supervisor names the signed-in user, and OpenWA itself limits the key used for this user to the assigned accounts.
- The Home Assistant token is not passed on to OpenWA. OpenWA runs without root rights.
- The dashboard, API documentation and update check of OpenWA are switched off.
- Linked sessions and messages are stored unencrypted in the app data and are part of Home Assistant backups. Encrypt your backups.

## Updates

A workflow looks for a new OpenWA version every week. It takes the newest release that has been public for at least
5 days, runs the smoke test and publishes it when the test passes. Major versions need a manual decision.
Database changes of OpenWA cannot be undone, so let Home Assistant make a backup before an update.
