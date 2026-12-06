# Migration: Quest Focus → MOMOTASK

## Deutsch

Die neue Plugin-ID ist `momotask`. Keine automatischen Dateioperationen zwischen Plugin-Ordnern; so wird nichts unbemerkt verschoben oder überschrieben.

1. Beende oder pausiere die laufende Aufgabe und prüfe die Kalenderzeiten.
2. Deaktiviere **Quest Focus** in den Community-Plugins und schließe Obsidian.
3. Sichere den vollständigen bisherigen Ordner `<Vault>/.obsidian/plugins/quest-focus/` außerhalb des Vaults. Bei abweichendem Konfigurationsordner verwende diesen.
4. Lege daneben `momotask/` an. Kopiere `data.json` und, falls vorhanden, `ambient.gif` aus dem alten Ordner dorthin. Falls bereits eine MOMOTASK-Datendatei existiert, überschreibe sie NICHT; sichere beide und kläre die Zusammenführung zuerst.
5. Lege die drei neuen Build-Dateien `main.js`, `manifest.json`, `styles.css` im neuen Ordner ab.
6. Starte Obsidian, aktiviere nur MOMOTASK, prüfe Kalender, Einstellungen und GIF. Alte `#Quest`-Tags bleiben gültig; neue Aufgaben können `#MOMO` verwenden.
7. Belasse die alte Sicherung, bis du die Migration verifiziert hast.

Beide Plugins dürfen nicht gleichzeitig aktiviert sein. Die Datenstruktur der Version 0.4.0 ist mit 0.3.0 kompatibel, jedoch ist eine echte Vault-Migration noch nicht praktisch geprüft.

## English

Disable the old plugin, close Obsidian, and back up the entire old plugin directory. Create the new `momotask` plugin directory, copy `data.json` and optional `ambient.gif` without overwriting existing MOMOTASK data, and install the new three build files there. Restart, enable only MOMOTASK, and verify your calendar and settings. Keep the backup. Existing `#Quest` tags are supported. Never run both plugins at once.
