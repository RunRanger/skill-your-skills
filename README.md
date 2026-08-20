# Skill your Skills

Sportliche Skill-Trees mit Coach-Bestätigung und ordentlich Gamification.
React + TypeScript + MUI im Frontend, Firebase (Firestore) als Backend.

## Zwei Ansichten

**Athlet** — `/a/:id`, kein Login. Die Dokument-ID in der URL ist der Zugang:
genauso zufällig wie ein eigener Token, spart aber beim Aufrufen die Abfrage —
ein direkter Lesezugriff genügt. Ältere Links mit Token bleiben gültig.
Oben Profil, XP-Balken und Level-Badge, darunter der Skill-Tree mit mehreren
Startpunkten und Verzweigungen. Klick auf einen Skill öffnet ein Menü, aus dem
heraus der Coach um Bestätigung gebeten wird.

Über dem Baum sitzt das **Banner**, das mit dem Level wächst: rund alle ein bis
drei Level kommt eins dazu, später werden die Abstände größer. Wer nichts
auswählt, bekommt automatisch das beste freigeschaltete — man kann aber jederzeit
auf ein früheres zurückwechseln. Der **Avatar** wird aus 72 Teilen selbst gebaut (Hautton, Gesicht, Haare,
Kleidung, Kopf, Zubehör, Hintergrund). Frisuren sind von Anfang an breit
gestreut — Lang, Pferdeschwanz, Zöpfe, Bob, Locken und Kurz gibt es ab Level 1.
Ausrüstung wird mit steigendem Level abgefahrener: Cyber-Visor, Hörner,
Heldenmaske, Umhang, Blitze, Flammenaura, Jetpack, Flügel, Energieaura bis hin
zu Drachenschwingen und Kristallkrone. Gesperrte Teile sind
sichtbar, damit klar ist, worauf sich das Trainieren lohnt. Die **Rangliste**
zeigt die besten Athleten des Teams mit Avatar und Banner; wer nicht unter die
angezeigten Plätze kommt, sieht seinen eigenen Rang darunter angehängt.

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
- *Athleten*: anlegen (optional mit Template als Erst-Entwurf), Link kopieren, Baum bearbeiten, Bestätigungen zurücknehmen; per *Massenimport* auch viele auf einmal — Namen aus Excel oder Google Sheets in ein Textfeld einfügen, eine Zeile pro Athlet
- *Templates*: Skill-Tree-Vorlagen anlegen, bearbeiten, duplizieren, löschen
- *Einstellungen*: wie viele Plätze die Rangliste zeigt, und ab welchem Level es welches Banner und welches Avatarteil gibt

**Drucken** — in beiden Editoren führt *Drucken* auf einen eigenen Bogen
(`/druck/template/:id` bzw. `/druck/athlet/:token`, öffnet sich im neuen Tab):
der Baum als Diagramm, eine Zeile je Skill mit Kästchen zum Abhaken. Beim
Athleten sind die bestätigten Skills schon abgehakt, die offenen hakt der Coach
in der Halle von Hand ab. Ziel ist ein Blatt A4 hoch; ein Schalter in der
Vorschau nimmt die Kriterien dazu, wenn der Platz reicht.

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
  features/print/        Druckbogen: Baum als SVG, Seitenaufteilung
```

### Datenmodell

`templates` und `athletes` speichern den Skill-Tree als JSON-String (`nodes`,
`edges`) in einem Feld — ein Baum wird immer als Ganzes geladen und gespeichert.
Der Fortschritt eines Athleten steht in `completed` (Skill-ID → Zeitstempel),
offene Anfragen liegen in `requests`.

**Athleten-Link**: Der URL-Teil ist die Dokument-ID. Beim Aufrufen wird zuerst
direkt gelesen; findet sich nichts, greift eine Abfrage über das alte
`token`-Feld, damit bereits verteilte Links weiter funktionieren. Der Nachteil
gegenüber einem eigenen Token: eine Dokument-ID lässt sich nicht wechseln, ein
einzelner Athleten-Link also nicht zurückziehen.

**Team-Trennung**: Jedes Team hat einen Token. Die Zuordnung Token → Team steht
in einer eigenen Sammlung `teamLinks`, in der der Token die Dokument-ID ist.
Damit kann ein Coach genau das Team nachschlagen, dessen Token er kennt, ohne
die Sammlung durchblättern zu dürfen — `list` ist dort wie bei `teams` dem
angemeldeten Admin vorbehalten.

**Freischalten**: Ein Skill ist offen, sobald alle direkten Vorgänger bestätigt
sind; Startpunkte sind immer offen.

**Level**: `XP_PER_LEVEL = 100` — je 100 XP ein Level, Level 1 sind 0–99 XP.
Damit zählt ein schwerer Skill mehr als drei leichte. Zwei Folgen daraus, die
die Feier abfangen muss: eine Bestätigung kann **mehrere Level auf einmal**
bringen (ein 800-XP-Skill sind acht), und sie kann **gar keins** bringen (80 XP
von null aus bleiben Level 1). Das Overlay zeigt im ersten Fall „n Level auf
einmal“, im zweiten die gewonnenen XP statt einer Levelzahl — und das
Header-Badge wird nur gesprengt, wenn sich wirklich etwas geändert hat.

Mit den mitgelieferten Templates ergibt das: Handstand-Roadmap 2950 XP →
Endlevel 30, Laufen & Mobilität 1800 XP → 19, Calisthenics 5660 XP → 57. Die
Freischalt-Level im Katalog reichen bis 30; wer den Calisthenics-Baum nutzt, hat
also etwa zur Hälfte alles freigeschaltet. Anpassen lässt sich das je Team unter
*Einstellungen*.

### Druckbogen

Der Bogen zeichnet den Baum als reines SVG statt über React Flow: eine `viewBox`
skaliert verlustfrei auf jede Blattgröße und braucht keine Transformationen, die
beim Drucken verrutschen. Text bricht SVG nicht selbst um, deshalb schätzt
`wrapText` die Zeilenlänge über die mittlere Zeichenbreite (rund die halbe
Schrifthöhe) und kürzt mit Auslassungszeichen.

**Eigenes Layout für Papier.** Die Anordnung vom Bildschirm wird bewusst nicht
übernommen: dort stehen die Reihen 198 Einheiten auseinander für 108 hohe
Kästchen, damit sich gut ziehen lässt — auf Papier ist das verschenkter Platz.
`compactLayout` berechnet die Ebenen neu (`ranksOf` aus `domain/layout.ts`,
geteilt mit dem Auto-Layout) und setzt sie eng: 40 hohe Kästchen, 22 Abstand.
Die Reihenfolge innerhalb einer Ebene bleibt die des Editors, sortiert nach der
gespeicherten x-Position — sonst sähe der Ausdruck aus wie ein fremder Baum.

**Ein Blatt, Hochformat bevorzugt.** Skaliert wird so, dass alles auf ein Blatt
passt, gedeckelt bei 16 pt Titelgröße, damit ein Baum mit drei Skills kein
Plakat wird. Hochformat gewinnt, solange es auf ein Blatt passt *und* lesbar
bleibt: ein breiter Baum wird hochkant zwar auch ein Blatt, dann aber in
Miniaturschrift — dafür lohnt der Wechsel ins Querformat. Fällt der Titel unter
7 pt, wird auf Blattbreite skaliert und in den Lücken zwischen zwei Reihen
geschnitten, damit nie ein Kästchen zerteilt wird.

### Avatare, Banner und Rangliste

Avatare sind gestapeltes SVG im Code (`components/avatar/avatarParts.tsx`), keine
Bilddateien: vektorbasiert, ohne Ladezeit, und ein neues Teil ist ein Eintrag in
einer Liste. Gezeichnet wird in fester Reihenfolge — erst alle `behind`-Ebenen
(Rückenhaar, Umhang, Flügel), dann Hintergrund, Haut, Kleidung, Gesicht, Haare,
Kopf, Zubehör.

Der Stil ist Comic/Anime, und das steckt in wenigen zentralen Entscheidungen:
`HEAD_PATH` gibt allen Teilen dieselbe Kopfform vor (hohe Stirn, schmales Kinn),
`animeEye()` baut jedes Auge aus Augapfel, Iris mit dunklerem unterem Rand,
gestreckter Pupille und zwei Glanzlichtern, und `INK` ist die durchgehende
Konturfarbe — ein warmes Dunkelbraun, weil reines Schwarz härter wirkt.
Schattiert wird flächig mit einer harten Kante (Cel-Shading) statt mit
Verläufen. Haare bestehen aus einer Rückenmasse, einem gezackten Pony und einer
helleren Glanzsträhne.

Die nötigen Level stehen als Standard im Katalog. Der Coach überschreibt sie je
Team, und gespeichert wird nur, was vom Standard abweicht (`Team.unlocks`, ein
JSON-Objekt `itemId -> Level`). Das hält die Daten klein und lässt neue Teile
später einfach dazukommen, ohne bestehende Teams anzufassen.

14 **Banner** sind animiert (wandernde Verläufe, Glanz, Blitze, Sternenfunkeln,
rotierendes Spektrum). Die Keyframes stehen global in `index.css`, damit der
Bannerkatalog reine Daten bleibt; `BannerSurface` setzt sie überall gleich ein.
Wer `prefers-reduced-motion` gesetzt hat, bekommt die Banner ruhig gestellt.

Die Rangliste sortiert nach XP, nicht nach Anzahl Skills — so zählt ein schwerer
Skill mehr als drei leichte. Gleichstand teilt sich den Platz (zwei Erste, dann
Platz 3).

**Rechte-Sonderfall**: Der Coach hat keinen Login, soll aber die Spielregeln
seines Teams einstellen. `firestore.rules` erlaubt deshalb ein Update ohne
Anmeldung, wenn es *ausschließlich* `leaderboardSize`, `unlocks` und `updatedAt`
betrifft — Name, Token und Farbe bleiben dem Admin vorbehalten, Anlegen und
Löschen ebenfalls.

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
