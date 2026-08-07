import { edgeId } from './graph';
import { autoLayout } from './layout';
import type { NewTemplate, SkillGraph, SkillNode } from './types';

type SeedNode = Omit<SkillNode, 'position'> & { position?: SkillNode['position'] };

function buildGraph(nodes: SeedNode[], links: [string, string][]): SkillGraph {
  return autoLayout({
    nodes: nodes.map((n) => ({ ...n, position: n.position ?? { x: 0, y: 0 } })),
    edges: links.map(([source, target]) => ({ id: edgeId(source, target), source, target })),
  });
}

const calisthenics = buildGraph(
  [
    { id: 'push-1', title: 'Liegestütz × 10', emoji: '💪', xp: 100, description: 'Saubere Liegestütze am Boden.', criteria: 'Brust berührt fast den Boden, Körper bleibt eine Linie, 10 Wdh. ohne Pause.' },
    { id: 'push-2', title: 'Diamant-Liegestütz × 8', emoji: '💎', xp: 150, description: 'Enge Handstellung, mehr Trizeps.', criteria: 'Daumen und Zeigefinger bilden ein Dreieck, 8 saubere Wdh.' },
    { id: 'push-3', title: 'Pike Push-up × 8', emoji: '🔺', xp: 200, description: 'Der Einstieg ins vertikale Drücken.', criteria: 'Hüfte hoch, Kopf berührt den Boden zwischen den Händen, 8 Wdh.' },
    { id: 'push-4', title: 'Handstand Push-up an der Wand × 3', emoji: '🙃', xp: 350, description: 'Vertikales Drücken mit vollem Körpergewicht.', criteria: '3 Wdh. mit Kopfkontakt zum Boden, kontrolliert hoch und runter.' },

    { id: 'pull-1', title: 'Australian Pull-up × 10', emoji: '🪝', xp: 100, description: 'Ziehen in der Schräglage.', criteria: 'Brust berührt die Stange, Körper bleibt gestreckt, 10 Wdh.' },
    { id: 'pull-2', title: 'Klimmzug × 5', emoji: '🧗', xp: 200, description: 'Der Klassiker.', criteria: '5 Wdh. aus dem vollen Hang, Kinn über der Stange, kein Schwung.' },
    { id: 'pull-3', title: 'Klimmzug × 12', emoji: '🔥', xp: 300, description: 'Volumen an der Stange.', criteria: '12 Wdh. am Stück, sauber und ohne Kipping.' },
    { id: 'pull-4', title: 'Muscle-up', emoji: '🚀', xp: 500, description: 'Vom Hang über die Stange.', criteria: '1 sauberer Muscle-up, kontrollierter Übergang, kein Kipping.' },

    { id: 'fl-1', title: 'Tuck Front Lever 10s', emoji: '🪁', xp: 250, description: 'Front Lever gehockt.', criteria: 'Rücken parallel zum Boden, Knie an der Brust, 10 s.' },
    { id: 'fl-2', title: 'Advanced Tuck Front Lever 10s', emoji: '🌗', xp: 350, description: 'Offener Hüftwinkel.', criteria: 'Hüfte gestreckt auf Schulterhöhe, Knie 90°, 10 s.' },
    { id: 'fl-3', title: 'Front Lever 5s', emoji: '🏆', xp: 600, description: 'Voller Front Lever.', criteria: 'Komplett gestreckter Körper waagerecht, 5 s.' },

    { id: 'core-1', title: 'Plank 60s', emoji: '🧱', xp: 80, description: 'Rumpfspannung halten.', criteria: '60 s ohne durchhängende Hüfte.' },
    { id: 'hs-1', title: 'Wandhandstand 30s', emoji: '🧗‍♂️', xp: 150, description: 'Handstand mit Wandkontakt.', criteria: '30 s, Bauch zur Wand, gestreckte Linie.' },
    { id: 'hs-2', title: 'Handstand 10s frei', emoji: '🤸', xp: 400, description: 'Freier Handstand.', criteria: '10 s frei gehalten, ohne Wand, ohne Ausfallschritt.' },
    { id: 'hs-3', title: 'Handstand Walk 5m', emoji: '🚶', xp: 550, description: 'Laufen auf den Händen.', criteria: '5 m am Stück, ohne Abbruch.' },
    { id: 'lsit-1', title: 'L-Sit 10s', emoji: '📐', xp: 200, description: 'Beine waagerecht im Stütz.', criteria: 'Beine gestreckt auf Hüfthöhe, 10 s.' },
    { id: 'lsit-2', title: 'V-Sit 5s', emoji: '✌️', xp: 450, description: 'Beine über Hüfthöhe.', criteria: 'Füße über Schulterhöhe, 5 s.' },

    { id: 'legs-1', title: 'Kniebeuge × 20', emoji: '🦵', xp: 80, description: 'Tiefe Kniebeuge mit Körpergewicht.', criteria: '20 Wdh., Oberschenkel unter parallel, Fersen bleiben unten.' },
    { id: 'legs-2', title: 'Pistol Squat × 3', emoji: '🎯', xp: 250, description: 'Einbeinige Kniebeuge.', criteria: '3 Wdh. pro Bein, freies Bein bleibt gestreckt.' },
    { id: 'legs-3', title: 'Pistol Squat × 8', emoji: '⚡', xp: 400, description: 'Einbeinig mit Volumen.', criteria: '8 saubere Wdh. pro Bein.' },
  ],
  [
    ['push-1', 'push-2'],
    ['push-2', 'push-3'],
    ['push-3', 'push-4'],
    ['pull-1', 'pull-2'],
    ['pull-2', 'pull-3'],
    ['pull-3', 'pull-4'],
    ['pull-2', 'fl-1'],
    ['fl-1', 'fl-2'],
    ['fl-2', 'fl-3'],
    ['core-1', 'hs-1'],
    ['hs-1', 'hs-2'],
    ['push-3', 'hs-2'],
    ['hs-2', 'hs-3'],
    ['hs-2', 'push-4'],
    ['core-1', 'lsit-1'],
    ['lsit-1', 'lsit-2'],
    ['legs-1', 'legs-2'],
    ['legs-2', 'legs-3'],
  ],
);

const handstand = buildGraph(
  [
    { id: 'h-1', title: 'Wrist Prep + Plank 60s', emoji: '🖐️', xp: 80, description: 'Handgelenke vorbereiten, Rumpf stabilisieren.', criteria: 'Komplettes Wrist-Warm-up plus 60 s Plank.' },
    { id: 'h-2', title: 'Hollow Body Hold 45s', emoji: '🌙', xp: 120, description: 'Die Grundspannung des Handstands.', criteria: '45 s, unterer Rücken bleibt am Boden.' },
    { id: 'h-3', title: 'Wandhandstand (Bauch zur Wand) 60s', emoji: '🧱', xp: 180, description: 'Linie an der Wand aufbauen.', criteria: '60 s, Schultern über den Händen, Rippen geschlossen.' },
    { id: 'h-4', title: 'Kick-up mit Kontrolle', emoji: '🦶', xp: 220, description: 'Kontrolliert in den Handstand kommen.', criteria: '5 × in Folge in die Balance kicken, ohne Überkippen.' },
    { id: 'h-5', title: 'Handstand 10s frei', emoji: '🤸', xp: 400, description: 'Frei balancieren.', criteria: '10 s ohne Stütze, korrigiert nur über die Finger.' },
    { id: 'h-6', title: 'Handstand 30s frei', emoji: '⏱️', xp: 550, description: 'Ausdauer im Handstand.', criteria: '30 s frei gehalten.' },
    { id: 'h-7', title: 'Handstand Walk 10m', emoji: '🚶', xp: 600, description: 'Fortbewegung auf den Händen.', criteria: '10 m am Stück.' },
    { id: 'h-8', title: 'Press to Handstand', emoji: '👑', xp: 800, description: 'Ohne Schwung in den Handstand drücken.', criteria: 'Aus dem Stand oder Straddle ohne Sprung hochdrücken.' },
  ],
  [
    ['h-1', 'h-2'],
    ['h-2', 'h-3'],
    ['h-3', 'h-4'],
    ['h-4', 'h-5'],
    ['h-5', 'h-6'],
    ['h-5', 'h-7'],
    ['h-6', 'h-8'],
  ],
);

const running = buildGraph(
  [
    { id: 'r-1', title: '20 Minuten am Stück laufen', emoji: '👟', xp: 100, description: 'Locker durchlaufen ohne Gehpause.', criteria: '20 min ohne Gehpause, Sprechen möglich.' },
    { id: 'r-2', title: '5 km unter 35 min', emoji: '🥉', xp: 180, description: 'Erste feste Distanz.', criteria: 'GPS-Track oder Coach vor Ort.' },
    { id: 'r-3', title: '5 km unter 25 min', emoji: '🥈', xp: 320, description: 'Tempo aufbauen.', criteria: 'GPS-Track, keine Gehpause.' },
    { id: 'r-4', title: '10 km am Stück', emoji: '🏅', xp: 300, description: 'Distanz verdoppeln.', criteria: '10 km ohne Gehpause.' },
    { id: 'r-5', title: 'Halbmarathon', emoji: '🎖️', xp: 700, description: '21,1 km.', criteria: 'Wettkampf oder dokumentierter Lauf.' },
    { id: 'm-1', title: 'Beweglichkeit: Zehen berühren', emoji: '🧘', xp: 80, description: 'Hamstrings mobilisieren.', criteria: 'Gestreckte Beine, Fingerspitzen am Boden, 10 s.' },
    { id: 'm-2', title: 'Tiefe Hocke 2 min', emoji: '🪑', xp: 120, description: 'Hüft- und Sprunggelenksmobilität.', criteria: '2 min in der tiefen Hocke, Fersen am Boden.' },
  ],
  [
    ['r-1', 'r-2'],
    ['r-2', 'r-3'],
    ['r-2', 'r-4'],
    ['r-4', 'r-5'],
    ['r-3', 'r-5'],
    ['m-1', 'm-2'],
  ],
);

export const seedTemplates: NewTemplate[] = [
  {
    name: 'Calisthenics Grundlagen',
    description: 'Vier Startpunkte (Drücken, Ziehen, Rumpf, Beine) mit Verzweigungen bis Muscle-up und Front Lever.',
    graph: calisthenics,
  },
  {
    name: 'Handstand Roadmap',
    description: 'Linearer Weg von der Wandposition bis zum Press to Handstand.',
    graph: handstand,
  },
  {
    name: 'Laufen & Mobilität',
    description: 'Ausdaueraufbau von 20 Minuten bis Halbmarathon, plus Mobilitäts-Ast.',
    graph: running,
  },
];
