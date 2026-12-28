# Änderungen

## 0.41.5-1

- Upstream auf 0.41.5 aktualisiert (automatisch, vom Smoke-Test geprüft).

## 0.40.0-10

- **Fehler behoben:** In der iPhone-App von Home Assistant war der Chat bei offener Tastatur fast leer, weil deren Höhe doppelt abgezogen wurde.
- **Fehler behoben:** Fenster und das Fach zum Senden lassen sich an jeder Stelle nach unten ziehen und schließen.
- Das Fach zum Senden ersetzt die Tastatur. Die Nachrichten nach unten ziehen schließt die Tastatur.

## 0.40.0-9

- **Fehler behoben:** Bei offener Tastatur verschwand die Kopfzeile des Chats, und unter der Eingabeleiste blieb eine Lücke. Der Chat nutzt jetzt genau den sichtbaren Bereich.
- Eingabeleiste in einer Zeile: Plus, Textfeld, Kamera und Mikrofon oder Senden als eigene Knöpfe.
- Eigene Sprechblasen in Blau auf Weiß, Grün lässt sich unter „Du“ wählen. Voreinstellung für den Hintergrund ist „Ohne“.
- Plus öffnet ein Fach mit Fotos, Kamera, Standort, Kontakt, Datei, Abstimmung und Vorlagen. Umfragen zeigen Antworten und die seitdem eingegangenen Stimmen; selbst abstimmen geht nur am Handy.
- Weicher Übergang unter der Kopfzeile, größere Bilder mit Knopf zum Weiterleiten.

## 0.40.0-8

- **Fehler behoben:** Die Titelleiste von Home Assistant kam nach einem App-Wechsel zurück, samt Leerraum darunter. Die Seite blendet sie jetzt immer wieder aus.
- Oberfläche an die gewohnte Handy-App angeglichen: Knopfzeile oben, Filter mit Zahl, Zeile „Archiviert“, Vorschau über zwei Zeilen mit Häkchen und Absender, „Gestern“ und Wochentage, Grün als Farbe, Uhrzeit und Zitat in der Sprechblase.
- Glas nach iOS 27: gleichmäßige Leiste oben, kein Verlauf unten, dunklere Kante, hellere Reflexe.
- Home, Chats und Du liegen in einer Leiste. „Du“ zeigt das eigene Profil und die Einstellungen als Karten.
- Foto aufnehmen und den Chat dafür wählen, alle Chats als gelesen markieren.
- Empfangene Standorte erscheinen mit Link zur Karten-App; `openwa_message` enthält dann `latitude` und `longitude`. Gilt für Nachrichten ab dieser Version.

## 0.40.0-7

- Alles rund um Anrufe wieder entfernt: Reiter, Liste, Hinweis, Anruf-Links, Entität und Ereignis. Telefonieren ist über OpenWA nicht möglich.

## 0.40.0-6

- Oberfläche in Liquid Glass nach Apples Richtlinien: Leisten, Menüs, Fenster und runde Knöpfe sind Glas und schweben über dem Inhalt, Sprechblasen und Listen bleiben deckend.
- **Fehler behoben:** Auf dem iPhone stand oben viel Leerraum und unten ein grauer Streifen.
- Auf schmalen Bildschirmen verschwindet die Titelleiste von Home Assistant (ab 2026.10). Der Haus-Knopf unten oder Wischen vom linken Rand öffnet das Menü von Home Assistant.
- Schwebende Leiste mit Anrufen, Chats und Einstellungen. Neue Symbole, Filter für Gruppen und Entwürfe.
- Eine gemeinsame Eingabeleiste mit Anhang, Kamera und Mikrofon. Beim Tippen auf dem Handy bekommt der Text die ganze Breite.
- Anrufe: eingehende Anrufe erscheinen auf der Seite, als Entität und als Ereignis `openwa_call` und lassen sich ablehnen, auch aus Automationen. Liste der Anrufe ab dieser Version. Anruf-Links erstellen.
- Im Chat suchen, Nachrichten löschen, eigene Wiedergabe für Sprachnachrichten mit Geschwindigkeit, Chat-Hintergründe.

## 0.40.0-5

- **Fehler behoben:** Eine Person erschien doppelt in der Chatliste, wenn WhatsApp sie zugleich unter der Nummer und unter einer internen Kennung führt. Auch die Zahl der ungelesenen Nachrichten stimmt damit.
- Oberfläche nach den Design-Regeln der App Garmin inReach Relay: schwebende Kopfzeile, Filter „Alle/Ungelesen“, Uhrzeit und Häkchen unter den Nachrichten, Linie „Neue Nachrichten“, Knopf zur neuesten Nachricht.
- Antippen einer Nachricht öffnet ein Menü mit Reaktionen, Antworten und Kopieren.
- Eigene Nachrichten erscheinen sofort. Abgelehnte lassen sich per Antippen wiederholen, unklare werden nie von selbst erneut gesendet.
- Entwürfe bleiben je Chat erhalten, solange die Seite offen ist.
- Wischen: Chat nach rechts anheften, nach links archivieren; Nachricht nach rechts antworten, nach links Uhrzeiten; vom linken Rand zurück. Langer Druck oder Rechtsklick auf einen Chat öffnet ein Menü.
- Kontaktinfo mit Bild, Nummer, Bildern aus dem Chat und Gruppenmitgliedern; anheften, stumm schalten und archivieren gilt auch auf dem Handy.
- Sprachnachrichten aufnehmen und Textvorlagen beim Schreiben.
- Neuer Chat mit einer Nummer, Nachrichten weiterleiten (bis zu 5 Chats), eigene Texte kurz nach dem Senden bearbeiten, Kontakte blockieren.
- Einstellungen: Kopplung, helle oder dunkle Farben, Schriftgröße, Textvorlagen.

## 0.40.0-4

- Bilder und Dateien bis 10 MB senden, auch aus der Zwischenablage. Fotos werden vorher verkleinert, dabei entfällt der gespeicherte Aufnahmeort.
- Auf Nachrichten antworten und mit Emoji reagieren: Nachricht antippen. Zitate und Reaktionen werden angezeigt.
- Automationen können mit `image` das aktuelle Bild einer Kamera- oder Bild-Entität senden.

## 0.40.0-3

- Neue Oberfläche im Stil einer Nachrichten-App: Sprechblasen, Zeitangaben nur bei Pausen (Antippen zeigt die genaue Uhrzeit), Status unter der letzten eigenen Nachricht, anklickbare Links, hell und dunkel.
- Profilbilder in der Chatliste und im Chat. Ohne Bild erscheinen die Anfangsbuchstaben.
- MCP-Schlüssel, ganzer Verlauf, Aufbewahrung, Medien und MQTT-Entitäten stehen jetzt direkt in der Konfiguration statt unter den optionalen Einstellungen.

## 0.40.0-2

- Chat-Ansicht in der Seitenleiste: Chatliste, Verlauf, Suche, Bilder und Sprachnachrichten, Senden (wenn erlaubt), als gelesen markieren.
- Neue Option `access`: legt fest, welcher Home-Assistant-Benutzer welches Konto sieht. Mehrere Konten erscheinen als Reiter. Ohne Einträge sehen nur Administratoren etwas.
- **Achtung:** Der Zugriff über MCP innerhalb von Home Assistant ist jetzt ebenfalls auf die Konten des angemeldeten Benutzers beschränkt.
- Entitäten über MQTT: Verbindung und ungelesene Nachrichten je Konto. Mit `notify_targets` entstehen Benachrichtigungs-Entitäten für feste Empfänger.
- Die Seite ist jetzt auch für Benutzer ohne Administratorrechte in der Seitenleiste sichtbar; ohne Zuordnung bleibt sie leer.
- Home Assistant lädt jetzt das fertige Image von GitHub (GHCR) und baut nicht mehr selbst.

## 0.40.0-1

- Erste Version: OpenWA 0.40.0 als Home-Assistant-App, Original-Image unverändert.
- Seite in der Seitenleiste zum Koppeln per QR-Code, mehrere Konten möglich.
- MCP über Ingress (`/mcp`), optional zusätzlich auf Port 8098 mit eigenem Schlüssel.
- Ereignisse `openwa_message`, `openwa_status` und `openwa_send_failed` für Automationen.
- Senden aus Automationen über die Aktion `hassio.app_stdin`. Senden ist standardmäßig aus.
- Erlaubt sind nur Lese-Werkzeuge und, wenn eingeschaltet, das Senden. Gruppen, Kontakte und Löschen bleiben gesperrt.
