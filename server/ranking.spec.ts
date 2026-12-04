import { describe, it, expect } from 'vitest';
import { rank, type ScoreRow } from './ranking.ts';

const row = (id: string, scores: number[]): ScoreRow => ({
  id,
  name: id,
  type: 'cooperativa',
  votes: scores.length,
  sum: scores.reduce((a, b) => a + b, 0),
  dist: [1, 2, 3, 4, 5].map((s) => scores.filter((x) => x === s).length),
});

describe('rank (promedio bayesiano)', () => {
  it('un solo 5 no supera a muchos votos altos', () => {
    const many = Array.from({ length: 80 }, (_, i) => (i < 16 ? 4 : 5)); // promedio 4,8
    const result = rank([row('one', [5]), row('many', many), row('low', [2, 3, 2])], 5);
    expect(result.ranking.map((r) => r.id)).toEqual(['many', 'one', 'low']);
    expect(result.ranking[0]?.avg).toBe(4.8);
    expect(result.totalVotes).toBe(84);
  });

  it('deja al final y sin posición a quien no tiene votos', () => {
    const result = rank([row('none', []), row('some', [3])]);
    expect(result.ranking.map((r) => [r.id, r.position])).toEqual([
      ['some', 1],
      ['none', null],
    ]);
    expect(result.ranking[1]?.bayes).toBeNull();
    expect(result.participantsWithVotes).toBe(1);
  });

  it('con m = 0 es el promedio simple', () => {
    const result = rank([row('a', [5]), row('b', [4, 4])], 0);
    expect(result.ranking[0]).toMatchObject({ id: 'a', bayes: 5 });
  });

  it('funciona con una feria sin votos', () => {
    expect(rank([])).toMatchObject({ globalAvg: 0, totalVotes: 0, ranking: [] });
  });
});
