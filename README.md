# Sicherheitskonzept-APP

Web-App für Sicherheitskonzepte und Gefährdungsbeurteilungen von Veranstaltungen. Sie führt durch dreizehn Kapitel, berechnet Kapazität und Toiletten, schlägt Gefährdungen und Ereignispläne vor und zeigt in einer Prüfliste, welche Anforderungen aus Vorschriften und Leitfäden schon belegt sind.

- Mehrere Firmen: eigene Firmen und Auftraggeber mit Logo, Farbe und Kontaktdaten, je Konzept wählbar
- PDF mit Firmenlogo oder auf eigenem Briefpapier, mit Anlagen und Nachweis der Anforderungen
- Fassungen festhalten und Änderungen vergleichen
- Gemeinsam bearbeiten über einen Link, auch ohne Internet

Die Prüfliste ersetzt keine Prüfung. Ob ein Konzept genügt, entscheidet die zuständige Behörde.

## Inhalt und Quellen

Gliederung, Fragen, Textbausteine, Gefährdungen und Pläne sind für diese App geschrieben. Fachliche Grundlage sind Vorschriften und frei zugängliche Leitfäden von Behörden und Verbänden. Alle Quellen stehen mit Stand und Link in [`inhalt/quellen.mjs`](inhalt/quellen.mjs), jede Anforderung nennt ihre Quelle in [`inhalt/anforderungen.mjs`](inhalt/anforderungen.mjs). Vor dem Einsatz immer das Landesrecht prüfen.

## Daten

Die Daten liegen in Google Firestore (Region Frankfurt). Zugriff gibt es nur über geheime Links: `#k=` öffnet ein Konzept, `#v=` das persönliche Verzeichnis mit Konzepten und Firmen. Dieses Repository enthält nur Programm und Fachinhalte, keine Konzepte.

## Auf einem Gerät nutzen

1. <https://marc1988-commits.github.io/sicherheitskonzept-app/> öffnen und als App installieren. Die Schritte stehen in der App unter „Einstellungen“.
2. Dort lassen sich alle Konzepte für die Arbeit ohne Internet laden. Änderungen werden später übertragen und feldweise zusammengeführt.
3. Ohne Installation: [ZIP-Datei](https://github.com/marc1988-commits/sicherheitskonzept-app/archive/refs/heads/main.zip) laden, entpacken, `index.html` öffnen und den Verzeichnis-Link einfügen.

## Entwickeln

| Ordner | Inhalt |
| --- | --- |
| `inhalt/` | Fachinhalte: Fragen, Texte, Rollen, Anlagen, Gefährdungen, Pläne, Anforderungen, Quellen |
| `src/` | Programm. `src/js/kern.js` enthält die Logik ohne Oberfläche |
| `werkzeug/bauen.mjs` | baut `index.html` und `sw.js` |
| `tests/` | Tests für Logik und Browser |

`index.html` und `sw.js` nie von Hand ändern, sondern neu bauen:

```
node werkzeug/bauen.mjs
node --test tests/kern.test.mjs
node --test tests/browser.test.mjs   # braucht Playwright
```

GitHub Pages veröffentlicht den Stand von `main`.
