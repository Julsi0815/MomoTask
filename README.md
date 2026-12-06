# MOMOTASK

**Don't let your time be stolen.** One task. One moment.

MOMOTASK is a free, local-first focus and time-tracking tool for Obsidian. Work on one Markdown task at a time, see your recorded time in a calendar, and make your focus space your own.

> Development preview 0.4.0 — not yet submitted to the Community directory.

[Deutsch](README.de.md) · [Migration from Quest Focus](MIGRATION.md) · [Security and privacy](SECURITY.md) · [Changelog](CHANGELOG.md)

## Get started

```markdown
- [ ] Read an article #MOMO
- [ ] Write a chapter #MOMO [estimate:: 2h 30m]
```

- Click the play button next to an open task in the editor or run **Start task** from the command palette with your cursor on its line.
- Pause, resume, minimize, end the session (leave the checkbox open), or complete the task. Only one task can be active, even while paused.
- Open the calendar from the ribbon or command palette. Click a block to correct or delete it. Switch between day, week, month, and the full 24-hour time grid.
- A configurable reminder asks whether a long-running timer is still correct. Nothing is shortened automatically.
- Optional estimates use hours or minutes: `[estimate:: 90m]`, `[estimate:: 1.5h]`, or `[estimate:: 2h 30m]`. Progress refers to the current session, excluding pauses.
- Optional local `ambient.gif`: place a GIF you are entitled to use in the plugin folder. Adjust position, size, opacity, and soft edges in settings. No GIF is bundled.
- The previous `#Quest` tag continues to work.

The interface follows Obsidian's German or English language; other languages fall back to English. Editor controls are available in editing mode, not reading mode. Desktop only.

## Privacy and support

All recorded times, task titles, paths, and settings are stored in the vault's local plugin data. No user account, payments, ads, telemetry, remote service, or network access is required by the plugin. Obsidian's own sync or backup settings are independent of this plugin. A future optional support link will be clearly identified; there is no paid feature tier. User-provided GIFs and personal data are not included in the repository or release.

## Install the development preview

Use a separate test vault. Download the latest successful CI artifact and extract `main.js`, `manifest.json`, and `styles.css` to `<vault>/<config-directory>/plugins/momotask/` (the default config directory is `.obsidian`). Restart Obsidian and enable MOMOTASK in Community plugins. Existing Quest Focus users: follow [MIGRATION.md](MIGRATION.md) before enabling the new plugin.

## Build and test

Node.js 22, npm. Run `npm ci`, `npm test`, and `npm run build`. Runtime libraries are bundled locally; Obsidian and its CodeMirror APIs are host-supplied optional peers and external to the bundle. Build-time dependency installation requires internet.

## Limitations

The timer may continue across app closure; reminders cannot appear while Obsidian is closed. There is no cross-device or cross-instance lock. The editor identifies tasks by their line text and path; ambiguous or changed text is not automatically checked off. Short calendar blocks have a visual minimum height. Old overlapping time blocks are preserved for manual correction. If stored data is malformed, the plugin refuses to start rather than resetting it; keep a backup and inspect data.json. The minimum Obsidian version is provisionally 1.8.7 for the language API; actual runtime compatibility still needs testing.

## License and dependencies

The project's final license awaits the maintainer's explicit approval. Do not treat this private development preview as publicly licensed. FullCalendar Core, DayGrid and TimeGrid are MIT-licensed components; see [third-party notices](THIRD_PARTY.md). No code, illustrations or characters from another product or literary work are included.

Independent community project; not affiliated with Obsidian or any other software vendor.
