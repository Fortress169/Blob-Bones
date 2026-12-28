// Welten: jede hat Namen, Boss, eine Besonderheit (Regel in sim.js) und ein Relikt. x/y = Plattform auf der Karte in Prozent
import { GOALS } from './data.js';
// Je Reich zehn Welten und eine Karte. map = Bild in assets/sprites
export const REALMS = [{ name: 'Der alte Keller', map: 'map_1' }, { name: 'Königsküche', map: 'map_2' }], realmOf = n => Math.min(REALMS.length - 1, Math.floor((n - 1) / 10));
export const SLOTS = 3, STARS = [20, 35, 50];
export const WORLDS = [
  { x: 49.9, y: 94.9, name: 'Rattengang', boss: 'Ritter Rostig', rule: 'Keine Sonderregel. Hier lernst du alles kennen.', relic: 'Rostiger Helm', gain: '+2 Schatz-Leben' },
  { x: 69.5, y: 85.5, name: 'Fackelhalle', boss: 'Hauptmann Hüpf', rule: 'Goldene Helden kommen dreimal so oft.', relic: 'Ewige Fackel', gain: 'Goldene Helden kommen 50 % öfter' },
  { x: 30.3, y: 77.2, name: 'Knochenlager', boss: 'Die Doppelritter', rule: 'Zwei Bosse auf einmal, jeder halb so stark.', relic: 'Klapperwürfel', gain: '10 % Chance: Beschworene Monster haben ★★' },
  { x: 68.8, y: 67.7, name: 'Vergessene Zellen', boss: 'Wärter Schlüsselbund', rule: 'Alle 5 Wellen bricht ein ★★-Monster aus und hilft dir.', relic: 'Verbogener Schlüssel', gain: 'Zu Welle 1 bekommst du ein ★★-Monster' },
  { x: 30.2, y: 59.3, name: 'Weinkeller', boss: 'Baron Blubber', rule: 'Betrunkene Helden torkeln: mal schnell, mal langsam.', relic: 'Leere Flasche', gain: 'Falle lädt 20 % schneller' },
  { x: 69.7, y: 50.4, name: 'Pilzgarten', boss: 'Gärtner Heckenschere', rule: 'Zwei Pilze am Weg vergiften die Helden.', relic: 'Leuchtspore', gain: '+8 % Schaden' },
  { x: 32.2, y: 41.5, name: 'Waffenkammer', boss: 'Lady Lanze', rule: 'Ritter tragen Schilde, geben aber 40 % mehr Gold.', relic: 'Stumpfes Schwert', gain: '+15 % Schaden gegen Bosse' },
  { x: 70.1, y: 33.4, name: 'Spinnenschacht', boss: 'Sir Kreisch', rule: 'Zwei Spinnennetze bremsen die Helden.', relic: 'Seidenfaden', gain: 'Helden laufen 4 % langsamer' },
  { x: 32, y: 23.9, name: 'Brunnenstube', boss: 'Der nasse Prinz', rule: 'Jede 3. Welle spült Wasser die Helden zurück.', relic: 'Wunschmünze', gain: 'Truhen geben 25 % mehr Gold' },
  { x: 62.4, y: 16.8, name: 'Thronsaal', boss: 'König Eberhard', rule: 'Der Boss kommt mit einer Leibwache mit Schilden.', relic: 'Krone aus Blech', gain: '+12 % Gold in jeder Runde' },
  // Reich 2: Königsküche. Die Plätze gelten für das Kartenbild des Reichs
  { x: 32.9, y: 95, name: 'Speisekammer', boss: 'Koch Knurr', rule: 'Zwei Fettpfützen am Weg: Helden rutschen aus und bleiben kurz liegen.', relic: 'Mausezahn', gain: '+10 % Mana von Helden' },
  { x: 70.7, y: 86.6, name: 'Gemüsekeller', boss: 'Gräfin Rübe', rule: 'Alle 3 Wellen rollt ein Riesenkürbis den Weg entlang und überrollt die Helden.', relic: 'Kürbiskern', gain: '+20 Startmana' },
  { x: 32.9, y: 77.5, name: 'Backstube', boss: 'Frau Teigrolle', rule: 'Teig klebt am Boden: Helden sind 15 % langsamer, haben aber 25 % mehr Leben.', relic: 'Goldenes Brötchen', gain: 'Bosse geben doppelt so viel Gold' },
  { x: 70.7, y: 68.9, name: 'Käsehöhle', boss: 'Baron Gouda', rule: 'Käselaibe versperren den Eingang: Helden kommen immer zu dritt.', relic: 'Käsemesser', gain: '8 % Chance: Ein Angriff trifft doppelt so stark' },
  { x: 32.9, y: 59.8, name: 'Metzgerei', boss: 'Metzger Hackebeil', rule: 'Halb so viele Helden, aber doppelt so zäh. Dafür geben sie doppelte Beute.', relic: 'Wurstkette', gain: 'Monster greifen 6 % schneller an' },
  { x: 70.5, y: 50.9, name: 'Gewürzlager', boss: 'Baron Hatschi', rule: 'Pfeffer liegt in der Luft: Helden niesen und fliegen dabei ein Stück zurück.', relic: 'Pfefferkorn', gain: 'Die Falle macht 50 % mehr Schaden' },
  { x: 32.9, y: 41.5, name: 'Spülküche', boss: 'Spülmeister Schaum', rule: 'Jeder vierte Held steckt in einer Seifenblase. Sie platzt erst nach 3 Treffern.', relic: 'Putzschwamm', gain: 'Heiler heilen nur halb so viel' },
  { x: 70.5, y: 32.9, name: 'Eiskeller', boss: 'Sorbetta', rule: 'Glatteis: Helden sind 25 % schneller, aber Bremsen hält doppelt so lange.', relic: 'Eislöffel', gain: 'Bremsen hält 25 % länger' },
  { x: 32.9, y: 23.9, name: 'Suppenkessel', boss: 'Meister Löffel', rule: 'Alle 4 Wellen kocht der Kessel über und verbrüht alle Helden.', relic: 'Salzstreuer', gain: 'Mächte laden 10 % schneller' },
  { x: 62.3, y: 15.9, name: 'Festtafel', boss: 'Sternekoch Gustav', rule: 'Solange der Boss lebt, laufen seine Helfer 30 % schneller. Er gibt doppelte Splitter.', relic: 'Kochmütze', gain: '+10 % Schaden und +10 % Gold' },
];
// Drei Plätze für Relikte, weitere bringt das Monsterbuch
export const MORE = GOALS.book.steps.filter(r => r.slot).map(r => r.n), slots = meta => SLOTS + MORE.filter(n => meta.claimed?.['book-' + n]).length;
export const world = n => WORLDS[n - 1] || { name: 'Tiefer Fels', boss: 'Ritterkönig', rule: 'Hier hat noch niemand gegraben. Keine Sonderregel.' };
// Wer eine Welt geschafft hat, besitzt ihr Relikt
export const owned = meta => WORLDS.map((_, i) => i + 1).filter(n => n < Math.max(meta.depth, meta.top || 0));
export const stars = (meta, n) => STARS.filter(w => (meta.bests[n] || 0) >= w).length;
export function wear(meta, n) {
  const r = meta.relics; if (r.includes(n)) { meta.relics = r.filter(x => x !== n); return true; }
  if (r.length >= slots(meta) || !owned(meta).includes(n)) return false; r.push(n); return true;
}
