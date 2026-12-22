// Erfahrungswerte zu Musikrichtungen und Publikumsverhalten (eigene Auswertung, Studien und Presse siehe STUDIEN).
const g = (wenn, pub, mass) => ({ wenn, pub, mass });
export const GENRES = [
  g('ver.genre.rock', 'Gemischtes Alter, überwiegend Bier, mittleres Gedränge vor der Bühne. Bei härteren Acts Pogo und Crowdsurfing.', ['Graben mit eingewiesenem Personal', 'Gehörschutz kostenlos anbieten', 'Trinkwasser am Graben']),
  g('ver.genre.metal', 'Erfahrenes Publikum mit eigener Kultur im Pit und viel Crowdsurfing. In einer US-Studie etwa 99 Behandelte je 10.000, davon 20 % durch Crowdsurfing.', ['Eigenes Team für Crowdsurfer mit seitlichem Ausgang', 'Sanitätsdienst mit Erfahrung bei Verletzungen nah an der Bühne', 'Regeln für den Pit vorher bekannt machen']),
  g('ver.genre.rap', 'Oft junges Publikum mit starkem Drang nach vorn, Moshpits auf Ansage, teils Pyrotechnik. Bei Verspätung kann der Andrang kippen, siehe Astroworld 2021.', ['Wellenbrecher prüfen und Graben stark besetzen', 'Unterbrechung der Show mit dem Management vertraglich vereinbaren', 'Erhöhte Beobachtungsposten', 'Einlass gezielt auf Pyrotechnik kontrollieren']),
  g('ver.genre.pop', 'Breites Publikum mit Familien und Jugendlichen, viele ohne Festivalerfahrung.', ['Füllstand vor der Bühne steuern', 'Wasser und Schatten beim Warten', 'Treffpunkt und Armbänder für Kinder']),
  g('ver.genre.teen', 'Sehr junges Publikum, das oft stundenlang wartet. Kreislaufprobleme und Rennen beim Öffnen, viele abholende Eltern.', ['Wartebereich mit Wasser und Toiletten ab der ersten Ankunft', 'Einlass in kleinen Gruppen, nicht rennen lassen', 'Sanitätsdienst schon im Wartebereich', 'Treffpunkt für Eltern']),
  g('ver.genre.techno', 'Lange Dauer bis in die Nacht, höherer Anteil an Aufputschmitteln. Eine niederländische Studie zeigt die höchste Zahl an Behandelten aller Musikrichtungen.', ['Sanitätsdienst mit Erfahrung bei Vergiftungen', 'Kostenloses Wasser und Ruhebereich', 'Awareness-Team']),
  g('ver.genre.edm', 'Junges Publikum, Sprünge und hohe Dichte vor der Bühne, viele Effekte.', ['Graben und Wellenbrecher prüfen', 'Effekte vorab abnehmen', 'Wasser und Ruhebereich']),
  g('ver.genre.club', 'Lange Aufenthalte in der Nacht, Alkohol und teils Drogen.', ['Awareness-Team', 'Ruhebereich und Wasser', 'Tanzflächen trocken halten']),
  g('ver.genre.schlager', 'Gemischtes Alter, viel Alkohol. Hitze und Alkohol führen häufig zu Kreislaufproblemen, Streit eher am späten Abend.', ['Ausschank steuern, Wasser anbieten', 'Personal gegen Abend verstärken', 'Kein Glas']),
  g('ver.genre.volk', 'Gemischtes Alter im Zelt, Alkohol, Tanzen auf Bänken.', ['Füllstand im Zelt zählen', 'Gänge zwischen den Tischen freihalten', 'Stabile Bänke, Tanzen auf Tischen unterbinden']),
  g('ver.genre.klassik', 'Eher älteres Publikum auf Sitzplätzen. Notfälle sind meist Herz, Kreislauf und Stürze.', ['Defibrillator gut erreichbar', 'Stufen beleuchten', 'Räumung über Sitzreihen planen']),
  g('ver.genre.jazz', 'Ruhiges, eher älteres Publikum.', ['Gute Beleuchtung der Wege', 'Defibrillator bereithalten']),
  g('ver.genre.latin', 'Entspanntes, tanzendes Publikum, teils Cannabis.', ['Regel zu Cannabis in der Hausordnung', 'Wasser und Schatten']),
  g('ver.genre.kinder', 'Kinder mit Familien und Kinderwagen, früher Beginn.', ['Sammelstelle und Armbänder für Kinder', 'Abstellfläche für Kinderwagen', 'Pegel senken, Gehörschutz für Kinder']),
];
export const STUDIEN = [
  { titel: 'Milsten u. a. 2017: Verletzungen im Moshpit', url: 'https://pubmed.ncbi.nlm.nih.gov/28671060/' },
  { titel: 'van Dijken u. a. 2025: Musikrichtung und Zahl der Behandelten bei 518 Festivals', url: 'https://pubmed.ncbi.nlm.nih.gov/40145780/' },
  { titel: 'Gedränge beim Astroworld Festival 2021', url: 'https://en.wikipedia.org/wiki/Astroworld_Festival_crowd_crush' },
];
