# Ferienhaus

Booking and house guide for one private holiday home. The user interface is German. The app contains no content:
without your own data the pages stay empty.

## Setup

1. Enter the public address under `adresse`. A tunnel or proxy with HTTPS must point from there to port 8099 of the
   app, inside Home Assistant that is `http://<repository>-ferienhaus:8099`. Passkeys belong to this address.
2. Start the app. Without an e-mail service the admin sends login links by hand.
3. Open the app in the sidebar, enter your name and open the link shown there on the public address. The first
   passkey is created there. After that the sidebar opens the administration.
4. Create emergency codes in the settings and write them down on paper.
5. Add the app to the backups of Home Assistant.

## Options

| Option | Meaning |
|---|---|
| `name` | Name of the house in texts, on the home screen and in the passkey. |
| `adresse` | Public address with `https://`. Do not change it later, passkeys would stop working. |
| `email_absender` | Sender of e-mails. |
| `email_server` | Mail server (SMTP). |
| `email_port` | Port of the mail server, 465 by default. |
| `email_benutzer` | User name, if it differs from the sender. |
| `email_schluessel` | Password or key of the mail service. |
| `fotosicherung_adresse` | Address of an S3 compatible storage for a second copy of the photos. |
| `fotosicherung_kennung` | Access key ID of this storage. |
| `fotosicherung_schluessel` | Secret of this storage. |
| `inhalte_quelle` | GitHub repository that may send content, as `account/name`. |

## Sidebar

Only administrators of Home Assistant see the entry, and the administration opens only for the one connected
account. Steps that need a passkey continue on the public address.

## Backup

The app stops for a few seconds during a backup. After a restore it sends nothing until the admin confirms the
restored state. Everyone has to log in again.

Without a second storage photos are part of the Home Assistant backup, 200 MB at most. With a second storage the app
encrypts every photo before upload and fetches missing ones after a restore. The key is stored in the database of
the app and therefore in the Home Assistant backup.

Pictures for the gallery that are not released stay out of the backup. After a restore the admin uploads the same ZIP
file again, the choices made before are kept.

## Content

Texts, plans and pictures are sent by a separate GitHub repository (`inhalte_quelle`). The app accepts only its main
branch and needs no stored key for that. The administration can go back to one of the last ten versions.

## Access for people

- **Accounts:** the admin sends the link for registration, people fill in their name and the admin approves.
- **Guests without an account:** every booking has its own link. It ends after the stay.
- **Travelling companions:** the main guest passes on a link of its own. It opens this one stay, without the bill.
- **Manager:** an account can run bookings, messages, tasks and damage reports. It sees prices but cannot change
  them, and it cannot reach the settings of the app. A simple view with large tiles can be switched on for it.
- **Another device:** signed-in people add it themselves with a code from the settings.
- **Lost phone:** "Kein Zugang mehr?" on the login page tells the admin. The new link works once.

## If something does not work

| What you see | What helps |
|---|---|
| The app does not start | Look at the log. It names the option that does not fit. |
| "Fast fertig" in the sidebar | `adresse` is missing in the configuration. Enter it and restart the app. |
| Passkey is refused | Open the app under exactly the address from `adresse`. |
| No e-mails arrive | The log says which mail option is missing. Until then the admin sends links by hand. |
| Pages are empty | `inhalte_quelle` is not set, or the repository has not sent anything yet. |
