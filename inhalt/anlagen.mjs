export const ANLAGEN = [
  ['lageplan', 'Lageplan mit allen Flächen', 'Maßstab 1:200 bis 1:1000: Aufbauten, Ausgänge, Zufahrten, Hydranten, Unfallhilfsstellen, Treffpunkte'],
  ['rettung', 'Plan der Flucht- und Rettungswege'], ['umgebung', 'Übersichtsplan der Umgebung und Verkehr'], ['bos', 'Aufstellflächen für Einsatzkräfte'],
  ['kapazitaet', 'Kapazitätsberechnung mit Bemaßung'], ['aufbau', 'Aufbauplan, Prüfbücher und Standsicherheit'], ['toiletten', 'Plan der Toiletten und Wasserstellen'],
  ['staende', 'Liste der Stände und Betriebe'], ['programm', 'Programm- und Zeitplan'], ['organigramm', 'Organigramm'], ['erreichbar', 'Erreichbarkeitsliste'],
  ['ordnung', 'Konzept des Ordnungsdienstes'], ['sanitaet', 'Konzept des Sanitätsdienstes'], ['brandschutz', 'Brandschutz und Feuerwehrplan'], ['awareness', 'Awareness-Konzept'],
  ['barrierefrei', 'Konzept Barrierefreiheit'], ['schall', 'Schallprognose und Umwelt'], ['zufahrt', 'Zufahrtsschutz'], ['krise', 'Krisenkommunikation und Durchsagen'],
  ['versicherung', 'Nachweis der Haftpflichtversicherung'], ['genehmigung', 'Genehmigungen und Bescheide'],
].map(([i, x, h]) => ({ i, x, h }));
