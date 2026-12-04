// Ranking with a Bayesian average, so a product with one 5 does not beat
// a product with eighty votes averaging 4.8.
//
//   bayes = (v / (v + m)) * R + (m / (v + m)) * C
//   R = participant average, v = participant votes,
//   C = global average of all votes, m = confidence weight (votes).

export const DEFAULT_M = 5;

/**
 * @param {Array<{id:string,name:string,type:string,votes:number,sum:number,dist:number[]}>} rows
 * @param {number} m
 */
export function rank(rows, m = DEFAULT_M) {
  const totalVotes = rows.reduce((a, r) => a + r.votes, 0);
  const totalSum = rows.reduce((a, r) => a + r.sum, 0);
  const globalAvg = totalVotes ? totalSum / totalVotes : 0;

  const ranked = rows.map((r) => {
    const avg = r.votes ? r.sum / r.votes : null;
    const bayes = r.votes ? (r.votes / (r.votes + m)) * avg + (m / (r.votes + m)) * globalAvg : null;
    return {
      id: r.id,
      name: r.name,
      type: r.type,
      votes: r.votes,
      avg: avg === null ? null : round(avg),
      bayes: bayes === null ? null : round(bayes),
      dist: r.dist,
    };
  });

  ranked.sort((a, b) => {
    if (a.bayes === null && b.bayes === null) return a.name.localeCompare(b.name, 'es');
    if (a.bayes === null) return 1;
    if (b.bayes === null) return -1;
    return b.bayes - a.bayes || b.votes - a.votes || a.name.localeCompare(b.name, 'es');
  });

  let position = 0;
  for (const r of ranked) r.position = r.bayes === null ? null : ++position;

  return {
    m,
    globalAvg: round(globalAvg),
    totalVotes,
    participantsWithVotes: ranked.filter((r) => r.votes > 0).length,
    ranking: ranked,
  };
}

function round(n) {
  return Math.round(n * 100) / 100;
}
