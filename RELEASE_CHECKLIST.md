# Publication checklist

## Before making the repository public

- [x] Preliminary registry check (2026-12-06): no exact MOMOTASK name or ID in obsidianmd/obsidian-releases; similar Momo and Momoan Todo entries exist.
- [ ] Maintainer confirms final brand and checks trademark conflicts; preliminary registry check is not clearance.
- [ ] Maintainer selects and approves the project's LICENSE (MIT is proposed; commercial reuse is permitted).
- [ ] Review all Git history, files and author metadata for personal information, secrets and unlicensed assets.
- [ ] Check third-party license inventory and preserve notices.
- [x] Verify pinned lockfile, repeat-build equality and initial runtime dependency audit (CI run 47596907479).
- [ ] Run official Obsidian lint review, fix findings, and verify in the Community portal.
- [ ] Test on supported Obsidian desktop versions, both languages and both themes; verify migration, pause/resume, reminders, estimates, GIF settings, time correction, overlaps, restart and save failure.
- [ ] Obtain real screenshots using dummy task data, not personal vault contents.
- [ ] Confirm final icon draft and optional support URL.
- [ ] Maintainer explicitly approves public repository / rename.

## Release and submission

- [ ] Update manifest, package version, versions.json, changelog; ensure version and tag match exactly, with no v prefix.
- [ ] Run GitHub Actions checks. Create release with main.js, manifest.json, styles.css as individual assets (not only a ZIP) and third-party notices.
- [ ] Sign into community.obsidian.md, connect GitHub, submit repository and follow scanner results.
- [ ] Do not claim Obsidian approval before review passes.

Official references: https://docs.obsidian.md/plugins/releasing/submit-plugin and https://docs.obsidian.md/community-directory/developer-policies.
