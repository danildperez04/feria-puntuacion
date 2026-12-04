// CI guard (ADR-0008). Usage: pnpm check:decisions
import { readFile, readdir } from 'node:fs/promises';
import {
  checkAdr,
  checkAdrIndex,
  checkDependencies,
  dependencyNames,
  registeredDependencies,
  type Problem,
} from '../tools/decisions.ts';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const architecture = await readFile('docs/14-arquitectura.md', 'utf8');
const adrFiles = (await readdir('docs/adr')).filter((f) => /^\d{4}-.+\.md$/.test(f)).sort();
const adrNumbers = new Set(adrFiles.map((f) => f.slice(0, 4)));

const problems: Problem[] = [
  ...checkDependencies(dependencyNames(pkg), registeredDependencies(architecture), adrNumbers),
  ...checkAdrIndex(await readFile('docs/adr/README.md', 'utf8'), adrFiles),
];
for (const f of adrFiles)
  problems.push(...checkAdr(`docs/adr/${f}`, await readFile(`docs/adr/${f}`, 'utf8')));

if (problems.length) {
  console.error('Decision checks failed:');
  for (const p of problems) console.error(`  ${p.file}: ${p.message}`);
  console.error('\nSee AGENTS.md §4 and docs/adr/0008-limites-de-los-agentes.md.');
  process.exit(1);
}
console.log(
  `Decision checks passed: ${adrFiles.length} ADRs, ${dependencyNames(pkg).length} dependencies.`,
);
