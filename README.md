# Sicherheitskonzept-Assistent

Web-App zum Erfassen von Sicherheitskonzepten für Veranstaltungen (Fragenkatalog, Funktionsträger, Gefahrenabwehrpläne, Gefährdungen je Musikrichtung, Export).

- Läuft im Browser auf Mac, Windows und iPad.
- Daten liegen in Google Firestore (Region Frankfurt). Zugriff nur über geheime Links (`#k=` für ein Konzept, `#v=` für das persönliche Verzeichnis). Dieses Repository enthält nur den Programmcode, keine Konzeptdaten.

## Lokal auf einem Gerät betreiben

In der App oben auf **App ⤓** tippen. Dort steht alles Schritt für Schritt.

1. **Installieren (empfohlen):** https://marc1988-commits.github.io/sicherheitskonzept-app/ öffnen und als App installieren
   (Chrome/Edge: Installieren-Symbol in der Adressleiste; iPad/iPhone: Teilen › „Zum Home-Bildschirm“; Mac-Safari: Ablage › „Zum Dock hinzufügen“).
   Die App startet dann auch ohne Internet.
2. **Ohne Internet arbeiten:** Konzepte, die auf dem Gerät einmal geöffnet wurden (oder über „Alle Konzepte jetzt auf dieses Gerät laden“ geholt wurden), liegen im Gerätespeicher.
   Änderungen ohne Netz werden lokal gespeichert und beim nächsten Online-Gang übertragen. Hat jemand anderes dasselbe Konzept zwischendurch geändert, werden beide Stände feldweise zusammengeführt.
3. **ZIP-Fassung:** [main.zip](https://github.com/marc1988-commits/sicherheitskonzept-app/archive/refs/heads/main.zip) laden, entpacken, `index.html` doppelklicken. Beim ersten Start den Verzeichnis-Link einfügen.
