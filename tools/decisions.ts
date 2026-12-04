// Checks that keep decisions visible and owned by a person (ADR-0008):
//  1. every dependency in package.json is listed in docs/14-arquitectura.md §8 with a
//     an ADR that exists, and nothing stale is listed;
//  2. every ADR says who proposed it, and an accepted ADR names the person who approved it,
//     who cannot be an agent;
//  3. the ADR index lists every ADR file.

export interface Problem {
  file: string;
  message: string;
}

/** Names that identify an AI agent rather than a person. */
const AGENT_NAMES =
  /\b(claude|agente|agent|ia|ai|copilot|codex|opencode|hermes|cursor|gpt|gemini)\b/i;

export function dependencyNames(pkg: {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}): string[] {
  return [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})].sort();
}

/** Rows of the "## 8. Dependencias" table: | `name` | use | justification |. */
export function registeredDependencies(architecture: string): Map<string, string> {
  const section = architecture.split(/^## 8\. Dependencias\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  const rows = new Map<string, string>();
  for (const line of section.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    const name = /^`([^`]+)`$/.exec(cells[1] ?? '')?.[1];
    if (name) rows.set(name, cells[3] ?? '');
  }
  return rows;
}

export function checkDependencies(
  deps: string[],
  registered: Map<string, string>,
  adrNumbers: Set<string>,
): Problem[] {
  const file = 'docs/14-arquitectura.md';
  const problems: Problem[] = [];
  for (const dep of deps) {
    const why = registered.get(dep);
    if (why === undefined) {
      problems.push({ file, message: `dependency "${dep}" is not registered in §8 Dependencias` });
      continue;
    }
    const adrs = [...why.matchAll(/ADR-(\d{4})/g)].map((m) => m[1] ?? '');
    if (!adrs.length) problems.push({ file, message: `dependency "${dep}" cites no ADR-NNNN` });
    for (const n of adrs) {
      if (!adrNumbers.has(n))
        problems.push({ file, message: `dependency "${dep}" cites missing ADR-${n}` });
    }
  }
  for (const dep of registered.keys()) {
    if (!deps.includes(dep)) {
      problems.push({ file, message: `"${dep}" is registered but is not in package.json` });
    }
  }
  return problems;
}

function field(adr: string, name: string): string | undefined {
  return new RegExp(`^- \\*\\*${name}:\\*\\*(.*)$`, 'm').exec(adr)?.[1]?.trim();
}

export function checkAdr(file: string, adr: string): Problem[] {
  const problems: Problem[] = [];
  const status = field(adr, 'Estado');
  const proposes = field(adr, 'Propone');
  const decides = field(adr, 'Decide');
  if (!status) problems.push({ file, message: 'missing "Estado"' });
  if (!proposes) problems.push({ file, message: 'missing "Propone" (person or agent)' });
  if (status?.startsWith('Aceptada')) {
    if (!decides || /pendiente/i.test(decides)) {
      problems.push({
        file,
        message: 'accepted ADR must name the person who approved it in "Decide"',
      });
    } else if (AGENT_NAMES.test(decides)) {
      problems.push({ file, message: `an agent cannot approve an ADR ("Decide: ${decides}")` });
    }
  }
  return problems;
}

export function checkAdrIndex(index: string, adrFiles: string[]): Problem[] {
  return adrFiles
    .filter((f) => !index.includes(`(${f})`))
    .map((f) => ({ file: 'docs/adr/README.md', message: `ADR "${f}" is not listed in the index` }));
}
