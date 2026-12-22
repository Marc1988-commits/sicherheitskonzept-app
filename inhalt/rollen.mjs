// Funktionen mit eigenen Kürzeln. pflicht: muss in jedem Konzept besetzt sein.
const r = (k, x, o = {}) => ({ k, x, ...o });
export const ROLLEN = [
  r('VER', 'Veranstalterin oder Veranstalter', { pflicht: 1 }), r('BET', 'Betreiberin oder Betreiber des Ortes'),
  r('VL', 'Veranstaltungsleitung', { pflicht: 1 }), r('VLV', 'Vertretung der Veranstaltungsleitung', { pflicht: 1 }),
  r('HAUS', 'Ausübung des Hausrechts'), r('PL', 'Produktions- oder Projektleitung'), r('SIBE', 'Sicherheitskoordination'),
  r('ODL', 'Leitung Ordnungsdienst', { wenn: 'zug.od' }), r('OD', 'Ordnungsdienst'),
  r('SANL', 'Leitung Sanitätsdienst', { wenn: 'med.sd' }), r('SAN', 'Sanitätsdienst'),
  r('TL', 'Technische Leitung, Verantwortliche für Veranstaltungstechnik'), r('TL2', 'Zweite verantwortliche Person für Veranstaltungstechnik'),
  r('BUE', 'Bühnenleitung'), r('STAT', 'Bühnen- und Zeltbau, Standsicherheit'), r('EFK', 'Verantwortliche Elektrofachkraft'),
  r('TON', 'Beschallung und Durchsageanlage'), r('LICHT', 'Beleuchtung'), r('SPR', 'Sicherheitsdurchsagen'), r('WET', 'Wetterbeobachtung'),
  r('KOG', 'Koordinierungsgruppe'), r('GAST', 'Leitung Gastronomie'), r('CREW', 'Verpflegung der Crew'), r('AWA', 'Anlaufstelle bei Belästigung und Diskriminierung'), r('KIND', 'Sammelstelle für Kinder'),
  r('PR', 'Presse und Krisenkommunikation'), r('DOK', 'Einsatzprotokoll'), r('DSB', 'Datenschutz und Videoüberwachung'),
  r('VERK', 'Verkehr und Parken'), r('OEPNV', 'Bus und Bahn'),
  r('POL', 'Polizei'), r('FW', 'Feuerwehr und Rettungsleitstelle'), r('BSW', 'Brandsicherheitswache', { wenn: 'ret.wache' }),
  r('ORD', 'Ordnungsamt'), r('BAU', 'Bauaufsicht'), r('STV', 'Straßenverkehrsbehörde'), r('GRUEN', 'Grünflächen und Umwelt'), r('KOM', 'Ansprechperson der Stadt oder Gemeinde'),
];
