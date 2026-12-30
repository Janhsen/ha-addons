# Ferienhaus

Booking and house guide for one privately used holiday home. Family, relatives and guests open it on the phone like
an app, the owner runs it from Home Assistant. The user interface is German.

## What it does

| Area | For guests | For the admin |
|---|---|---|
| **Stay** | Ask for dates, see the answer, the price and the final bill | Confirm or decline, block dates, change dates and price |
| **Guide** | Pages, maps, recipes and checklists, also without a connection | Texts and pictures come from your own private repository |
| **Messages** | Write to the host, choose each notification | Reply, or prepare messages and release them by hand |
| **House** | Report damage or something that is missing | Tasks, supplies, expenses, documents and plans |
| **Access** | Passkey instead of a password, or a link per booking | Approve every account, send a new link, sign out all devices |

AI assistants can connect through MCP. They get their own permissions, every change is recorded and can be undone.
A demo link shows all roles with invented data.

## What you need

- Home Assistant OS or Supervised on **amd64**
- your own address with HTTPS that leads to the app, for example through a tunnel
- optional: a mailbox for e-mails, a GitHub repository for the content, S3 compatible storage for photos

## Good to know

- The app contains no content. Without your own data the pages stay empty.
- The data is stored on your Home Assistant host and is part of its backup.
- The image is prebuilt, nothing is built on your host.

Setup, all options, backup and help: [DOCS.md](https://github.com/Janhsen/ha-addons/blob/main/ferienhaus/DOCS.md).
Changes: [CHANGELOG.md](https://github.com/Janhsen/ha-addons/blob/main/ferienhaus/CHANGELOG.md).
