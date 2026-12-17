/**
 * Topic similarity: TF-IDF cosine over the documents of one run.
 * It measures shared vocabulary (same subject), not copied passages, so it is
 * shown for information and never decides the risk level.
 */

type Vector = Map<string, number>;

/** One unit-length TF-IDF vector per document, built from its content terms. */
export function tfidfVectors(documents: string[][]): Vector[] {
  const n = documents.length;
  const counts = documents.map((terms) => {
    const tf = new Map<string, number>();
    for (const term of terms) tf.set(term, (tf.get(term) ?? 0) + 1);
    return tf;
  });

  const documentFrequency = new Map<string, number>();
  for (const tf of counts) {
    for (const term of tf.keys()) documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
  }

  return counts.map((tf) => {
    const vector: Vector = new Map();
    let norm = 0;
    for (const [term, count] of tf) {
      // Smoothed IDF: terms in every document still count a little, so two
      // documents alone in a run can still be compared.
      const idf = Math.log((1 + n) / (1 + documentFrequency.get(term)!)) + 1;
      const weight = count * idf;
      vector.set(term, weight);
      norm += weight * weight;
    }
    norm = Math.sqrt(norm);
    for (const [term, weight] of vector) vector.set(term, weight / norm);
    return vector;
  });
}

/** Cosine of two unit vectors, in [0, 1]. */
export function cosine(a: Vector, b: Vector): number {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [term, weight] of small) {
    const other = large.get(term);
    if (other !== undefined) dot += weight * other;
  }
  return Math.min(1, dot);
}
