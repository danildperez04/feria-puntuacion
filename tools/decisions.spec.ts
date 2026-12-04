import { describe, it, expect } from 'vitest';
import {
  checkAdr,
  checkAdrIndex,
  checkDependencies,
  dependencyNames,
  registeredDependencies,
} from './decisions.ts';

const architecture = `# Arquitectura

## 8. Dependencias

| Paquete | Uso | Justificación |
| ------- | --- | ------------- |
| \`hono\` | API | ADR-0001 |
| \`vitest\` | Pruebas | ADR-0007 |
| \`stale\` | Ya no se usa | ADR-0001 |

## 9. Otra sección

| \`ignored\` | no cuenta | ADR-0001 |
`;

const adr = (estado: string, propone: string, decide: string) =>
  `# 0009 — Algo\n\n- **Estado:** ${estado}\n- **Fecha:** 2026-12-04\n- **Propone:** ${propone}\n- **Decide:** ${decide}\n`;

describe('dependencias registradas', () => {
  it('lee solo la tabla de la sección 8', () => {
    const rows = registeredDependencies(architecture);
    expect([...rows.keys()]).toEqual(['hono', 'vitest', 'stale']);
  });

  it('detecta dependencias sin registrar, obsoletas o con ADR inexistente', () => {
    const deps = dependencyNames({
      dependencies: { hono: '1' },
      devDependencies: { vitest: '1', zod: '1' },
    });
    const problems = checkDependencies(
      deps,
      registeredDependencies(architecture),
      new Set(['0001', '0007']),
    );
    expect(problems.map((p) => p.message)).toEqual([
      'dependency "zod" is not registered in §8 Dependencias',
      '"stale" is registered but is not in package.json',
    ]);
    const missingAdr = checkDependencies(
      ['hono'],
      new Map([['hono', 'ADR-0042']]),
      new Set(['0001']),
    );
    expect(missingAdr[0]?.message).toContain('missing ADR-0042');
    const noReason = checkDependencies(['hono'], new Map([['hono', 'porque sí']]), new Set());
    expect(noReason[0]?.message).toContain('cites no ADR-NNNN');
  });
});

describe('ADR', () => {
  it('acepta un ADR aprobado por una persona', () => {
    expect(checkAdr('a.md', adr('Aceptada', 'agente (Claude)', 'Danild Pérez'))).toEqual([]);
  });

  it('una propuesta puede estar pendiente de decisión', () => {
    expect(checkAdr('a.md', adr('Propuesta', 'agente (Claude)', 'pendiente'))).toEqual([]);
  });

  it('rechaza un ADR aceptado sin aprobación o aprobado por un agente', () => {
    expect(checkAdr('a.md', adr('Aceptada', 'agente', 'pendiente'))[0]?.message).toContain(
      'must name',
    );
    expect(checkAdr('a.md', adr('Aceptada', 'agente', 'Claude'))[0]?.message).toContain(
      'agent cannot',
    );
    expect(checkAdr('a.md', adr('Aceptada', 'Danild', 'IA'))[0]?.message).toContain('agent cannot');
  });

  it('exige saber quién propuso', () => {
    const sinPropone = '# 0009\n\n- **Estado:** Propuesta\n- **Decide:** pendiente\n';
    expect(checkAdr('a.md', sinPropone)[0]?.message).toContain('Propone');
  });

  it('exige que el índice liste todos los ADR', () => {
    const index = '| [0001](0001-a.md) | A | Aceptada |';
    expect(checkAdrIndex(index, ['0001-a.md', '0002-b.md'])).toEqual([
      { file: 'docs/adr/README.md', message: 'ADR "0002-b.md" is not listed in the index' },
    ]);
  });
});
