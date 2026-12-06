# Security and privacy

MOMOTASK stores task titles, note paths, time intervals and settings through the Obsidian plugin data API. It accesses Markdown files within the vault to identify tasks and, only on explicit completion, check off an unambiguous unchanged task line. The optional GIF is read from the plugin directory through Obsidian's resource-path API. No account or network service is needed; no advertising, telemetry, automatic dependency downloads or self-updating code is implemented.

The plugin is not an encrypted time diary. Protect the vault and backups appropriately; Obsidian Sync or other sync tools may copy plugin data depending on user configuration. Don't publish data.json, ambient.gif or real task screenshots.

Report suspected vulnerabilities privately through the maintainer's chosen GitHub security-reporting channel once enabled. Do not include personal vault data. No formal independent security audit has been performed.

## Review scope for 0.4.0

- Own source: inspect network APIs, dynamic code evaluation, filesystem scope and text rendering.
- Build: pinned direct dependencies, generated dependency lockfile, dependency audit and release artifacts.
- Runtime: real Obsidian testing remains required, including deferred views, modal lifecycle, save failures, pop-out windows, data migration and recovery.
- Single-instance lock only; no cross-device consistency guarantee.
