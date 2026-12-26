import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  generateSkillFiles,
  getSkillTemplates,
} from '../../../src/core/shared/skill-generation.js';
// @ts-expect-error - plain ESM helper shared with the generator script
import {
  buildConsolidatedSkillFiles,
  CONSOLIDATED_SKILL_NAME,
  SKILLS_DIR,
} from '../../../scripts/skillssh-shared.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// The committed `skills/openspec/` tree is the consolidated skills.sh distribution
// (`npx skills add Fission-AI/OpenSpec`). It must match what the generator
// would produce from the live templates; regenerate with `pnpm generate:skills`.
describe('skills.sh distribution parity', () => {
  it('keeps committed skills/ in sync with the consolidated workflow templates', () => {
    const generated = buildConsolidatedSkillFiles(getSkillTemplates(), generateSkillFiles);
    for (const [file, content] of generated) {
      const committed = readFileSync(join(repoRoot, SKILLS_DIR, CONSOLIDATED_SKILL_NAME, file), 'utf8');
      expect(committed, `${CONSOLIDATED_SKILL_NAME}/${file} is stale — run \`pnpm generate:skills\``).toBe(
        content
      );
    }
  });

  // Guard against extra, renamed, or symlinked entries that the loop above
  // would never visit: the committed tree must be exactly what the generator
  // owns — README.md plus the single consolidated `openspec` directory holding
  // exactly the files the generator writes for it.
  it('commits exactly the generated file set — no extra or symlinked entries', () => {
    const skillsRoot = join(repoRoot, SKILLS_DIR);
    const expectedDirs = [CONSOLIDATED_SKILL_NAME];

    const entries = readdirSync(skillsRoot, { withFileTypes: true });
    for (const entry of entries) {
      expect(entry.isSymbolicLink(), `skills/${entry.name} must not be a symlink`).toBe(false);
    }

    // Untracked OS droppings like .DS_Store would fail the exact-set check
    // without telling us anything about the published tree, so hidden *files*
    // are tolerated; hidden directories still fail the dirs assertion.
    const dirs = entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
    const files = entries
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    expect(dirs).toEqual(expectedDirs);
    expect(files).toEqual(['README.md']);

    const inner = readdirSync(join(skillsRoot, CONSOLIDATED_SKILL_NAME), { withFileTypes: true, recursive: true })
      .filter((e) => !(e.isFile() && e.name.startsWith('.')));
    for (const entry of inner) {
      expect(entry.isSymbolicLink(), `skills/${CONSOLIDATED_SKILL_NAME}/${entry.name} must not be a symlink`).toBe(false);
    }
    const committed = inner
      .filter((e) => e.isFile())
      .map((e) => relative(join(skillsRoot, CONSOLIDATED_SKILL_NAME), join(e.parentPath, e.name)).split(sep).join('/'))
      .sort();
    const generated = [...buildConsolidatedSkillFiles(getSkillTemplates(), generateSkillFiles).keys()].sort();
    expect(committed, `skills/${CONSOLIDATED_SKILL_NAME} must contain only the generated files`).toEqual(generated);
  });
});
