const round = value => Math.round(value * 10_000) / 10_000;
export const mean = values => values.length ? round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;

export function differences(rows, reference, observed) {
  const pairs = rows.flatMap(row => {
    const expected = reference(row), actual = observed(row);
    return expected != null && actual != null ? [actual - expected] : [];
  });
  const absolute = pairs.map(Math.abs);
  return { pairs: pairs.length, mae: mean(absolute), bias: mean(pairs),
    withinHalfBand: mean(absolute.map(error => Number(error <= 0.5))),
    withinOneBand: mean(absolute.map(error => Number(error <= 1))) };
}
