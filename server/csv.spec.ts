import { describe, it, expect } from 'vitest';
import { cell, toCsv, formatDate } from './csv.ts';

describe('csv', () => {
  it('empieza con BOM y usa CRLF', () => {
    expect(toCsv(['a', 'b'], [[1, 'x']])).toBe('\uFEFFa,b\r\n1,x\r\n');
  });

  it('pone entre comillas las comas, comillas y saltos de línea', () => {
    expect(cell('a,b')).toBe('"a,b"');
    expect(cell('say "hi"')).toBe('"say ""hi"""');
    expect(cell('two\nlines')).toBe('"two\nlines"');
  });

  it('neutraliza las fórmulas de hoja de cálculo', () => {
    expect(cell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(cell('+1')).toBe("'+1");
    expect(cell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(cell(-3)).toBe('-3'); // los números no son fórmulas de texto
  });

  it('formatea las fechas en la zona horaria indicada', () => {
    expect(formatDate('2026-12-18T16:30:00Z', 'America/Managua')).toBe('2026-12-18 10:30:00');
    expect(formatDate('2026-12-18T16:30:00Z', 'UTC')).toBe('2026-12-18 16:30:00');
  });
});
