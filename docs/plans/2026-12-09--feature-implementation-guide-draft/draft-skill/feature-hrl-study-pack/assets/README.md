# assets/

Agent Skills ([agentskills.io](https://agentskills.io)) optional directory for
**templates and copyable resources**.

## Rules (library standard)

1. Put project-file starters here (e.g. `.vscode/settings.json`, `.env.example`).
2. In `SKILL.md`, tell the agent **when** to copy which file to which project path.
3. Leave this folder empty (only this README) when the skill has no file templates.
4. Do **not** invent a parallel templating DSL or put templates in YAML frontmatter.
5. Short *output-format* shapes may stay inline in `SKILL.md`; long ones belong here.

Progressive disclosure: load files from `assets/` only when the workflow needs them.
