/**
 * Shared helpers for the skills.sh distribution generator and its parity test.
 */

import { lstatSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

/** Directory (repo-relative) that skills.sh scans for `SKILL.md` files. */
export const SKILLS_DIR = 'skills';

/** Single consolidated skill directory published to skills.sh. */
export const CONSOLIDATED_SKILL_NAME = 'openspec';

// Drops the per-release `generatedBy` frontmatter line, so the committed
// skills.sh copies stay byte-stable across OpenSpec version bumps.
export { stripVolatileFrontmatter } from '../dist/core/shared/skill-generation.js';

const CONSOLIDATED_DESCRIPTION =
  'The complete OpenSpec workflow skill (explore, propose, new, continue, fast-forward, update, apply, verify, sync, archive, bulk-archive, onboard, status, and config). Use for any OpenSpec task, spec-driven change workflow, or edit to openspec/config.yaml.';

function rewriteLocalReferences(text, workflowId, refNames) {
  let result = text;
  for (const refName of refNames) {
    result = result.replaceAll(`references/${refName}`, `references/${workflowId}-${refName}`);
  }
  return result;
}

function adaptRouterInstructions(instructions) {
  return instructions
    .replace(
      'Use the reference or workflow skill that matches the request.',
      'Read the reference file that matches the request and follow its steps.'
    )
    .replace(
      '**Pick the skill**\n\nWhen the user asks for work, find the row that matches, then use that skill and follow its steps.',
      '**Pick the workflow**\n\nWhen the user asks for work, find the row that matches, read that reference file, and follow its steps.'
    )
    .replace(
      '\n- If the required skill is unavailable, stop at that step and tell the user which skill to add using `openspec config profile`, then `openspec update`. Do not substitute another workflow unless the user explicitly requests an alternative.',
      ''
    )
    .replace(
      "run them in order, one skill at a time. Follow each skill's instructions and finish it before starting the next. Stop if a skill needs user input or is unavailable, and explain what remains. If you know a later skill is unavailable, mention it before starting.",
      "run them in order, one workflow at a time. Read and follow each reference file's instructions and finish it before starting the next. Stop if a workflow needs user input, and explain what remains."
    );
}

/**
 * Builds the single consolidated `openspec` skill for the skills.sh
 * distribution, placing every workflow skill and its supporting references
 * directly under `skills/openspec/references/`.
 *
 * @param {Array<{ template: any, dirName: string, workflowId: string }>} skillTemplates
 * @param {(template: any, version: string, transform?: (text: string) => string) => Map<string, string>} generateSkillFiles
 * @returns {Map<string, string>} Map of relative paths inside `skills/openspec/` to file contents
 */
export function buildConsolidatedSkillFiles(skillTemplates, generateSkillFiles) {
  const routerEntry = skillTemplates.find((entry) => entry.workflowId === 'router');
  if (!routerEntry) {
    throw new Error('Cannot build consolidated skills.sh bundle: router skill template not found.');
  }
  const workflowEntries = skillTemplates.filter((entry) => entry.workflowId !== 'router');
  const workflowIds = new Set(workflowEntries.map((entry) => entry.workflowId));

  const transformToReferenceLinks = (text) =>
    text.replace(/\/opsx:([a-z-]+)/g, (match, commandId) =>
      workflowIds.has(commandId) ? `references/${commandId}.md` : match
    );

  const referenceEntries = new Map(Object.entries(routerEntry.template.references ?? {}));

  for (const { template, workflowId } of workflowEntries) {
    const localRefs = Object.entries(template.references ?? {});
    const localRefNames = localRefs.map(([file]) => file);
    const body = rewriteLocalReferences(template.instructions, workflowId, localRefNames);
    const workflowDoc = `# ${template.name}\n\n${template.description}\n\n${body.trimEnd()}\n`;
    referenceEntries.set(`${workflowId}.md`, workflowDoc);

    for (const [refFile, refText] of localRefs) {
      referenceEntries.set(
        `${workflowId}-${refFile}`,
        rewriteLocalReferences(refText, workflowId, localRefNames)
      );
    }
  }

  const sortedReferences = Object.fromEntries(
    [...referenceEntries.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  );

  const consolidatedTemplate = {
    ...routerEntry.template,
    name: CONSOLIDATED_SKILL_NAME,
    description: CONSOLIDATED_DESCRIPTION,
    instructions: adaptRouterInstructions(routerEntry.template.instructions),
    references: sortedReferences,
  };

  const generated = generateSkillFiles(consolidatedTemplate, 'skills.sh', transformToReferenceLinks);
  const files = new Map();
  for (const [file, content] of generated) {
    files.set(file, content.replace(/^ {2}generatedBy: .*\n/m, ''));
  }
  return files;
}

/**
 * Remove existing skill subdirectories (clears any renamed/removed skills)
 * while preserving top-level files like README.md. Refuses to run if the tree
 * contains a symlink: deleting one would only unlink it, and a symlinked skill
 * directory would otherwise let later writes land outside the repo.
 */
export function cleanSkillSubdirectories(outDir) {
  mkdirSync(outDir, { recursive: true });
  const entries = readdirSync(outDir, { withFileTypes: true });
  // Reject before deleting anything so a bad tree is left fully intact.
  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      throw new Error(
        `Refusing to generate: ${join(outDir, entry.name)} is a symlink. Remove it and re-run.`
      );
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      rmSync(join(outDir, entry.name), { recursive: true, force: true });
    }
  }
}

/**
 * Create `<outDir>/<dirName>` and return its path, guaranteeing the write
 * target is a real directory contained in outDir — never a path-traversing
 * name and never a symlink that would redirect the write elsewhere.
 */
export function prepareSkillDirectory(outDir, dirName) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(dirName)) {
    throw new Error(`Refusing to generate: unsafe skill directory name ${JSON.stringify(dirName)}`);
  }
  const skillDir = join(outDir, dirName);
  mkdirSync(skillDir, { recursive: true });
  if (!lstatSync(skillDir).isDirectory()) {
    throw new Error(`Refusing to write through ${skillDir}: not a real directory.`);
  }
  return skillDir;
}
