import {precision, project, precisionRecall, calibration} from './metrics.js';

const $ = id => document.getElementById(id);
const num = x => x.toLocaleString('en-US');
const terms = {
  'Decision model':'Clef Flash scores predefined answers to questions about the skill instructions.',
  'Targeted max':'Highest of five risk scores from separate calls. A high score on any one check can trigger a flag.',
  'Targeted logreg':'Logistic regression learns weights for the five scores on training skills and converts their weighted sum plus an intercept to a value between zero and one.',
  'Targeted, one call':'Maximum of five risk scores returned together in a single call.',
  'Generic question':'One question asking whether the skill is malicious.',
  'Threshold':'Flag a skill if its score meets or exceeds the cutoff. The operating-point table identifies the source of each cutoff.',
  'Recall (TPR)':'Fraction of malicious skills flagged.',
  'False positive rate (FPR)':'Fraction of benign skills flagged.',
  'Precision':'Fraction of flagged skills that are malicious.',
  'Prevalence':'Fraction of skills that are malicious before screening.',
  'Average precision (AP)':'Precision averaged over increases in recall as the threshold falls.',
  'ROC and AUROC':'The ROC curve plots recall against false positive rate. Its area measures ranking quality, with ties worth half credit.',
  'Calibration':'Agreement between predicted scores and observed label frequencies.',
  'Brier score':'Average squared difference between the score and the label, zero for benign and one for malicious.',
  'Source-disjoint':'Test sources are held out of fitting.',
  'Structurally disjoint':'This protocol also separates examples by structure.',
  'SkillHarm':'A source of examples where relevant files can be missing from the text seen by the model.'
};

export function explain(name) {
  return terms[name] ? `<abbr title="${terms[name]}">${name}</abbr>` : name;
}

function plot(aria, marks, xLabel, yLabel) {
  const ticks = [0,.25,.5,.75,1].map(t => `
    <line class="grid" x1="48" x2="388" y1="${252-220*t}" y2="${252-220*t}"/>
    <text x="41" y="${256-220*t}" text-anchor="end">${100*t}%</text>
    <text x="${48+340*t}" y="270" text-anchor="middle">${t}</text>`).join('');
  return `<svg role="img" aria-label="${aria}" viewBox="0 0 414 300">
    <text x="48" y="16" class="lbl">${yLabel}</text>${ticks}
    <text x="218" y="294" text-anchor="middle" class="lbl">${xLabel}</text>
    <g transform="translate(48 252)">${marks}</g></svg>`;
}

function dot(x,y,title) {
  return `<circle cx="${340*x}" cy="${-220*y}" r="5" fill="var(--mal)" stroke="var(--surface)"><title>${title}</title></circle>`;
}

export function setupAnalysis({S, writeURL, K, NAME, SK, v, stats, source, roc, pc, f3, composition}) {
  const cache = new Map();
  function cached(key, build) {
    const id = S.p + ':' + key;
    if (!cache.has(id)) cache.set(id, build());
    return cache.get(id);
  }
  const measures = K.slice(0,9);
  const glossary = () => {
    const query = $('term').value.trim().toLowerCase();
    $('definitions').innerHTML = Object.entries(terms)
      .filter(([k,v]) => (k+' '+v).toLowerCase().includes(query))
      .map(([k,v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') || '<dd>No matching terms.</dd>';
  };
  $('term').oninput = glossary;
  glossary();

  function simulate() {
    let table = '<table class="ops compact"><thead><tr><th>Method</th><th>AP</th><th>Precision at cutoff</th></tr></thead><tbody>';
    for (const k of K) {
      const s = stats(k);
      const n = s.tp+s.fp+s.fn+s.tn;
      const q = S.prior === 'observed' ? (s.tp+s.fn)/n : Number(S.prior);
      const {ap,points} = cached('pr:'+k+':'+q, () => precisionRecall(roc(k),q));
      const ppv = precision(s.tpr,s.fpr,q);
      const active = k === S.approach;
      table += `<tr class="${active?'chosen':''}"><td>${explain(NAME[k])}</td><td>${f3(ap)}</td><td>${pc(ppv)}</td></tr>`;
      if (!active) continue;
      const counts = project(s.tpr,s.fpr,q,Number(S.size));
      const outcomes = [['Detected',counts.tp],['False alarms',counts.fp],['Missed',counts.fn],['Correctly cleared',counts.tn]];
      $('projection').innerHTML = `<div class="forecast">${outcomes.map(([label,count]) =>
        `<div>${label}<strong>${num(count)}</strong></div>`).join('')}</div>
        <p><b>${num(counts.tp+counts.fp)} projected alerts</b> · ${ppv===null?'Precision undefined because nothing was flagged':pc(ppv)+' expected precision'} · ${pc(s.prec)} observed precision</p>
        <span class="sub">${source(k)} cutoff · ${pc(q)} malicious · rates from ${num(n)} scored skills</span>`;
      const path = cached('path:'+k+':'+q, () => points.map(([x,y],i) =>
        (i?'L':'M')+(340*x).toFixed(2)+' '+(-220*y).toFixed(2)).join(''));
      $('pr-plot').innerHTML = plot(NAME[k]+' precision and recall',
        `<path class="ref" d="M0 ${-220*q}h340"/><path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2"/>`+
        (ppv===null?'':dot(s.tpr,ppv,NAME[k])), 'Recall','Precision');
      $('pr-read').textContent = NAME[k]+' · '+pc(s.tpr)+' recall · '+pc(ppv)+' precision';
    }
    $('ap').innerHTML = table+'</tbody></table>';
  }

  function reliability() {
    const method = S.inspect;
    $('meaning').textContent = method==='logreg' ? terms['Targeted logreg'] :
      ['max','ast10'].includes(method) ? 'A maximum over five checks has no automatic probability interpretation.' :
      method==='generic' ? 'This is the decision model’s answer score for the broad question.' :
      'This check scores one specific risk. This chart compares that score with the broader malicious label.';
    const results = measures.map(k => cached('cal:'+k, () => calibration(SK().map(s=>[v(s,k),s[1]]))));
    const selected = results[measures.indexOf(method)];
    let marks = '<path class="ref" d="M0 0L340 -220"/>';
    let rows = '';
    selected.bins.forEach(({n,sum,hits},i) => {
      if (n) marks += dot(sum/n,hits/n,n+' skills · '+pc(hits/n)+' malicious');
      rows += `<tr><td>${i*10}–${(i+1)*10}%</td><td>${n}</td><td>${n?f3(sum/n):'–'}</td><td>${n?pc(hits/n):'–'}</td></tr>`;
    });
    $('reliability-plot').innerHTML = plot('Observed malicious share by mean score',marks,'Mean score','Observed malicious share')+
      '<p class="sub">Above the diagonal, the observed share exceeds the score. Small groups give less stable estimates. Each interval includes its lower edge. The last includes 1.</p>';
    $('bins').innerHTML = '<table class="ops compact"><thead><tr><th>Score</th><th>Count</th><th>Mean</th><th>Malicious</th></tr></thead><tbody>'+rows+'</tbody></table>';
    $('brier').innerHTML = '<table class="ops"><thead><tr><th>Method</th><th>Scored</th><th>Brier</th><th>Constant reference</th></tr></thead><tbody>'+
      measures.map((k,i)=>`<tr class="${k===method?'chosen':''}"><td>${explain(NAME[k])}</td><td>${results[i].n}</td><td>${f3(results[i].brier)}</td><td>${f3(results[i].baseline)}</td></tr>`).join('')+'</tbody></table>';
  }

  function draw() {
    simulate();
    reliability();
    if (!composition?.[S.p]) {
      $('composition').textContent = 'Class counts are unavailable for this test set.';
      return;
    }
    $('composition').innerHTML = Object.entries(composition[S.p]).map(([part,{malicious,total}])=>
      `<div><b>${part}</b> · ${malicious} malicious / ${total-malicious} benign · ${pc(malicious/total)} malicious
       <div class="mix"><span style="width:${100*malicious/total}%"></span></div></div>`).join('');
  }
  for (const id of ['approach','inspect','prior','size']) {
    const control = $(id);
    if (!control.options.length) {
      for (const k of id==='inspect'?measures:K) control.add(new Option(NAME[k],k));
      if ((id==='inspect'?measures:K).includes(S[id])) control.value=S[id];
      else S[id]=control.value='logreg';
    }
    control.value = S[id];
    control.onchange = () => {
      S[id] = control.value;
      if (id==='inspect') reliability();
      else simulate();
      writeURL();
    };
  }
  return {draw,simulate};
}
