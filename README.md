# Skill your Skills

Sportliche Skill-Trees mit Coach-Bestätigung und ordentlich Gamification.
React + TypeScript + MUI im Frontend, Firebase (Firestore) als Backend.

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

**Coach** — `/coach/:token`, ohne Login. Jedes Team hat seinen eigenen geheimen
Link; der Admin schickt ihn dem zuständigen Coach. Es gibt bewusst **keine
Teamübersicht**: unter `/coach` steht nur „Kein Nutzer gefunden“, damit weder
Fremde noch andere Coaches eine Liste aller Teams vorfinden.

Ein Coach sieht ausschließlich sein Team — Anfragen-Inbox, Athletenliste und
Templates beziehen sich immer nur darauf. Athleten ohne Zuordnung landen im
Bereich `/coach/ohne-team`, damit sie nicht verschwinden; der ist nur aus dem
Admin-Bereich heraus verlinkt. Im Athleten-Editor lässt sich das Team per
Dropdown ändern — als Coach nur zwischen dem eigenen Team und „Ohne Team“, als
angemeldeter Admin zwischen allen.

- *Anfragen*: Inbox mit Live-Updates (Firestore `onSnapshot`), Bestätigen/Ablehnen mit Notiz
- *Athleten*: anlegen (optional mit Template als Erst-Entwurf), Link kopieren, Baum bearbeiten, Bestätigungen zurücknehmen
- *Templates*: Skill-Tree-Vorlagen anlegen, bearbeiten, duplizieren, löschen

Jeder Baum ist frei editierbar: Skills anlegen, per Drag verbinden, Auto-Layout,
und über „Aus Template übernehmen“ ganze Bäume, einzelne Äste oder frei gewählte
Skills aus beliebigen Templates dazuholen und neu kombinieren.

**Admin** — `/admin`, der einzige Bereich mit echter Anmeldung. Hier werden
Teams angelegt, bearbeitet und gelöscht, und hier steht der Coach-Link jedes
Teams zum Kopieren. Beim Löschen bleiben die Athleten erhalten und rutschen nach
`/coach/ohne-team`; der Coach-Link des Teams wird dabei ungültig.
Registrieren kann man sich nicht: Admin-Konten legt man in der Firebase Console
an, sonst könnte sich jeder selbst Schreibrechte ausstellen.

## Setup

```bash
npm install
```

In `.env` gehört die Web-App-Config des Firebase-Projekts. Firebase Console →
Projekteinstellungen → *Allgemein* → **Meine Apps** → Web-App anlegen; die
angezeigten Werte eintragen:

```
VITE_FIREBASE_API_KEY=…
VITE_FIREBASE_AUTH_DOMAIN=…
VITE_FIREBASE_PROJECT_ID=…
VITE_FIREBASE_STORAGE_BUCKET=…
VITE_FIREBASE_MESSAGING_SENDER_ID=…
VITE_FIREBASE_APP_ID=…
```

Firestore braucht kein Schema — Collections (`teams`, `templates`, `athletes`,
`requests`) und Felder entstehen beim ersten Schreiben von selbst. Von Hand
anzulegen sind nur die **Security Rules** und die **zusammengesetzten Indizes**
für die Abfragen, die filtern und sortieren zugleich:

```bash
npx firebase login && npx firebase deploy --only firestore
```

Das rollt `firestore.rules` und `firestore.indexes.json` aus (Konfiguration in
`firebase.json`). Wer die Firebase CLI nicht einrichten will, legt nur die
Indizes über einen Service-Account-Key an:

1. Firebase Console → Projekteinstellungen → **Dienstkonten** → *Neuen privaten Schlüssel generieren*
2. JSON ablegen und den Pfad in `.env` als `FIREBASE_SERVICE_ACCOUNT=./serviceAccountKey.json` eintragen

```bash
npm run setup:firebase
```

Das Skript ist idempotent — was es schon gibt, wird übersprungen. Die Rules
müssen in dem Fall von Hand in die Console kopiert werden. Die drei
Beispiel-Templates (Calisthenics, Handstand, Laufen) legt die App beim ersten
Start selbst an.

### Admin-Login einrichten

Teams werden unter `/admin` gepflegt — dafür braucht es einmalig ein Konto:

1. Firebase Console → **Authentication** → *Sign-in method* → Anbieter
   **E-Mail/Passwort** aktivieren
2. Reiter *Users* → **Nutzer hinzufügen** → E-Mail und Passwort vergeben

Fehlt Schritt 1, meldet das Anmeldeformular „Anmeldung per E-Mail und Passwort
ist im Firebase-Projekt nicht aktiviert“. Ein Passwort-Reset oder eine
Registrierung gibt es in der App bewusst nicht — beides läuft über die Console.

```bash
npm run dev
```

Ohne erreichbares Firebase läuft die App in einem localStorage-Fallback weiter
(sichtbar am Chip in der Kopfzeile) — praktisch zum Ausprobieren, aber die Daten
bleiben in diesem einen Browser. Weil Firestore fehlgeschlagene Anfragen still
weiter wiederholt, statt abzubrechen, schaltet der `BackendProvider` nach acht
Sekunden ohne Antwort selbst um; sonst bliebe die App im Ladezustand hängen.

## Skripte

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Dev-Server auf Port 5173 |
| `npm run build` | Typecheck + Produktions-Build |
| `npm run typecheck` | Nur TypeScript |
| `npm run setup:firebase` | Zusammengesetzte Firestore-Indizes anlegen |

Zum Testen auf dem Handy immer den Produktions-Build nehmen — der Dev-Server
rendert wegen StrictMode doppelt und liefert unminifizierten Code:

```bash
npm run build && npm run preview -- --host
```

Danach die angezeigte Netzwerk-Adresse (`http://192.168.x.x:4173`) am Handy öffnen.

## Aufbau

```
src/
  lib/firebase.ts        Firebase-App, Firestore- und Auth-Client, Collection-Namen
  auth/                  Anmeldestatus als Context (nur der Admin-Bereich nutzt ihn)
  domain/                Typen, Graph-Logik (Freischalten, Level), Auto-Layout, Seed-Templates
  data/                  Backend-Interface, Firestore-Backend (CRUD + onSnapshot), localStorage-Fallback
  components/tree/       React-Flow-Canvas, gemeinsam für Ansicht und Editor
  celebration/           Musikwiedergabe, Konfetti/Feuerwerk-Canvas, Level-Up-Overlay
  features/athlete/      Athletenansicht
  features/coach/        Coach-Bereich
  features/admin/        Anmeldung und Teamverwaltung
```

### Datenmodell

`templates` und `athletes` speichern den Skill-Tree als JSON-String (`nodes`,
`edges`) in einem Feld — ein Baum wird immer als Ganzes geladen und gespeichert.
Der Fortschritt eines Athleten steht in `completed` (Skill-ID → Zeitstempel),
offene Anfragen liegen in `requests`.

**Team-Trennung**: Jedes Team hat einen Token. Die Zuordnung Token → Team steht
in einer eigenen Sammlung `teamLinks`, in der der Token die Dokument-ID ist.
Damit kann ein Coach genau das Team nachschlagen, dessen Token er kennt, ohne
die Sammlung durchblättern zu dürfen — `list` ist dort wie bei `teams` dem
angemeldeten Admin vorbehalten.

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

- Login gibt es nur für `/admin`. Wer einen Coach-Link hat, kann im betroffenen Team alles bearbeiten; wer einen Athleten-Link hat, sieht dessen Baum. Beides ist Zugang per Wissen, nicht per Anmeldung — Links gehören entsprechend behandelt.
- Die Team-Trennung schützt die Coach-Links, nicht die Daten dahinter: `athletes`, `templates` und `requests` sind weiterhin für alle les- und schreibbar, weil der Coach-Bereich keine Anmeldung hat. Wer die Firestore-API direkt anspricht, kommt also an die Athleten aller Teams. Dagegen hilft nur, auch `/coach` hinter die Anmeldung zu hängen und die Rules nachzuziehen.
- Firestore kennt keine Unique-Constraints: dass Team- und Athleten-Tokens eindeutig sind, sichert allein ihre Zufälligkeit (12 Zeichen aus 32). Bei Team-Tokens fällt eine Kollision immerhin auf, weil der Token die Dokument-ID in `teamLinks` ist und ein zweites Anlegen den alten Verweis überschreiben würde.
- Jedes angemeldete Konto darf Teams schreiben — es gibt keine Rollen. Solange Konten nur über die Console entstehen, reicht das; wer feiner trennen will, braucht Custom Claims und eine Rules-Bedingung darauf.
- Browser blockieren Audio ohne Nutzerinteraktion. Die App entsperrt beim ersten Klick; klappt das nicht, erscheint im Overlay ein Button zum Abspielen. Lässt sich die MP3 gar nicht laden, springt ersatzweise ein Web-Audio-Synth mit dem Hauptthema ein.
- Der Service-Account-Key wird nur von `setup:firebase` gebraucht (Index-Verwaltung). Die App selbst arbeitet ausschließlich mit der öffentlichen Web-Config — die ist erwartungsgemäß im Client sichtbar, den Zugriff regeln die Security Rules.
