# Ersatzteillager

Ersatzteile mit Lagerort, Mindestbestand und Anlagenbezug verwalten. Entnahmen werden mit der Anlage gebucht, was knapp wird, landet automatisch auf der Bestellliste.

**Live:** https://mechatronik-dev.de/lager/ (Teil von [MechatronikerDev](https://mechatronik-dev.de))

## Was es kann

- **Suche** nach Teil, Artikelnummer, Lagerort oder Anlage
- **Entnahme, Zugang, Inventur** mit Verlauf (Name, Zeit, Anlage, Grund)
- **Bestellliste** nach Lieferant, Vorschlag: auffüllen auf das Doppelte des Mindestbestands, mit Summe
- **Überblick:** knappe und leere Teile, Lagerwert
- **Rechte:** Entnehmen mit „Wartungen durchführen“, Artikel, Zugang und Inventur mit „Anlagen und Geräte anlegen“
- **Demo** mit Beispieldaten ohne Anmeldung

## Nachvollziehbar

Der Bestand wird **nur vom Server über Buchungen** geändert, nie direkt über ein Formular. So gibt es keine Minusbestände, und jede Bewegung ist belegt.

## Aufbau

Reines HTML, CSS und JavaScript, keine Frameworks.

```
index.html              Seite
app.js                  Oberfläche und Fachlogik
gemeinsam/werkzeug.js   Gemeinsame Grundlage aller Werkzeuge: Konto, Demo-Modus, Speichern
gemeinsam/werkzeug.css  Gemeinsames Design
```

Auf der Website liegt `gemeinsam/` einmal für alle Werkzeuge unter `/gemeinsam/`. Das Backend (Python, SQLite) liegt im Repo [wartungsplaner](https://github.com/Tobias-Hauser/wartungsplaner) unter `server/server.py` (Endpunkte `/m/lager`). Alle Werkzeuge teilen sich Konto, Team und Rechte.

---

Entwickelt von **Tobias Hauser**, Mechatroniker (IHK) und Elektrofachkraft aus Freiburg, mit KI-Unterstützung.
Hilfsmittel ohne Gewähr.
