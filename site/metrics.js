// Hold the conditional error rates fixed when changing the class prior.
export function precision(tpr, fpr, prior) {
  const hits = prior * tpr;
  const flagged = hits + (1 - prior) * fpr;
  return flagged ? hits / flagged : null;
}

export function project(tpr, fpr, prior, size) {
  const positive = Math.round(size * prior);
  const tp = Math.round(positive * tpr);
  const fp = Math.round((size - positive) * fpr);
  return {tp, fp, fn: positive - tp, tn: size - positive - fp};
}

// roc() groups equal scores and emits a leading [0,0].
export function precisionRecall(roc, prior) {
  let ap = 0, last = 0;
  const points = [];
  for (const [fpr, recall] of roc) {
    const value = precision(recall, fpr, prior);
    if (value === null) continue;
    ap += (recall - last) * value;
    last = recall;
    points.push([recall, value]);
  }
  return {ap, points};
}

export function calibration(pairs) {
  const bins = Array.from({length:10}, () => ({n:0, sum:0, hits:0}));
  let loss = 0, positives = 0, n = 0;
  for (const [score, label] of pairs) {
    if (score == null) continue;
    const bin = bins[Math.min(9, Math.floor(score * 10))];
    bin.n++;
    bin.sum += score;
    bin.hits += label;
    loss += (score - label) ** 2;
    positives += label;
    n++;
  }
  const share = positives / n;
  return {bins, n, brier:n ? loss / n : null, baseline:n ? share * (1-share) : null};
}
