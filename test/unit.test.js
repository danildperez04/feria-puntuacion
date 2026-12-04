import { describe, it, expect } from 'vitest';
import { rank } from '../server/ranking.js';
import { cell, toCsv, formatDate } from '../server/csv.js';
import { validateParticipants } from '../server/seed.js';

const row = (id, scores) => ({
  id,
  name: id,
  type: 'cooperativa',
  votes: scores.length,
  sum: scores.reduce((a, b) => a + b, 0),
  dist: [1, 2, 3, 4, 5].map((s) => scores.filter((x) => x === s).length),
});

describe('rank', () => {
  it('a single 5 does not beat many high votes', () => {
    const many = Array(80).fill(5).map((s, i) => (i < 16 ? 4 : s)); // avg 4.8
    const result = rank([row('one', [5]), row('many', many), row('low', [2, 3, 2])], 5);
    expect(result.ranking.map((r) => r.id)).toEqual(['many', 'one', 'low']);
    expect(result.ranking[0].avg).toBe(4.8);
    expect(result.totalVotes).toBe(84);
  });

  it('puts participants without votes last with no position', () => {
    const result = rank([row('none', []), row('some', [3])]);
    expect(result.ranking.map((r) => [r.id, r.position])).toEqual([
      ['some', 1],
      ['none', null],
    ]);
    expect(result.ranking[1].bayes).toBeNull();
    expect(result.participantsWithVotes).toBe(1);
  });

  it('m = 0 is the plain average', () => {
    const result = rank([row('a', [5]), row('b', [4, 4])], 0);
    expect(result.ranking[0]).toMatchObject({ id: 'a', bayes: 5 });
  });

  it('handles an empty fair', () => {
    expect(rank([])).toMatchObject({ globalAvg: 0, totalVotes: 0, ranking: [] });
  });
});

describe('csv', () => {
  it('starts with a BOM and uses CRLF', () => {
    const out = toCsv(['a', 'b'], [[1, 'x']]);
    expect(out.startsWith('﻿')).toBe(true);
    expect(out).toBe('﻿a,b\r\n1,x\r\n');
  });

  it('quotes commas, quotes and new lines', () => {
    expect(cell('a,b')).toBe('"a,b"');
    expect(cell('say "hi"')).toBe('"say ""hi"""');
    expect(cell('two\nlines')).toBe('"two\nlines"');
  });

  it('neutralises spreadsheet formulas', () => {
    expect(cell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(cell('+1')).toBe("'+1");
    expect(cell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(cell(-3)).toBe('-3'); // numbers are not text formulas
  });

  it('formats dates in the given time zone', () => {
    expect(formatDate('2026-12-18T16:30:00Z', 'America/Managua')).toBe('2026-12-18 10:30:00');
    expect(formatDate('2026-12-18T16:30:00Z', 'UTC')).toBe('2026-12-18 16:30:00');
  });
});

describe('participants file', () => {
  it('rejects bad types and duplicates', () => {
    expect(() => validateParticipants([{ name: 'A', type: 'otro' }])).toThrow(/type/);
    expect(() =>
      validateParticipants([
        { name: 'A', type: 'cooperativa' },
        { name: 'A', type: 'cooperativa' },
      ]),
    ).toThrow(/duplicated/);
  });
});
