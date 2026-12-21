# Änderungen

## 13.3.0-1

- mcp-memory-service 13.3.0 (vorher 12.7.0). Major-Update, von Hand freigegeben.
- Achtung, Upstream hat fünf Werkzeuge umbenannt, die alten Namen gibt es nicht mehr: `commit_session_legacy` heißt jetzt `memory_commit_session`, `get_bootstrap_profile` → `memory_bootstrap_profile`, `get_onboarding_guide` → `memory_onboarding_guide`, `get_quarantined_memories` → `memory_quarantine_list`, `unquarantine_memory` → `memory_quarantine_release`. Prompts und Freigabelisten, die alte Namen nennen, müssen angepasst werden. Gespeicherte Erinnerungen bleiben unverändert.
- Upstream-Sicherheitskorrekturen: Die OAuth-Anmeldeseite zeigt jetzt, wer anfragt, und vergibt bei offener Client-Registrierung höchstens `read write` statt `admin`; Schutz gegen DNS-Rebinding am `/mcp`-Endpunkt; Beispiel-API-Schlüssel aus der Upstream-Doku werden abgelehnt.
- Am Wrapper (Optionen, Proxy, Sicherheitsvorgaben) ändert sich nichts. Neuer Rauchtest: Anfragen mit dem öffentlichen Hostnamen (Tunnel) werden nicht von der Host-Prüfung abgewiesen.

## 12.7.0-3

- Dashboard ist in Home Assistant sichtbar: Upstream verbietet das Einbetten (`frame-ancestors 'none'`), der Ingress-Proxy erlaubt es jetzt für Home Assistant selbst (`'self'`). Der Proxy setzt nur noch `<base href>` und schreibt sonst nichts um.
- Plug and play: In der Konfiguration stehen nur noch API-Schlüssel und öffentliche Adresse. Alle anderen Einstellungen sind optional (unter „Nicht verwendete optionale Konfigurationsoptionen anzeigen“) und haben Standardwerte.

## 12.7.0-2

- Dashboard von mcp-memory-service in der Home-Assistant-Seitenleiste (Ingress, Eintrag „Memory“). Es läuft nur intern auf `127.0.0.1:8000`; ein kleiner Proxy passt die Pfade an und meldet sich mit dem API-Schlüssel an. Abschaltbar mit der Option `dashboard`.
- Neue Optionen: `consolidation` (automatische Konsolidierung), `nli` (Widerspruchserkennung), `bootstrap` (Bootstrap-Profile für Agenten) und `agent_id`. Alle sind standardmäßig aus bzw. leer.
- mDNS ist abgeschaltet, weil es im Container nichts bringt.

## 12.7.0-1

- Erste Version: mcp-memory-service 12.7.0 als Home-Assistant-App.
- OAuth ist Pflicht, anonymer Zugriff ist abgeschaltet, der Start bricht ohne ausreichend langen API-Schlüssel ab.
- OAuth-Signaturschlüssel, Erinnerungen und OAuth-Datenbank liegen in `/data` und sind Teil der Sicherung.
- Mehrsprachiges Embedding-Modell als Standard (Deutsch und Englisch).
