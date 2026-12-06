# Changelog

## 0.4.0 – MOMOTASK development preview
- New independent name, plugin ID, clock-turtle icon draft, and optional #MOMO tag; legacy #Quest tasks remain compatible.
- German and English interface, local calendar language, documentation and safe manual migration instructions.
- Publication checklist, privacy review, dependency license collection and build-preparation workflow.
- Minimum Obsidian version raised provisionally to 1.8.7 for getLanguage().
- Verified npm lockfile, embedded MIT dependency notices, repeat-build comparison, input data validation, modal cleanup and calendar performance improvements.

## 0.3.0 – Schlanker Fokusmodus
- Einstellbare Erinnerung an laufende Stoppuhren, auch beim Neustart; keine automatische Änderung der Arbeitszeit.
- Optionale Markdown-Zeitschätzung `[estimate:: 2h 30m]` mit Fortschritt im Fokusmodus der aktuellen Sitzung.
- Individuelle GIF-Position, Größe, Deckkraft und weiche Ränder, mit Standardwerten und lokal gespeicherten Einstellungen.
- Keine zusätzlichen Bibliotheken, keine Statistik, kein Export und keine weitere Aufgabenverwaltung.

## 0.2.1 – Kalenderansicht
- Tagesansicht als Standard; automatische Zeitfenster für Tag und Woche mit einer Stunde Randzeit und mindestens vier Stunden Anzeige.
- Schalter für vollständige 24-Stunden-Ansicht, lesbarere kurze Blöcke, kompakte Werkzeugleiste und Farbanpassung an Obsidian.
- Erfasste Zeit und Blockanzahl im gewählten Zeitraum; überlappende Zeit wird einmal gezählt.
- Keine Änderungen an Zeitmessung, gespeicherten Arbeitszeiten, GIF oder Bearbeitungslogik.

## 0.2.0 – Zeitkorrekturen und aktive Quest
- Kalenderblöcke per Klick bearbeiten oder löschen, auch laufende Blöcke korrigieren und beenden.
- Farben pro Aufgabenbezeichnung; bestehende Überschneidungen markieren und neue verhindern.
- Aktive/pausierte Quest in Statusleiste, Kalender und Editor anzeigen; Start- und Fortsetzungslogik absichern.
- GIF und bisheriges Datenformat bleiben erhalten; zusätzliche Logiktests.

## 0.1.2 – Ambient-GIF
- Optionales lokales GIF im Fokusfenster (unten rechts, weich ausgeblendete Ränder).
- Kleiner GIF-An/Aus-Schalter; Auswahl bleibt in den Plugin-Daten erhalten.
- Ohne GIF-Datei funktioniert das Plugin weiterhin; keine externen Medienaufrufe.
- GIF wird nicht mit dem Quellcode verteilt.

## 0.1.1 – Fokusmodus
- Aktuelle Quest deutlich größer und zentral dargestellt.
- Stoppuhr visuell zurückgenommen; adaptive Schriftgrößen und Umbruch für lange Aufgaben.
- Bedienung, Kalender und Datenspeicherung unverändert.

## 0.1.0 – Entwicklungsprototyp
- Quest-Erkennung, Fokusmodus, Zeitmessung und FullCalendar-Ansicht.
- Lokale Datenspeicherung und erste Logiktests.
- GitHub-Build-Workflow vorbereitet; vollständiger Build und Obsidian-Test noch offen.
