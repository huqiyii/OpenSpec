#!/usr/bin/env node

/**
 * Generate the static skills.sh distribution of the OpenSpec skill.
 *
 * skills.sh installs skills by reading committed `SKILL.md` files straight from
 * a GitHub repo. This script builds the consolidated `skills/openspec/` skill
 * used by `npx skills add Fission-AI/OpenSpec`, placing every workflow skill
 * under `skills/openspec/references/`.
 *
 * The committed copies are kept honest by `test/core/templates/skillssh-parity.test.ts`,
 * which regenerates and diffs against disk. Run this after any skill-template
 * change: `pnpm build && pnpm generate:skills`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getSkillTemplates, generateSkillFiles } from '../dist/core/shared/skill-generation.js';
import {
  buildConsolidatedSkillFiles,
  cleanSkillSubdirectories,
  CONSOLIDATED_SKILL_NAME,
  prepareSkillDirectory,
  SKILLS_DIR,
} from './skillssh-shared.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(repoRoot, SKILLS_DIR);

cleanSkillSubdirectories(outDir);

const skillDir = prepareSkillDirectory(outDir, CONSOLIDATED_SKILL_NAME);
const files = buildConsolidatedSkillFiles(getSkillTemplates(), generateSkillFiles);

for (const [file, content] of files) {
  mkdirSync(dirname(join(skillDir, file)), { recursive: true });
  writeFileSync(join(skillDir, file), content, 'utf8');
}

console.log(`Generated consolidated ${CONSOLIDATED_SKILL_NAME} skill (${files.size} files) into ${SKILLS_DIR}/`);
