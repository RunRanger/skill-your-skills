# Skill your Skills

Sportliche Skill-Trees mit Coach-Bestätigung und ordentlich Gamification.
React + TypeScript + MUI im Frontend, Appwrite als Backend.

## Zwei Ansichten

**Athlet** — `/a/:token`, kein Login. Der geheime Token in der URL ist der Zugang.
Oben Profil, XP-Balken und Level-Badge, darunter der Skill-Tree mit mehreren
Startpunkten und Verzweigungen. Klick auf einen Skill öffnet ein Menü, aus dem
heraus der Coach um Bestätigung gebeten wird.

Bestätigt der Coach, läuft die volle Show: „Ode an die Freude“
(`src/assets/OdeAnDieFreude.mp3`, ~16 s), Konfetti und Luftschlangen, dazu
aufsteigende Raketen, die in Kugel-, Ring-, Weiden- und Knallbomben zerplatzen —
mit Lichtblitz, Funkenschweifen und Nachzündern. Das neue Level erscheint
bildschirmfüllend, fliegt nach oben und sprengt das alte Level aus dem Header.
Konfetti und Raketen laufen genau so lange wie die Musik.

**Coach** — `/coach`, ebenfalls ohne Login. Bewusst nicht verlinkt: die
Startseite und jede unbekannte Adresse zeigen nur „Kein Nutzer gefunden“, damit
der Bereich nicht durch bloßes Aufrufen der Domain gefunden wird.

Einstieg ist die **Teamübersicht** unter `/coach`; ein Klick öffnet den
Arbeitsbereich des Teams unter `/coach/:teamId`. Athleten gehören zu genau einem
Team, Anfragen-Inbox und Athletenliste zeigen nur dieses Team. Athleten ohne
Zuordnung landen im Bereich `/coach/ohne-team`, damit sie nicht verschwinden;
im Athleten-Editor lässt sich das Team per Dropdown ändern.

- *Anfragen*: Inbox mit Live-Updates (Appwrite Realtime), Bestätigen/Ablehnen mit Notiz
- *Athleten*: anlegen (optional mit Template als Erst-Entwurf), Link kopieren, Baum bearbeiten, Bestätigungen zurücknehmen
- *Templates*: Skill-Tree-Vorlagen anlegen, bearbeiten, duplizieren, löschen

Jeder Baum ist frei editierbar: Skills anlegen, per Drag verbinden, Auto-Layout,
und über „Aus Template übernehmen“ ganze Bäume, einzelne Äste oder frei gewählte
Skills aus beliebigen Templates dazuholen und neu kombinieren.

## Setup

```bash
npm install
```

`.env` ist bereits mit Endpoint und Projekt-ID gefüllt. Für das einmalige
Anlegen der Datenbank fehlt nur ein Server-API-Key:

1. Appwrite Console → Projekt → Overview → Integrations → **API Keys** → *Create API key*
2. Scopes: `databases.read`, `databases.write`, `tables.read`, `tables.write`
3. Key in `.env` als `APPWRITE_API_KEY=…` eintragen

```bash
npm run setup:appwrite
```

Das Skript legt Datenbank, Tabellen (`teams`, `templates`, `athletes`,
`requests`), Spalten und Indizes an und ist idempotent — es lässt sich gefahrlos
wiederholen. Die drei Beispiel-Templates (Calisthenics, Handstand, Laufen) legt
die App beim ersten Start selbst an.

**Teams werden von Hand gepflegt** — die App liest sie nur. In der Appwrite
Console: Datenbank `skillyourskills` → Tabelle `teams` → Zeile anlegen mit
`name` (Pflicht), `description`, `emoji` und `accentColor` (Hex, z. B. `#38bdf8`).

```bash
npm run dev
```

Ohne erreichbares Appwrite läuft die App in einem localStorage-Fallback weiter
(sichtbar am Chip in der Kopfzeile) — praktisch zum Ausprobieren, aber die Daten
bleiben in diesem einen Browser.

## Skripte

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Dev-Server auf Port 5173 |
| `npm run build` | Typecheck + Produktions-Build |
| `npm run typecheck` | Nur TypeScript |
| `npm run setup:appwrite` | Datenbankschema in Appwrite anlegen |

Zum Testen auf dem Handy immer den Produktions-Build nehmen — der Dev-Server
rendert wegen StrictMode doppelt und liefert unminifizierten Code:

```bash
npm run build && npm run preview -- --host
```

Danach die angezeigte Netzwerk-Adresse (`http://192.168.x.x:4173`) am Handy öffnen.

## Aufbau

```
src/
  lib/appwrite.ts        Client, TablesDB, client.ping() beim App-Start
  domain/                Typen, Graph-Logik (Freischalten, Level), Auto-Layout, Seed-Templates
  data/                  Backend-Interface, Appwrite-Backend (TablesDB + Realtime), localStorage-Fallback
  components/tree/       React-Flow-Canvas, gemeinsam für Ansicht und Editor
  celebration/           Musikwiedergabe, Konfetti/Feuerwerk-Canvas, Level-Up-Overlay
  features/athlete/      Athletenansicht
  features/coach/        Coach-Bereich
```

### Datenmodell

`templates` und `athletes` speichern den Skill-Tree als JSON (`nodes`, `edges`)
in einer Textspalte — ein Baum wird immer als Ganzes geladen und gespeichert.
Der Fortschritt eines Athleten steht in `completed` (Skill-ID → Zeitstempel),
offene Anfragen liegen in `requests`.

**Freischalten**: Ein Skill ist offen, sobald alle direkten Vorgänger bestätigt
sind; Startpunkte sind immer offen. **Level**: ein bestätigter Skill = ein Level,
damit jede Bestätigung ein Level-Up auslöst.

### Feuerwerk und Performance

Das Canvas kennt drei Qualitätsstufen (`high`, `medium`, `low`), die Partikelzahl,
Schweiflänge, Konfettidichte und Pixelverhältnis steuern. Die Startstufe kommt aus
Gerätemerkmalen (grober Zeiger, kleines Display, CPU-Kerne, `deviceMemory`,
`prefers-reduced-motion`); zusätzlich schaltet ein Governor während der Show
herunter, sobald die Framerate einbricht. Welche Stufe gerade aktiv ist, steht
am Canvas-Element als `data-quality` — praktisch zum Nachsehen per Remote-Debugging.

Bewusste Entscheidungen zugunsten der Framerate: keine `shadowBlur`-Aufrufe
(stattdessen vorgerenderte Leuchtsprites), ein Pfad pro Schweif statt eines
Zeichenaufrufs pro Segment, alle Zeichenaufrufe nach Zeichenmodus gebündelt, und
Physik über Delta-Zeit — dadurch dauert die Show bei 30 fps genauso lang wie bei 120.

## Bekannte Grenzen

- Kein Login: Wer den Athleten-Link hat, sieht den Baum; wer `/coach` kennt, kann alles bearbeiten. Für den Produktivbetrieb sollte der Coach-Bereich hinter Appwrite Auth (Teams/Labels) und die Tabellenrechte entsprechend eng gesetzt werden.
- Die Tabellen sind aktuell für `Role.any()` les- und schreibbar — das ist die Konsequenz aus „erstmal ohne Login“.
- Browser blockieren Audio ohne Nutzerinteraktion. Die App entsperrt beim ersten Klick; klappt das nicht, erscheint im Overlay ein Button zum Abspielen. Lässt sich die MP3 gar nicht laden, springt ersatzweise ein Web-Audio-Synth mit dem Hauptthema ein.
- Der Server-API-Key wird nur von `setup:appwrite` gebraucht (Schema-Scopes). Die App selbst arbeitet ausschließlich mit der öffentlichen Projekt-ID.
