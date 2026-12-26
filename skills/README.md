# OpenSpec skill for skills.sh

Install the consolidated OpenSpec skill into any [skills.sh](https://skills.sh)-compatible agent:

```bash
npx skills add Fission-AI/OpenSpec
```

All OpenSpec workflows are bundled under a single `openspec` skill (`skills/openspec/SKILL.md`),
with each workflow guide stored under `skills/openspec/references/`. The skill drives the
`openspec` CLI, so for the full setup (CLI + `openspec/` project scaffolding + profile-managed
skills) run:

```bash
npx openspec@latest init
```

> These files are generated from the skill templates — do not edit by hand. Run
> `pnpm build && pnpm generate:skills` after changing a template;
> `skillssh-parity.test.ts` fails if they drift.
