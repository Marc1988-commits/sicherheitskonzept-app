// Prüft Inhalt und Rechenlogik ohne Browser. Aufruf: node --test tests/kern.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import vm from 'node:vm';
import { inhaltLaden, bauen } from '../werkzeug/bauen.mjs';
const lies = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const INHALT = JSON.parse(JSON.stringify(await inhaltLaden()));
const ctx = vm.createContext({ INHALT, console });
vm.runInContext(lies('src/js/kern.js') + ';globalThis.K={leer,setze:c=>{cur=c},kapazitaet,toiletten,fristen,pruefErgebnis,widersprueche,zusammenfuehren,gefListe,planListe,nummern,aufloesen,vergleich,zahlVon,textVon,vermerke,rollen,FRAGEN,GEF,PLAN};', ctx);
const K = ctx.K, neu = o => { const c = { ...K.leer(), ...o }; K.setze(c); return c; }, rein = x => JSON.parse(JSON.stringify(x));
const z = (...c) => ({ c });

test('gebaute Dateien passen zu den Quellen', async () => { const b = await bauen(); assert.equal(lies('index.html'), b.html); assert.equal(lies('sw.js'), b.sw); });
test('Inhalt: Kennungen eindeutig, Verweise gültig', () => {
  const R = new Set(INHALT.ROLLEN.map(r => r.k)), A = new Set(INHALT.ANLAGEN.map(a => a.i)), F = K.FRAGEN, L = x => x === undefined ? [] : Array.isArray(x) ? x : [x];
  const alle = [...INHALT.KATALOG, INHALT.ABSCHLUSS].flatMap(k => k.q).filter(q => q.i); assert.equal(new Set(alle.map(q => q.i)).size, alle.length);
  for (const q of alle) for (const i of [...L(q.wenn), ...L(q.wenn2), ...L(q.ohne)]) assert.ok(i === 'immer' || F[i], q.i + ' -> ' + i);
  for (const q of alle.filter(q => q.t === 'baustein')) assert.ok(INHALT.BAUSTEINE[q.i], q.i);
  const G = INHALT.GRUPPEN.flatMap(g => g.e); assert.equal(new Set(G.map(e => e.i)).size, G.length);
  for (const e of G) { assert.ok(e.m.length, e.i); for (const i of L(e.wenn)) assert.ok(i === 'immer' || F[i], e.i + ' -> ' + i); }
  for (const p of INHALT.PLAENE) for (const [t, a, k] of p.s) { assert.ok(t); assert.ok(R.has(a), p.i + ' ' + a); if (k) assert.ok(R.has(k), p.i + ' ' + k); }
  for (const e of INHALT.ANFORDERUNGEN.flatMap(g => g.e)) { assert.ok(e.q.length, e.i + ' ohne Quelle'); for (const q of e.q) assert.ok(INHALT.QUELLEN[q.split(' ')[0]] || /^(DIN|DGUV|VDI|ISO)/.test(q), q); for (const i of [...(e.felder || []), ...(e.eins || [])]) assert.ok(F[i], i); for (const a of e.anlagen || []) assert.ok(A.has(a), a); }
});
test('Zahlen in deutscher Schreibweise', () => { assert.equal(K.zahlVon('1.250,5'), 1250.5); assert.equal(K.zahlVon('25.000'), 25000); assert.equal(K.zahlVon('1.2'), 1.2); assert.equal(K.zahlVon(''), null); assert.equal(K.zahlVon('8 (+ 2)'), 8); });
test('Kapazität: der kleinere Wert aus Fläche und Ausgängen zählt', () => {
  const c = neu(); c.a['ort.basis'] = Object.values(K.FRAGEN['ort.basis'].o)[0]; c.tb['ort.flaechen'] = [z('Platz', '2.000', '300', '2')]; c.tb['ort.ausgaenge'] = [z('Nord', '4,8', '', 'ja'), z('Süd', '2,4', '', 'ja'), z('Gasse', '1,1', '', 'ja'), z('Tor', '6', '', 'nein')];
  c.a['ort.basis'] = 'im Freien 600'; let k = K.kapazitaet(); assert.equal(k.flaeche, 3400); assert.equal(k.aus, 3600); assert.equal(k.max, 3400); assert.equal(k.ohneGroessten, 1200); assert.equal(k.nutzbar, 2);
  c.a['ort.basis'] = 'in Räumen 200'; k = K.kapazitaet(); assert.equal(k.aus, 1200); assert.equal(k.max, 1200);
  c.a['pub.gleichzeitig'] = '3000'; assert.ok(K.widersprueche().some(w => w.z === 'ort.rechner')); });
test('Toiletten nach MVStättVO § 12', () => { const c = neu(); const soll = n => { c.a['pub.gleichzeitig'] = n; return rein(K.toiletten().soll); };
  assert.deepEqual(soll('100').slice(0, 3), [3, 1, 2]); assert.deepEqual(soll('1.000').slice(0, 3), [14, 5, 10]); assert.deepEqual(soll('3000').slice(0, 3), [32, 11, 22]); });
test('Fristen aus dem Veranstaltungstag', () => { const c = neu(); c.a['ver.beginn'] = '2027-07-30'; const F = K.fristen(); assert.ok(F.length >= 4); assert.ok(F.every(f => f.d instanceof Date || typeof f.d.getTime === 'function')); assert.ok(F[0].d < new Date(2027, 6, 30)); });
test('Merkmale lösen Gefährdungen aus, eigene Beurteilung bleibt unverändert', () => { const c = neu(); const vorher = K.gefListe().length; c.a['pub.pit'] = true; c.a['pub.surfen'] = true; assert.ok(K.gefListe().length > vorher);
  c.m.eigeneGb = true; c.r.x1 = { eigen: true, on: true, x: 'Eigene', m: 'Maßnahme' }; assert.deepEqual(rein(K.gefListe().map(g => g.i)), ['x1']); });
test('Prüfliste: leeres Konzept ist nicht belegt, Ausnahme braucht Begründung', () => { const c = neu(); const p = K.pruefErgebnis(); assert.ok(p.ok < p.von / 2); const e = p.gruppen.flatMap(g => g.e).find(e => e.st === 'offen');
  c.p[e.i] = { na: true }; assert.equal(K.pruefErgebnis().ok, p.ok); c.p[e.i].txt = 'Grund'; assert.equal(K.pruefErgebnis().ok, p.ok + 1); });
test('Prüfvermerk verhindert „belegt“', () => { const c = neu(); c.a['ver.beschreibung'] = 'Text ⚠ PRÜFEN: Datum'; assert.equal(K.vermerke().length, 1); });
test('Zusammenführen übernimmt fremde und behält eigene Änderungen', () => { const b = K.leer(); b.a = { x: '1', y: '1' }; b.f = { VL: { name: 'A' } }; const m = rein(b), f = rein(b); m.a.x = 'meins'; f.a.y = 'fremd'; f.a.x = 'fremd'; f.f.VL.kontakt = '123'; m.f.VL.name = 'B';
  assert.equal(K.zusammenfuehren(m, b, f), 2); assert.deepEqual(m.a, { x: 'meins', y: 'fremd' }); assert.deepEqual(rein(m.f.VL), { name: 'B', kontakt: '123' }); });
test('Vergleich von Fassungen', () => { const c = neu(); c.a['ver.beschreibung'] = 'alt'; const a = rein(K.aufloesen()); c.a['ver.beschreibung'] = 'neu'; const V = K.vergleich(a, K.aufloesen()); assert.deepEqual(rein(V.map(v => [v.k, v.art])), [['a.ver.beschreibung', 'geändert']]); });
