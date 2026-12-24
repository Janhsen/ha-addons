# OpenWA

WhatsApp for automations and AI assistants. It packages the official image of
[rmyndharis/OpenWA](https://github.com/rmyndharis/OpenWA) (MIT) at a pinned version and connects it to Home Assistant.

> **Unofficial client.** WhatsApp does not support this and can restrict or ban an account. Send few messages and do not write to strangers.

- **Chat page in the sidebar:** history, search, pictures, voice messages, replies, reactions, locations, contacts and polls.
- **Several accounts:** each Home Assistant user sees only the accounts assigned to them.
- **Automations:** an event for every received message, sending by action or notify entity.
- **AI assistants:** read and search chats through MCP.
- **Sending is off by default** for automations and assistants (`allow_send`).

## Quick start

1. Start the app and open **WhatsApp** in the sidebar.
2. Open **You** at the bottom and select **Show QR code**.
3. On the phone: WhatsApp → Settings → Linked devices → Link a device, then scan the code.

Options, examples and security: [DOCS.md](https://github.com/Janhsen/ha-addons/blob/main/openwa/DOCS.md).
