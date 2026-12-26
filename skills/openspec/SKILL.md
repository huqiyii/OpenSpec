---
name: openspec
description: The complete OpenSpec workflow skill (explore, propose, new, continue, fast-forward, update, apply, verify, sync, archive, bulk-archive, onboard, status, and config). Use for any OpenSpec task, spec-driven change workflow, or edit to openspec/config.yaml.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  references: "2714e4f4e775"
---

OpenSpec helps people and coding agents agree on what software should do, and keeps that agreement true as the code changes. Each change is planned as an update to the specs, reviewed before code is written, and merged into them once it is built.

Read the reference file that matches the request and follow its steps.

**How OpenSpec fits together**

- `openspec/specs/` says how the system behaves today.
- `openspec/changes/<name>/` holds one planned change: its proposal, spec updates, design and tasks.
- A change usually goes: explore (optional), propose, apply, verify (optional), archive. Archiving updates the specs and moves the change to `openspec/changes/archive/`.

**Project check:** General help, setup, and troubleshooting (`references/answers.md`) do not require a project root. For project-specific requests, check the root before answering, deciding whether OpenSpec applies, or choosing a workflow: run `openspec list --json` (with `--store <id>` when a store is selected). Read the JSON even if the command exits non-zero.

If an OpenSpec JSON error has `recovery: agent`, follow its `fix`, tell the user what you did, and retry the failed command. If recovery fails or requires permissions you don't have, stop and report the error. If `recovery: user`, stop and show the user the error and its fix.

If `root` is an object, continue. If `"root": null`, check the status before assuming the project is uninitialized. Commands such as `openspec new change` can create a root as a side effect.

If `"root": null` and a `status` error message starts with `Declared in` or `Invalid store declaration in` and names this project's `openspec/config.yaml` (or `config.yml`), the project uses OpenSpec but its declared store cannot be resolved. Stop and show the user that error's `message` and `fix`. Do not follow the branches below.

Otherwise, with no root, what happens next depends on how this workflow was reached:

- **Auto-selected**: you chose this workflow yourself, without the user naming OpenSpec, naming this skill, or invoking this skill by name. Stop using OpenSpec and answer the request normally, as you would with no OpenSpec installed. Do not ask them to set anything up and do not mention OpenSpec setup.
- **Explicit OpenSpec request**: the user named OpenSpec, named this skill, or invoked this skill by name. Stop and ask how to proceed: set this project up (`openspec init`), target a store they already have (`--store <id>`), or continue without OpenSpec for this request. Wait for their answer.

In both branches, never create the root as a side effect: do not run `openspec init` until the user asks for it, do not hand-create `openspec/` files, and do not let a command create it.

**Read the matching reference**

- Status or next steps → `references/where-things-stand.md`
- Writing or editing project guidance in `openspec/config.yaml` or `config.yml` → `references/project-config.md`
- General help, setup, lifecycle actions or troubleshooting → `references/answers.md`

**Pick the workflow**

When the user asks for work, find the row that matches, read that reference file, and follow its steps.

| The user wants to | Use |
|---|---|
| think an idea or problem through before deciding what to build | `references/explore.md` |
| describe what to build and get the whole plan: proposal, specs, design, tasks | `references/propose.md` |
| start a change and write its plan one artifact at a time | `references/new.md` |
| write the next artifact of a change | `references/continue.md` |
| write every remaining artifact of a change at once | `references/ff.md` |
| revise the plan of an existing change | `references/update.md` |
| implement the tasks of a change | `references/apply.md` |
| check the code against a change before archiving it | `references/verify.md` |
| update the main specs from a change and keep the change open | `references/sync.md` |
| finish a change and archive it | `references/archive.md` |
| archive several finished changes at once | `references/bulk-archive.md` |
| take a guided first run through OpenSpec | `references/onboard.md` |

- If the request could mean more than one row, ask which, naming the choices.

**Several steps at once**

For requests with several steps, such as "implement this change, then archive it", run them in order, one workflow at a time. Read and follow each reference file's instructions and finish it before starting the next. Stop if a workflow needs user input, and explain what remains.
