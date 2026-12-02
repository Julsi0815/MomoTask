# Quest Focus

> Ein lokaler Quest- und Arbeitszeittracker für Obsidian.

[![Build and test](https://github.com/Julsi0815/Quest-Focus/actions/workflows/build.yml/badge.svg)](https://github.com/Julsi0815/Quest-Focus/actions/workflows/build.yml)

**Status: 0.1.3 – Entwicklungsprototyp mit verbessertem GIF-Import.** Version 0.1.0: CI erfolgreich, 8 von 10 Praxistests bestanden; zwei Prüfungen stehen aus. Die neuen Oberflächenänderungen müssen noch in Obsidian geprüft werden.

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

## Optionales Ambient-GIF

Im Fokusfenster oben links auf **GIF auswählen** klicken und eine lokale GIF-Datei wählen. Quest Focus prüft die Datei, kopiert sie als `ambient.gif` in den Plugin-Ordner und zeigt sie an. Mit **GIF: an / GIF: aus** lässt sich die Animation separat umschalten; die Einstellung bleibt gespeichert. Eine vorhandene GIF-Datei kann auch weiterhin manuell in den Plugin-Ordner gelegt werden. Beim Update `data.json` und `ambient.gif` behalten. Das Bild bleibt lokal, wird nicht ins Repository oder Build-Artefakt aufgenommen. Beim Import wird ein bisheriges `ambient.gif` ersetzt.

## Datenschutz und Grenzen

Die Daten liegen lokal in `.obsidian/plugins/quest-focus/data.json` und gehören nicht ins Repository. Der eigene Plugin-Code enthält keine Netzwerkaufrufe; FullCalendar wird lokal gebündelt. Die npm-Installation benötigt Internet. Nur eine aktive Quest gleichzeitig. Bei geschlossenem Obsidian läuft die Zeit rechnerisch weiter; keine Leerlauferkennung. Farben anhand des ersten zusätzlichen Tags (Studium, Arbeit, Weiterbildung, Privat, sonst grau). #Quest ist groß-/kleinschreibungssensitiv. Lesemodus-Buttons, manuelle Kalenderbearbeitung, Statistik, CSV-Export und dauerhafte Quest-IDs sind noch nicht enthalten. Die zeilenbasierte Erkennung kann Codebeispiele erfassen. Bei mehrdeutigen oder geänderten Aufgaben wird die Checkbox nicht automatisch geändert.

Die Mindestversion 1.5.0 ist vorläufig. Die Logiktests und der CI-Build von 0.1.0 waren erfolgreich. Für die neuen Versionen sind Build und Praxistest separat zu prüfen.

## Projektplanung

- [Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)
- [Issues](https://github.com/Julsi0815/Quest-Focus/issues)

Technik: TypeScript, CodeMirror, FullCalendar 6, esbuild. Dokumentation: [Obsidian API](https://docs.obsidian.md/), [FullCalendar](https://fullcalendar.io/docs/v6).

Eine Lizenz für den eigenen Quellcode wird vor einer öffentlichen Veröffentlichung festgelegt.
