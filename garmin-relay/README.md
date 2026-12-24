# Garmin inReach Relay

Receives and sends Garmin Messenger (inReach) messages in Home Assistant.

> **Not an official Garmin integration.** Garmin can change or block the protocol at any time. Do not rely on it for safety-critical communication.

- **Entities through MQTT:** send message, message received, last message and connection. No YAML needed.
- **Messenger in the sidebar:** chats with delivery status, reactions, photos and voice messages, search and forwarding, positions and LiveTrack on a map.
- **Older LiveTracks:** loaded slowly in the background, as far as Garmin still has them.
- **Automations:** an event for every incoming message, sending by entity or HTTP.
- **Safety limits:** only allowed recipients, at most 160 characters and a limit of messages per hour.

## Quick start

1. Set the option `phone` to your Garmin Messenger number, for example `+491701234567`.
2. Start the app and open **Garmin inReach** in the sidebar.
3. Request the SMS code and enter it. This is needed only once.
4. Add a contact and tick **Allowed recipient**.

Setup, entities, examples and limits: [DOCS.md](https://github.com/Janhsen/ha-addons/blob/main/garmin-relay/DOCS.md).
