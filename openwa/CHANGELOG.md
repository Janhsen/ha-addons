# Änderungen

## 0.40.0-1

- Erste Version: OpenWA 0.40.0 als Home-Assistant-App, Original-Image unverändert.
- Seite in der Seitenleiste zum Koppeln per QR-Code, mehrere Konten möglich.
- MCP über Ingress (`/mcp`), optional zusätzlich auf Port 8098 mit eigenem Schlüssel.
- Ereignisse `openwa_message`, `openwa_status` und `openwa_send_failed` für Automationen.
- Senden aus Automationen über die Aktion `hassio.app_stdin`. Senden ist standardmäßig aus.
- Erlaubt sind nur Lese-Werkzeuge und, wenn eingeschaltet, das Senden. Gruppen, Kontakte und Löschen bleiben gesperrt.
