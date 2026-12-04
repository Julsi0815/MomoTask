# Quest Focus

> Ein lokaler Quest- und Arbeitszeittracker für Obsidian.

[![Build and test](https://github.com/Julsi0815/Quest-Focus/actions/workflows/build.yml/badge.svg)](https://github.com/Julsi0815/Quest-Focus/actions/workflows/build.yml)

**Status: 0.3.0 – Stoppuhr-Erinnerung, optionale Zeitschätzung und GIF-Einstellungen.** Version 0.1.0: CI erfolgreich, 8 von 10 Praxistests bestanden; zwei Prüfungen stehen aus. Die neuen Oberflächenänderungen müssen noch in Obsidian geprüft werden.

Quest Focus verbindet Markdown-Aufgaben mit einer Stoppuhr, einem abgedunkelten Fokusfenster und einem eigenständigen FullCalendar-Kalender. Kein externer Kalenderdienst erforderlich.

## Verwendung

```markdown
- [ ] Protokoll schreiben. #Quest #Studium
- [ ] Python lernen. #Quest #Weiterbildung
- [ ] Titeldaten kontrollieren. #Quest #Arbeit
```

Im Editor den ▶-Button verwenden oder den Cursor in die Zeile setzen und den Befehl Quest starten aufrufen. Das Kalendersymbol öffnet den Kalender (Tag, Woche, Monat). Die Statusleiste öffnet die aktive Quest erneut. ESC oder Minimieren lässt die Zeit weiterlaufen. Pause beendet den aktuellen Kalenderblock, Fortsetzen beginnt einen neuen. Sitzung beenden lässt die Checkbox offen; Quest abschließen hakt sie nur bei eindeutigem unverändertem Zeilentext ab.

## Installation und Entwicklung

1. Node.js 22 installieren.
2. Repository klonen und im Projektordner `npm install` ausführen.
3. `npm test` und `npm run build` ausführen.
4. In einem separaten Test-Vault `.obsidian/plugins/quest-focus/` erstellen.
5. `main.js`, `manifest.json` und `styles.css` hineinkopieren.
6. Obsidian neu starten und Quest Focus unter Community-Plugins aktivieren.

Alternativ nach erfolgreichem CI-Build das Artefakt quest-focus-plugin unter [Actions](https://github.com/Julsi0815/Quest-Focus/actions) herunterladen und entpacken.

## Stoppuhr-Erinnerung und Zeitschätzung

Standardmäßig fragt Quest Focus nach zwei Stunden ununterbrochener Laufzeit und beim nächsten Obsidian-Start mit laufender Quest nach. Weiterarbeiten, Pausieren oder Endzeit korrigieren stehen zur Wahl. Die Erinnerung ist in Einstellungen → Community-Plugins → Quest Focus einstellbar bzw. abschaltbar. Sie verändert niemals selbstständig Arbeitszeiten; bei geschlossenem Obsidian ist keine Meldung möglich.

Eine Schätzung kann optional in die Markdown-Aufgabe geschrieben werden: `- [ ] Literatur recherchieren #Quest [estimate:: 2h 30m]`. Auch `90m`, `1,5h` und `2h` sind möglich. Der Fokusmodus zeigt den Fortschritt der aktuellen Sitzung einschließlich ihrer bisherigen Arbeitsblöcke, ohne Pausenzeiten. Nach Sitzungsende beginnt eine neue Sitzung bei null; die Schätzung ist kein Limit. Ohne Schätzung bleibt die Anzeige unverändert.

## Optionales Ambient-GIF

Eine eigene animierte GIF-Datei als `ambient.gif` im Plugin-Ordner `.obsidian/plugins/quest-focus/` ablegen (bei abweichendem Konfigurationsordner entsprechend anpassen). Standardmäßig erscheint sie unten rechts im Fokusfenster mit transparent auslaufenden Rändern. Position, Größe, Deckkraft und Ausblendstärke lassen sich über das kleine Zahnrad im Fokusfenster oder in den Quest-Focus-Einstellungen ändern. Standardwerte können wiederhergestellt werden. Oben links schaltet der kleine GIF-Button die Animation an oder aus. Die Einstellung wird lokal gespeichert. Ohne Datei bleibt die Quest-Funktion unverändert; GIF laden versucht die lokale Datei erneut zu laden. Das GIF kann ausgetauscht werden. Es ist nicht Teil des Build-Artefakts oder des Repositorys; nur eigene oder rechtmäßig nutzbare Medien verwenden.

## Kalenderansicht

Der Kalender öffnet standardmäßig den heutigen Tag. Tages- und Wochenansicht zeigen die belegten Uhrzeiten des gewählten Zeitraums mit jeweils etwa einer Stunde Randzeit, mindestens vier Stunden; ohne Einträge 08:00–18:00. Nachts erfasste Blöcke bleiben sichtbar. Mit **24 Stunden anzeigen** lässt sich jederzeit die vollständige Zeitachse einblenden; die Monatsansicht bleibt unverändert verfügbar. Die Kopfzeile zeigt die erfasste Zeit und Blockanzahl (Überschneidungen werden bei der Zeit nur einmal gezählt). Kurze Blöcke haben eine Mindesthöhe für bessere Lesbarkeit; exakte Zeiten stehen im Tooltip und Bearbeitungsfenster.

## Zeitblöcke korrigieren

Ein Klick auf einen Kalenderblock öffnet ein kleines Fenster für Beginn, Ende und Löschen. Auch ein laufender Block kann korrigiert und damit beendet oder verworfen werden; die Markdown-Aufgabe bleibt offen. Neue Überschneidungen und zukünftige Endzeiten werden abgelehnt; alte Überschneidungen bleiben erhalten und werden mit ⚠ markiert. Farben werden pro Aufgabenbezeichnung lokal vergeben. Die Statusleiste und der Kalender zeigen die aktive oder pausierte Quest, im Editor ist ihre Zeile markiert. Erst nach Ende der Sitzung kann eine andere Quest starten (auch eine pausierte Quest blockiert den Start).

## Datenschutz und Grenzen

Die Daten liegen lokal in `.obsidian/plugins/quest-focus/data.json` und gehören nicht ins Repository. Der eigene Plugin-Code enthält keine Netzwerkaufrufe; FullCalendar wird lokal gebündelt. Die npm-Installation benötigt Internet. Nur eine aktive Quest gleichzeitig innerhalb einer Plugin-Instanz; keine geräteübergreifende Sperre. Bei geschlossenem Obsidian läuft die Zeit rechnerisch weiter; keine Leerlauferkennung. Farben pro Aufgabenbezeichnung, unabhängig von zusätzlichen Tags. #Quest ist groß-/kleinschreibungssensitiv. Lesemodus-Buttons, manuelle Erstellung neuer Zeitblöcke, Statistik, CSV-Export und dauerhafte Quest-IDs sind noch nicht enthalten. Die zeilenbasierte Erkennung kann Codebeispiele erfassen. Bei mehrdeutigen oder geänderten Aufgaben wird die Checkbox nicht automatisch geändert.

Die Mindestversion 1.5.0 ist vorläufig. Die Logiktests und der CI-Build von 0.1.0 waren erfolgreich. Für die neuen Versionen sind Build und Praxistest separat zu prüfen.

## Projektplanung

- [Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)
- [Issues](https://github.com/Julsi0815/Quest-Focus/issues)

Technik: TypeScript, CodeMirror, FullCalendar 6, esbuild. Dokumentation: [Obsidian API](https://docs.obsidian.md/), [FullCalendar](https://fullcalendar.io/docs/v6).

Eine Lizenz für den eigenen Quellcode wird vor einer öffentlichen Veröffentlichung festgelegt.
