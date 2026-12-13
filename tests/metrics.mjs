import assert from 'node:assert/strict';
import {precision, project, precisionRecall, calibration} from '../site/metrics.js';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-10, a+' != '+b);
close(precision(.6,.1,.1),.4);
assert.equal(precision(0,0,.1),null);
assert.deepEqual(project(.6,.1,.1,1000),{tp:60,fp:90,fn:40,tn:810});
const perfect = [[0,0],[0,1],[1,1]];
close(precisionRecall(perfect,.01).ap,1);
close(precisionRecall([[0,0],[1,1]],.01).ap,.01);
close(precisionRecall([[0,0],[0,.5],[.5,.5],[1,1]],.5).ap,.75);
const c = calibration([[0,0],[1,1],[.5,1],[null,0],[.1,0]]);
assert.equal(c.n,4);
close(c.brier,.065);
close(c.baseline,.25);
assert.equal(c.bins[9].hits,1);
assert.equal(c.bins[1].n,1);
assert.equal(calibration([[null,1]]).brier,null);

// Reproduce both dashboard scenarios directly from the published scores.
import {readFileSync} from 'node:fs';
const groups = JSON.parse(readFileSync(new URL('../site/data.json',import.meta.url))).protocols;
for (const [id, projected, observed] of [['sd','3.6','85.0'],['msd','8.3','96.8']]) {
  const {skills,thresholds} = groups[id];
  const rates = [1,0].map(y => {
    const group = skills.filter(r => r.y===y && r.s.logreg!=null);
    return group.filter(r => r.s.logreg>=thresholds.logreg.fpr05).length/group.length;
  });
  const scored = skills.filter(r => r.s.logreg!=null);
  const share = scored.filter(r=>r.y).length/scored.length;
  assert.equal((100*precision(...rates,.01)).toFixed(1),projected);
  assert.equal((100*precision(...rates,share)).toFixed(1),observed);
}
