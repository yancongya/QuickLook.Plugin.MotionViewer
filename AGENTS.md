# AGENTS.md

## Development guidelines

This repository does not bundle the Agent Skill. Before changing or releasing the plugin, install and load the global [`quicklook-plugin-ship`](https://github.com/yancongya/quicklook-plugin-ship) Skill:

- Remote install: `skilldo install --url https://github.com/yancongya/quicklook-plugin-ship`
- Local checkout: use `skilldo track-local` pointing at your local clone.

Follow its `SKILL.md` for build, CI, release, and host-test rules; do not copy the Skill into this repository.
