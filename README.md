# MOMOTASK

**Don't let your time be stolen.** One task. One moment.

A free, local-first focus and time-tracking plugin for Obsidian.

## Features

- Focus on one Markdown task at a time with a timer and a distraction-free focus window.
- Pause, resume, minimize, or complete your task.
- View and correct recorded time in a day, week or month calendar.
- Get reminders about forgotten timers.
- Set optional time estimates and customize your focus window with a local GIF.

## Usage

```markdown
- [ ] Read an article #MOMO
- [ ] Write a chapter #MOMO [estimate:: 2h 30m]
```

Click the play button in the editor or use **Start task** in the command palette. Open the calendar from the ribbon; click a time block to edit or delete it. Ending a session leaves the task unchecked. Completing a task checks it off if the original line can be identified safely.

To customize the focus window, place an optional `ambient.gif` in the plugin directory and adjust its position, size, opacity and soft edges in MOMOTASK settings. Use media you have permission to use.

German and English are supported. Desktop only; task buttons are available in editing mode.

## Installation

The plugin is currently a development preview. Download the latest successful `momotask-plugin` artifact from [Actions](https://github.com/Julsi0815/MomoTask/actions). Extract `main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/momotask/` in your vault. Restart Obsidian and enable MOMOTASK.

Keep a backup of `data.json` and `ambient.gif` when updating. A timer may continue while Obsidian is closed; reminders are only shown while it is open. The single-task lock applies within one plugin instance.

## Privacy and support

All time records, task details and settings are stored locally in the vault. MOMOTASK requires no account, ads, subscription, telemetry or network service. Obsidian's own sync and backup settings are independent of this plugin. User-provided GIFs and personal data are not distributed.

MOMOTASK is free to use. Optional support may be added later; there are no paid features.

## Development

Requires Node.js 22 and npm.

```sh
npm ci
npm test
npm run build
```

FullCalendar and Preact are MIT-licensed. Their license notices are collected during the build and included in `main.js` and `THIRD_PARTY_LICENSES.txt`. Obsidian and CodeMirror APIs are provided by the host. The project's own license is pending maintainer approval.

Independent community project; not affiliated with Obsidian.
