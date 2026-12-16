import { describe, it, expect } from 'vitest';
import { parseCsv, toParticipants } from './participants-csv.ts';

const header = 'N°,Emprendimiento o persona,Responsable,Comunidad,Lista de origen';

describe('parseCsv', () => {
  it('quita el BOM y entiende comillas, comas y CRLF', () => {
    const text = `\uFEFFa,b\r\n"x, y","di ""hola"""\r\n`;
    expect(parseCsv(text)).toEqual([
      ['a', 'b'],
      ['x, y', 'di "hola"'],
    ]);
  });

  it('ignora filas vacías y falla si una comilla no se cierra', () => {
    expect(parseCsv('a\n\n,\nb\n')).toEqual([['a'], ['b']]);
    expect(() => parseCsv('"abierta')).toThrow(/quoted/);
  });
});

describe('toParticipants', () => {
  it('toma el nombre visible y el grupo según la lista de origen', () => {
    const rows = parseCsv(
      `${header}\n1,Lácteos Ana,Ana Pérez,Los Ranchos,Participantes lácteos\n` +
        `2,Panadería Lupita,Delbin H.,,Emprendimientos feria\n`,
    );
    expect(toParticipants(rows)).toEqual([
      { name: 'Lácteos Ana', type: 'cooperativa' },
      { name: 'Panadería Lupita', type: 'emprendimiento' },
    ]);
  });

  it('usa el nombre de la persona responsable si el participante no tiene nombre', () => {
    const rows = parseCsv(`${header}\n1,,María Ruiz,Miramar,Participantes lácteos\n`);
    expect(toParticipants(rows)).toEqual([{ name: 'María Ruiz', type: 'cooperativa' }]);
  });

  it('no deja pasar datos personales que no son el nombre visible', () => {
    const rows = parseCsv(`${header}\n1,Lácteos Ana,Ana Pérez,Los Ranchos,Participantes lácteos\n`);
    expect(Object.keys(toParticipants(rows)[0] ?? {})).toEqual(['name', 'type']);
  });

  it('falla ante una lista de origen desconocida, sin nombre o sin columnas', () => {
    expect(() => toParticipants(parseCsv(`${header}\n1,X,,,Otra lista\n`))).toThrow(/line 2/);
    expect(() => toParticipants(parseCsv(`${header}\n1,,,,Participantes lácteos\n`))).toThrow(
      /no name/,
    );
    expect(() => toParticipants(parseCsv('N°,Nombre\n1,X\n'))).toThrow(/no column/);
  });
});
