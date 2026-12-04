import { describe, it, expect } from 'vitest';
import { validateParticipants } from './seed.ts';

describe('validateParticipants', () => {
  it('rechaza tipos inválidos y nombres duplicados', () => {
    expect(() => validateParticipants([{ name: 'A', type: 'otro' }])).toThrow(/type/);
    expect(() =>
      validateParticipants([
        { name: 'A', type: 'cooperativa' },
        { name: 'A', type: 'cooperativa' },
      ]),
    ).toThrow(/duplicated/);
  });

  it('marca activos por defecto y guarda el orden del archivo', () => {
    expect(
      validateParticipants([
        { name: ' A ', type: 'cooperativa' },
        { name: 'B', type: 'emprendimiento', active: false },
      ]),
    ).toEqual([
      { name: 'A', type: 'cooperativa', active: true, sortOrder: 0 },
      { name: 'B', type: 'emprendimiento', active: false, sortOrder: 1 },
    ]);
  });
});
