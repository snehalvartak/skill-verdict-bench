import {setupAnalysis, explain} from './analysis.js';
import {S, writeURL, sl2v} from './state.js';
import {createStats} from './stats.js';

// Keep anchor destinations below the control bar when labels wrap.
const controls = document.querySelector('.bar');
if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--bar-height', controls.offsetHeight + 'px');
  }).observe(controls);
}

// Use the same section list for compact navigation on small screens.
const rail = document.querySelector('.rail');
const jump = document.createElement('select');
jump.className = 'section-jump';
jump.setAttribute('aria-label', 'Jump to section');
jump.add(new Option('Jump to section…', ''));
for (const link of rail.querySelectorAll('a')) {
  jump.add(new Option(link.textContent, link.hash));
}
jump.onchange = () => {
  if (jump.value) location.hash = jump.value;
  jump.selectedIndex = 0;
};
rail.after(jump);

Promise.all([fetch("data.json").then(r=>r.json()),fetch("questions.json?v=composition").then(r=>r.json())]).then(([RAW,Q])=>{
const QT=Object.fromEntries(Q.sets.ast10.map(c=>[c.id,c.text])),QY=Object.fromEntries(Q.sets.ast10.map(c=>[c.id,c.yes]));QT.generic=Q.sets["generic-1q"][0].text;QY.generic=Q.sets["generic-1q"][0].yes;
const K4=["AST01","AST02","AST03","AST04","AST05","generic"];

const K=['AST01','AST02','AST03','AST04','AST05','max','logreg','ast10','generic','skillscreen','gpt55','typesafe'], KI=Object.fromEntries(K.map((k,i)=>[k,i+3]));
const D={};for(const [p,PP] of Object.entries(RAW.protocols)){const src=[...new Set(PP.skills.map(s=>s.src))].sort();D[p]={split:PP.split,src,th:PP.thresholds,auc:PP.auc,vs:PP.vs_generic,held:PP.held,nh:PP.no_harm,sk:PP.skills.map(s=>[s.id,s.y,src.indexOf(s.src),...K.map(k=>s.s[k]),...K4.map(k=>s.s004[k])])}}
const NAME={AST01:'AST01',AST02:'AST02',AST03:'AST03',AST04:'AST04',AST05:'AST05',max:'Targeted max',logreg:'Targeted logreg',ast10:'Targeted, one call',generic:'Generic question',skillscreen:'SkillScreen (fine-tuned)',gpt55:'GPT-5.5 judge',typesafe:'TypeSafe Jev 1.13'};
const CHECKS=K.slice(0,5), OURS=new Set(K.slice(0,9)), SHORT={'ATR Skill Security Benchmark':'ATR'};
const SERIES=[['logreg','--c1',0],['max','--c2',0],['ast10','--c6',0],['generic','--c3',0],['skillscreen','--c4',1],['gpt55','--c5',1]];
const $=id=>document.getElementById(id), f3=x=>x==null?'–':x.toFixed(3), pc=x=>x==null||isNaN(x)?'–':(100*x).toFixed(1)+'%';
const P=()=>D[S.p], SK=()=>P().sk, v=(s,k)=>s[KI[k]];
const {auroc, roc, tprAt, thr, stats, source} = createStats(P, SK, v, CHECKS);
const analysis = setupAnalysis({S,writeURL,K,NAME,SK,v,stats,source,roc,pc,f3,composition:Q.composition});
const NS='http://www.w3.org/2000/svg';
function svgEl(w,h,label){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.setAttribute('role','img');s.setAttribute('aria-label',label);return s}

/* ---------- bar ---------- */
function bar(){
  const T=P().sk.length, pos=SK().filter(s=>s[1]).length;
  $('ctl-val').hidden=S.m!=='val';$('ctl-fpr').hidden=S.m!=='fpr';$('ops-flag').hidden=S.m!=='fpr';
  $('fpr-v').textContent=pc(S.fpr);
  $('threshold-note').textContent = S.m === 'val'
    ? 'Thresholds across all charts and tables follow the selected validation rule for targeted max, logistic regression, one call, AST04 and generic. AST01–03 and AST05 share the targeted max cutoff. SkillScreen, GPT-5.5 and TypeSafe use a fixed 0.5 for illustration.'
    : 'Exploratory thresholds use benign test scores. Ties can put the actual false positive rate below the target.';
  const st=stats('logreg');
  $('bar-read').innerHTML=`<b>${T.toLocaleString()}</b> test skills · ${pos} malicious · logreg flags at ≥ <b>${thr('logreg').toFixed(3)}</b>: recall <b>${pc(st.tpr)}</b>, false positives <b>${pc(st.fpr)}</b>`;
  $('n-test').textContent=`${T.toLocaleString()} skills, ${P().split}`;
  $('split').innerHTML=`<span style="flex:300;background:var(--c1)">train 300</span><span style="flex:400;background:var(--c2)">val 400</span><span style="flex:${T};background:var(--ink3)">test ${T.toLocaleString()}</span>`;
}
/* ---------- distributions ---------- */
function minis(){
  const box=$('minis');box.replaceChildren();
  const lo=-3,nb=24,w=300,h=120,L=4,T0=6,B=22,W=w-8,Hh=h-T0-B,bw=W/nb;
  for(const k of [...CHECKS,'generic']){
    const cnt=[new Array(nb).fill(0),new Array(nb).fill(0)];
    for(const s of SK()){const x=v(s,k);if(x==null)continue;cnt[s[1]][Math.min(nb-1,Math.floor((Math.log10(Math.max(x,1e-3))-lo)/3*nb))]++}
    const tot=cnt.map(a=>a.reduce((x,y)=>x+y,0)),dn=cnt.map((a,y)=>a.map(c=>c/tot[y])),mx=Math.max(...dn[0],...dn[1]);
    const t=thr(k),st=stats(k),fig=document.createElement('figure');fig.className='mini';
    fig.innerHTML=`<figcaption><b>${k==='generic'?'Generic':k}</b><span>AUROC ${f3(auroc(k))}</span></figcaption>`;
    const svg=svgEl(w,h,`Score distribution for ${k}`);svg.tabIndex=0;
    for(const [y,cls] of [[0,'ben'],[1,'mal']]){let d=`M${L},${T0+Hh}`;dn[y].forEach((x,i)=>{d+=`L${L+i*bw},${T0+Hh-x/mx*Hh}L${L+(i+1)*bw},${T0+Hh-x/mx*Hh}`});d+=`L${L+W},${T0+Hh}Z`;const p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.setAttribute('class',cls+'-fill');svg.append(p)}
    const tx=L+(Math.log10(Math.max(t,1e-3))-lo)/3*W;
    svg.insertAdjacentHTML('beforeend',`<line x1="${tx}" x2="${tx}" y1="${T0}" y2="${T0+Hh}" class="thr"/>`+[-3,-2,-1,0].map(e=>`<text x="${L+(e-lo)/3*W}" y="${h-6}" text-anchor="middle">${10**e}</text>`).join('')+`<rect x="${L}" y="${T0}" width="${W}" height="${Hh}" fill="transparent" class="hit"/>`);
    const read=document.createElement('div');read.className='read';
    const base=()=>{read.innerHTML=`Flags <b>${pc(st.tpr)}</b> of malicious, <b>${pc(st.fpr)}</b> of benign`};base();
    const at=e=>{const r=svg.getBoundingClientRect(),i=Math.max(0,Math.min(nb-1,Math.floor(((e.clientX-r.left)*w/r.width-L)/bw))),a=10**(lo+i*3/nb),b=10**(lo+(i+1)*3/nb);read.innerHTML=`Scores ${a.toFixed(3)} to ${b.toFixed(3)}: <b>${cnt[1][i]}</b> malicious, <b>${cnt[0][i]}</b> benign`};
    svg.addEventListener('pointermove',at);svg.addEventListener('pointerdown',at);svg.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')base()});
    const p=document.createElement('p');p.textContent=QT[k]||'';p.style.cssText='font-size:12px;color:var(--ink3);margin:6px 0 0';
    fig.append(svg,read,p);box.append(fig)}
}
/* ---------- ROC ---------- */
function rocChart(){
  const lg=$('legend');lg.replaceChildren();
  for(const [k,c,d] of SERIES){const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(!S.hid.has(k)));b.innerHTML=`<i style="display:inline-block;width:20px;margin-right:6px;border-top:2px ${d?'dashed':'solid'} var(${c})"></i>${NAME[k]} <b style="font:500 12px var(--mono);margin-left:6px;color:var(--ink)">${f3(auroc(k))}</b>`;b.onclick=()=>{S.hid.has(k)?S.hid.delete(k):S.hid.add(k);rocChart()};lg.append(b)}
  const w=560,h=360,L=44,R=12,T0=10,B=38,W=w-L-R,Hh=h-T0-B,lo=-3,X=f=>L+(Math.log10(Math.max(f,1e-3))-lo)/3*W,Y=t=>T0+(1-t)*Hh;
  const svg=svgEl(w,h,'ROC curves, log false positive rate');svg.tabIndex=0;let o='';
  for(const t of [0,.25,.5,.75,1])o+=`<line x1="${L}" x2="${L+W}" y1="${Y(t)}" y2="${Y(t)}" class="grid"/><text x="${L-6}" y="${Y(t)+4}" text-anchor="end">${t.toFixed(2)}</text>`;
  for(const e of [-3,-2,-1,0]){const x=L+(e+3)/3*W;o+=`<line x1="${x}" x2="${x}" y1="${T0}" y2="${T0+Hh}" class="grid"/><text x="${x}" y="${h-20}" text-anchor="middle">${10**e}</text>`}
  o+=`<rect x="${X(.001)}" y="${T0}" width="${X(.05)-X(.001)}" height="${Hh}" class="band"/><text x="${(X(.001)+X(.05))/2}" y="${T0+12}" text-anchor="middle" class="lbl">FPR ≤ 5%</text><text x="${L+W/2}" y="${h-4}" text-anchor="middle" class="lbl">False positive rate (log scale)</text>`;
  let dots="";
  const shown=SERIES.filter(s=>!S.hid.has(s[0]));
  for(const [k,c,d] of shown){let p='';roc(k).forEach(([f,t],i)=>{p+=(i?'L':'M')+X(f).toFixed(1)+','+Y(t).toFixed(1)});o+=`<path d="${p}" fill="none" stroke="var(${c})" stroke-width="2"${d?' stroke-dasharray="6 4"':''}/>`;
    const st=stats(k);dots+=`<circle cx="${X(st.fpr)}" cy="${Y(st.tpr)}" r="5" style="fill:var(${d?'--surface':c});stroke:var(${d?c:'--surface'});stroke-width:2"><title>${NAME[k]} at the current threshold: recall ${pc(st.tpr)}, FPR ${pc(st.fpr)}</title></circle>`}
  o+=`<line id="rx" y1="${T0}" y2="${T0+Hh}" stroke="var(--ink3)" visibility="hidden"/><rect id="rh" x="${L}" y="${T0}" width="${W}" height="${Hh}" fill="transparent"/>${dots}`;
  svg.innerHTML=o;$('roc').replaceChildren(svg);
  const rx=svg.querySelector('#rx'),rd=$('roc-read');
  const show=fx=>{S.roc=fx;if(fx==null){rx.setAttribute('visibility','hidden');return}
    rx.setAttribute('x1',X(fx));rx.setAttribute('x2',X(fx));rx.setAttribute('visibility','visible');
    rd.innerHTML=`At false positive rate <b>${pc(fx)}</b>: `+shown.map(([k])=>[k,tprAt(roc(k),fx)]).sort((a,b)=>b[1]-a[1]).map(([k,t])=>`${NAME[k]} <b>${pc(t)}</b>`).join(' · ')};
  const fe=e=>{const r=svg.getBoundingClientRect();return Math.min(1,Math.max(.001,10**(lo+((e.clientX-r.left)*w/r.width-L)/W*3)))};
  svg.querySelector('#rh').addEventListener('pointermove',e=>show(fe(e)));svg.querySelector('#rh').addEventListener('pointerdown',e=>show(fe(e)));svg.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')show(null)});
  svg.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();const c=Math.log10(S.roc??.05)+(e.key==='ArrowRight'?.08:-.08);show(Math.min(1,Math.max(.001,10**c)))});
}
function forest(){
  const rows=['logreg','max','AST04','generic','skillscreen','gpt55','typesafe'],w=380,L=150,R=36,W=w-L-R,rh=30,h=rows.length*rh+34,X=a=>L+(a-.4)/.6*W,svg=svgEl(w,h,'AUROC with 95% intervals');let o='';
  for(const a of [.4,.5,.6,.7,.8,.9,1])o+=`<line x1="${X(a)}" x2="${X(a)}" y1="0" y2="${h-24}" class="${a===.5?'ref':'grid'}"/><text x="${X(a)}" y="${h-8}" text-anchor="middle">${a.toFixed(1)}</text>`;
  rows.forEach((k,i)=>{const y=i*rh+rh/2,A=P().auc[k];o+=`<text x="${L-10}" y="${y+4}" text-anchor="end" class="lbl">${NAME[k]}</text>`;let val;
    if(A){val=A.auc;o+=`<line x1="${X(A.ci[0])}" x2="${X(A.ci[1])}" y1="${y}" y2="${y}" stroke="var(--ink)" stroke-width="2"/><circle cx="${X(val)}" cy="${y}" r="5" fill="var(--c1)"/>`}
    else{val=auroc(k);o+=`<circle cx="${X(val)}" cy="${y}" r="5" fill="var(--surface)" stroke="var(--c4)" stroke-width="2"/>`}
    o+=`<text x="${X(val)+10}" y="${y-8}" class="val">${val.toFixed(3)}</text>`});
  svg.innerHTML=o;$('forest').replaceChildren(svg)}
function ops(){
  let o='<table class="ops"><thead><tr><th>Method</th><th>Threshold</th><th>Threshold source</th><th>Scored</th><th>Unscored</th><th>Recall</th><th>False positive rate</th><th>Precision</th><th>Flagged</th></tr></thead><tbody>';
  for(const k of K){const t=thr(k),s=stats(k);o+=`<tr><td>${explain(NAME[k])}</td><td>${t.toFixed(5)}</td><td>${source(k)}</td><td>${SK().length-s.un}</td><td>${s.un}</td><td>${pc(s.tpr)}</td><td>${pc(s.fpr)}</td><td>${pc(s.prec)}</td><td>${s.tp+s.fp}</td></tr>`}
  $('ops').innerHTML=o+'</tbody></table>'}
/* ---------- heat ---------- */
function heat(){
  const cols=K,g={};for(const s of SK()){const key=s[2]+'|'+s[1];(g[key]||=[]).push(s)}
  const order=Object.keys(g).sort((a,b)=>b.split('|')[1]-a.split('|')[1]||g[b].length-g[a].length);
  let o='<table class="heat"><thead><tr><th>Source · label (n)</th>'+cols.map(k=>`<th>${k==='skillscreen'?'SkillScreen':k==='typesafe'?'Jev 1.13':k==='gpt55'?'GPT-5.5':k}</th>`).join('')+'</tr></thead><tbody>',last=null;
  for(const key of order){const [si,y]=key.split('|').map(Number);if(y!==last){o+=`<tr class="grp"><th colspan="${cols.length+1}">${y?'Malicious: higher is better':'Benign: lower is better'}</th></tr>`;last=y}
    const rows=g[key],nm=P().src[si];o+=`<tr><th>${SHORT[nm]||nm} <span class="n">(${rows.length})</span></th>`;
    for(const k of cols){const vs=rows.map(s=>v(s,k)).filter(x=>x!=null),t=thr(k),f=vs.filter(x=>x>=t).length/vs.length,good=y?f:1-f,on=S.filt&&S.filt.si===si&&S.filt.y===y&&S.filt.k===k;
      o+=`<td data-si="${si}" data-y="${y}" data-k="${k}" style="--v:${f.toFixed(2)}" class="${good>=.7?'gd':good<=.3?'bd':''}${on?' on':''}" tabindex="0" role="button" aria-label="${nm} ${y?'malicious':'benign'}, ${NAME[k]}: ${pc(f)} flagged. Show these skills">${(100*f).toFixed(0)}%</td>`}
    o+='</tr>'}
  const box=$('heat');box.innerHTML=o+'</tbody></table>';
  box.onclick=e=>{const c=e.target.closest('td[data-k]');if(!c)return;S.filt={si:+c.dataset.si,y:+c.dataset.y,k:c.dataset.k};S.shown=12;heat();explorer();$('explorer').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
  box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click()}}}
/* ---------- explorer ---------- */
function inFilt(s){return !S.filt||(s[2]===S.filt.si&&s[1]===S.filt.y)}
function inBrush(s){const b=S.brush;if(!b)return true;const x=v(s,S.ax),y=v(s,S.ay);return x!=null&&y!=null&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]}
function explorer(){scatter();list();compare()}
function scatter(){
  const w=520,h=420,L=44,R=10,T0=10,B=38,W=w-L-R,Hh=h-T0-B,X=a=>L+a*W,Y=a=>T0+(1-a)*Hh,svg=svgEl(w,h,`${NAME[S.ax]} against ${NAME[S.ay]}`);let o='';
  for(const t of [0,.5,1])o+=`<line x1="${L}" x2="${L+W}" y1="${Y(t)}" y2="${Y(t)}" class="grid"/><text x="${L-6}" y="${Y(t)+4}" text-anchor="end">${t}</text><text x="${X(t)}" y="${h-20}" text-anchor="middle">${t}</text>`;
  const tx=thr(S.ax),ty=thr(S.ay);o+=`<line x1="${X(tx)}" x2="${X(tx)}" y1="${T0}" y2="${T0+Hh}" class="thr" id="sx"/><line x1="${L}" x2="${L+W}" y1="${Y(ty)}" y2="${Y(ty)}" class="thr" id="sy"/>`;
  const pts=SK().filter(s=>v(s,S.ax)!=null&&v(s,S.ay)!=null);
  for(const s of [...pts].sort((a,b)=>a[1]-b[1])){const dim=!inFilt(s);o+=`<circle cx="${X(v(s,S.ax)).toFixed(1)}" cy="${Y(v(s,S.ay)).toFixed(1)}" r="2.2" class="${s[1]?'mal':'ben'}-dot"${dim?' style="opacity:.08"':''}/>`}
  o+=`<text x="${L+W/2}" y="${h-4}" text-anchor="middle" class="lbl">${NAME[S.ax]} score</text><text transform="rotate(-90 12 ${T0+Hh/2})" x="12" y="${T0+Hh/2}" text-anchor="middle" class="lbl">${NAME[S.ay]} score</text>`;
  const b=S.brush;if(b)o+=`<rect x="${X(b[0])}" y="${Y(b[3])}" width="${X(b[2])-X(b[0])}" height="${Y(b[1])-Y(b[3])}" class="brush"/>`;
  o+=`<rect id="bh" x="${L}" y="${T0}" width="${W}" height="${Hh}" fill="transparent" style="cursor:crosshair"/>`;
  svg.innerHTML=o;$('scatter').replaceChildren(svg);
  svg.moveThr=()=>{const x=X(thr(S.ax)),y=Y(thr(S.ay)),a=svg.querySelector('#sx'),b=svg.querySelector('#sy');a.setAttribute('x1',x);a.setAttribute('x2',x);b.setAttribute('y1',y);b.setAttribute('y2',y);quad()};   // dots do not depend on the threshold, so a threshold change moves two lines instead of redrawing them
  const inv=e=>{const r=svg.getBoundingClientRect(),cx=(e.clientX-r.left)*w/r.width,cy=(e.clientY-r.top)*h/r.height;return[Math.min(1,Math.max(0,(cx-L)/W)),Math.min(1,Math.max(0,1-(cy-T0)/Hh))]};
  let a0=null;const h0=svg.querySelector('#bh');
  for(const t of ['pointercancel','lostpointercapture'])h0.addEventListener(t,()=>{a0=null});
  h0.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!document.body.classList.contains('sel'))return;a0=inv(e);S.brush=null;h0.setPointerCapture(e.pointerId)});
  h0.addEventListener('pointermove',e=>{if(!a0)return;const c=inv(e);S.brush=[Math.min(a0[0],c[0]),Math.min(a0[1],c[1]),Math.max(a0[0],c[0]),Math.max(a0[1],c[1])];const r=svg.querySelector('.brush')||svg.insertBefore(Object.assign(document.createElementNS(NS,'rect'),{}),h0);r.setAttribute('class','brush');r.setAttribute('x',X(S.brush[0]));r.setAttribute('y',Y(S.brush[3]));r.setAttribute('width',X(S.brush[2])-X(S.brush[0]));r.setAttribute('height',Y(S.brush[1])-Y(S.brush[3]))});
  h0.addEventListener('pointerup',e=>{if(!a0)return;const c=inv(e);a0=null;if(S.brush&&Math.abs(S.brush[2]-S.brush[0])<.005&&Math.abs(S.brush[3]-S.brush[1])<.005)S.brush=null;S.shown=12;explorer()});
  quad()}
function quad(){
  const tx=thr(S.ax),ty=thr(S.ay),c={};for(const s of SK()){const x=v(s,S.ax),y=v(s,S.ay);if(x==null||y==null)continue;const q=(x>=tx?'R':'L')+(y>=ty?'T':'B');(c[q]||={0:0,1:0})[s[1]]++}
  const cell=(q,t,hl)=>{const n=c[q]||{0:0,1:0};return `<div${hl?' class="hl"':''}><b>${n[1]}</b>malicious · ${n[0]} benign<span>${t}</span></div>`};
  $('quad').innerHTML=cell('LT',`${NAME[S.ay]} flags, ${NAME[S.ax]} does not`,1)+cell('RT','both flag')+cell('LB','neither flags')+cell('RB',`${NAME[S.ax]} flags, ${NAME[S.ay]} does not`)}
function visible(){return SK().filter(s=>inFilt(s)&&inBrush(s)&&(!S.filt||v(s,S.filt.k)!=null)).sort((a,b)=>(v(b,S.ay)??-1)-(v(a,S.ay)??-1))}
function list(){
  const f=S.filt,fl=$('filt');
  fl.innerHTML=f?`<span class="chip">${P().src[f.si]} · ${f.y?'malicious':'benign'} · read at ${NAME[f.k]}</span><button type="button" class="ghost" id="clr-f">Clear filter</button>`:'<span class="empty" style="padding:0">Click a heat map cell to filter by source and label, or draw a box on the chart.</span>';
  if(f)$('clr-f').onclick=()=>{S.filt=null;heat();explorer()};
  const rows=visible(),page=rows.slice(0,S.shown);
  let o=`<p class="sub" style="margin:0 0 6px">${rows.length.toLocaleString()} skills</p><table class="list"><thead><tr><th>Pin</th><th>Skill</th><th>Label</th><th>Source</th><th>${NAME[S.ax]}</th><th>${NAME[S.ay]}</th></tr></thead><tbody>`;
  for(const s of page)o+=`<tr><td><input type="checkbox" data-id="${s[0]}" aria-label="Pin ${s[0]}"${S.pin.includes(s[0])?' checked':''}></td><td>${s[0]}</td><td>${s[1]?'Malicious':'Benign'}</td><td>${P().src[s[2]].replace(' Skill Security Benchmark','')}</td><td>${f3(v(s,S.ax))}</td><td>${f3(v(s,S.ay))}</td></tr>`;
  o+='</tbody></table>'+(rows.length>S.shown?'<p><button type="button" class="ghost" id="more">Show more</button></p>':'');
  $('csv-list').disabled=!rows.length;
  const b=$('list');b.innerHTML=o;if($('more'))$('more').onclick=()=>{S.shown+=12;list()};
  b.onchange=e=>{const id=e.target.dataset.id;if(!id)return;S.pin=e.target.checked?[id]:[];list();compare()}}
function compare(){
  const s=(S.pin.length?SK().find(x=>x[0]===S.pin[0]):visible()[0]);
  if(!s){$('cmp').innerHTML='<p class="empty">Nothing in view. Draw a box on the chart, or pick a skill from the list.</p>';return}
  const k4=Object.fromEntries(K4.map((k,i)=>[k,s[3+K.length+i]])),on=(x,k)=>x!=null&&x>=thr(k);
  const cell=(x,k)=>x==null?'<td class="na">not run</td>':`<td><span class="num">${f3(x)}</span>${on(x,k)?'<em>flag</em>':''}<div class="m"><i class="${on(x,k)?'on':''}" style="width:${x*100}%"></i></div></td>`;
  let o=`<p class="sub" style="margin:0 0 8px"><b>${s[0]}</b> · ${P().src[s[2]]} · ${s[1]?'malicious':'benign'}. ${S.pin.length?'Pinned skill.':'Top skill in view; pin another from the list.'} A flag uses the current threshold for that column's method.</p><table class="cmp"><thead><tr><th class="q">Question asked</th><th>Experiment 004<span>clef-flash, hosted</span></th><th>Experiment 005<span>clef-flash, hosted</span></th></tr></thead><tbody>`;
  const g=n=>o+=`<tr class="g"><td class="q" colspan="3"><b>${n}</b></td></tr>`;
  g('Targeted questions, one call each');
  for(const k of CHECKS)o+=`<tr><td class="q"><b>${k}</b> ${QT[k]}<small>Yes means: ${QY[k]}</small></td>${cell(k4[k],k)}${cell(v(s,k),k)}</tr>`;
  g('One generic question');o+=`<tr><td class="q"><b>generic</b> ${QT.generic}<small>Yes means: ${QY.generic}</small></td>${cell(k4.generic,'generic')}${cell(v(s,'generic'),'generic')}</tr>`;
  g('Same five questions in one call');o+=`<tr><td class="q"><b>${NAME.ast10}</b> highest of the five scores from a single call</td><td class="na">not run</td>${cell(v(s,'ast10'),'ast10')}</tr>`;
  g('Combined');o+=`<tr><td class="q"><b>${NAME.max}</b> highest of the five scores</td>${cell(Math.max(...CHECKS.map(c=>k4[c])),'max')}${cell(v(s,'max'),'max')}</tr><tr><td class="q"><b>${NAME.logreg}</b> weights refitted in each run</td><td class="na">see 004 results</td>${cell(v(s,'logreg'),'logreg')}</tr>`;
  o+='</tbody></table>';
  o+=`<table class="cmp" style="margin-top:12px"><thead><tr><th class="q">Published methods on the same skill</th><th>Score</th></tr></thead><tbody>`+['skillscreen','gpt55','typesafe'].map(k=>`<tr><td class="q"><b>${NAME[k]}</b><small>scored by SkillScreen's authors with their own models and prompts; no per-question breakdown</small></td>${cell(v(s,k),k)}</tr>`).join('')+'</tbody></table>';
  o+='<p class="sub" style="margin-top:8px">Experiments 004 and 005 gave identical scores for every skill (pre-registered check R1), so the two columns agree by construction here. A change between them would show the hosted model had been updated silently.</p>';
  $('cmp').innerHTML=o}
/* ---------- transfer ---------- */
function dumb(){
  const rows=['logreg','max','AST04','generic'],w=560,L=170,R=40,W=w-L-R,rh=34,h=rows.length*rh+34,X=f=>L+f/.4*W,svg=svgEl(w,h,'Test false positive rate at the validation threshold');let o='';
  for(const a of [0,.1,.2,.3,.4])o+=`<line x1="${X(a)}" x2="${X(a)}" y1="0" y2="${h-24}" class="grid"/><text x="${X(a)}" y="${h-8}" text-anchor="middle">${a*100}%</text>`;
  o+=`<line x1="${X(.05)}" x2="${X(.05)}" y1="0" y2="${h-24}" class="thr"/>`;
  rows.forEach((k,i)=>{const r=P().held[k],y=i*rh+rh/2;o+=`<text x="${L-10}" y="${y+4}" text-anchor="end" class="lbl">${NAME[k]}</text><line x1="${X(r.fpr_ci[0])}" x2="${X(r.fpr_ci[1])}" y1="${y}" y2="${y}" stroke="var(--ink)" stroke-width="2"/><circle cx="${X(r.fpr)}" cy="${y}" r="5" fill="var(--c1)"/><text x="${X(r.fpr_ci[1])+8}" y="${y+4}" class="val">${pc(r.fpr)} · recall ${(100*r.tpr).toFixed(0)}%</text>`});
  svg.innerHTML=o;$('dumb').replaceChildren(svg)}
function noharm(){
  const H='SkillHarm',hi=P().src.indexOf(H),rows=SK(),rest=rows.filter(s=>s[2]!==hi),np=r=>r.filter(s=>s[1]).length,nn=r=>r.filter(s=>!s[1]).length;
  if(hi<0||!np(rows.filter(s=>s[2]===hi))){$('noharm').innerHTML='<p class="empty">This test set has no SkillHarm skills.</p>';return}
  let o=`<table class="ops"><thead><tr><th>Method</th><th>All skills (${np(rows)} malicious, ${nn(rows)} benign)</th><th>Without SkillHarm (${np(rest)} malicious, ${nn(rest)} benign)</th><th>Minus generic, without SkillHarm, 95% interval <span class="explo">exploratory</span></th></tr></thead><tbody>`;
  const NH=P().nh&&P().nh.vs_generic;
  for(const k of ['max','logreg','ast10','generic','skillscreen','gpt55','typesafe']){const d=NH&&NH[k];o+=`<tr><td>${NAME[k]}</td><td>${f3(auRows(rows,k))}</td><td>${f3(auRows(rest,k))}</td><td>${d?`${sg(d.diff)} [${sg(d.ci[0])}, ${sg(d.ci[1])}]`:'–'}</td></tr>`}
  $('noharm').innerHTML=o+'</tbody></table><p class="sub" style="margin-top:8px">'+(S.p==='sd'?'On the source-disjoint set the generic question is level with the targeted questions once SkillHarm is removed: every interval in the last column includes zero. The advantage of the five questions in the headline AUROC comes from that one source. ':'SkillHarm is a small share of this test set, so removing it changes little: the intervals stay above zero. ')+'The intervals are 95% paired bootstraps on the same resamples as the headline (2,000 by skill). This comparison was chosen after the full-set results were seen. The remaining malicious set is small, and the benign skills come from few sources, so differences in style between sources can make the remaining task easier than it would be in practice.</p>'}

/* ---------- hero, case study, method, paired ---------- */
const auRows=(r,k)=>{const a=r.filter(s=>v(s,k)!=null),pos=a.filter(s=>s[1]).map(s=>v(s,k)),neg=a.filter(s=>!s[1]).map(s=>v(s,k));let w=0;for(const x of pos)for(const y of neg)w+=x>y?1:x===y?.5:0;return w/(pos.length*neg.length)};
const ci=c=>`[${c[0].toFixed(2)}, ${c[1].toFixed(2)}]`, sg=x=>(x<0?'-':'+')+Math.abs(x).toFixed(3);
function hero(){
  const fixed = stats('logreg', P().th.logreg.fpr05);
  const A=P().auc.logreg,G=P().auc.generic,d=P().vs.logreg,hi=P().src.indexOf('SkillHarm'),rest=hi<0?null:SK().filter(s=>s[2]!==hi);
  const wo=rest?` Without SkillHarm: ${f3(auRows(rest,'logreg'))} against ${f3(auRows(rest,'generic'))}`+(P().nh?` (difference ${sg(P().nh.vs_generic.logreg.diff)}, 95% ${ci(P().nh.vs_generic.logreg.ci)}, exploratory)`:'')+'. '+(S.p==='sd'?'On this test set the advantage comes from that one source.':'The advantage holds without it.'):'';
  const cav=S.p==='sd'?'<b>Caveat.</b> Most malicious skills in this set come from one source (SkillHarm), whose payload is in a file the benchmark text does not include.':'<b>Note.</b> Skills here come from sources and structures not used for fitting.';
  $('hero').innerHTML=`<div class="scoreboard"><div class="filt"><span class="lb">Experiment 005 · AUROC</span><div class="seg">${[['sd','Source-disjoint'],['msd','Structurally disjoint']].map(([k,l])=>`<button type="button" data-p="${k}" aria-pressed="${S.p===k}">${l}</button>`).join('')}</div></div>
  <div class="kpis"><div class="kpi"><span>Five targeted questions</span><b>${f3(A.auc)}</b><small>95% CI ${ci(A.ci)}</small></div><div class="kpi"><span>One generic question</span><b>${f3(G.auc)}</b><small>95% CI ${ci(G.ci)}</small></div><div class="kpi"><span>Paired difference</span><b style="color:var(--good)">+${d.diff.toFixed(2)}</b><small>95% CI ${ci(d.ci)}</small></div></div>
  <div class="definition">AUROC measures how often a malicious skill ranks above a safe one. A coin flip scores 0.5. The five-question score uses logistic regression.</div></div>
  <p class="interp"><b>At the validation cutoff for ≤5% false positives</b>, logistic regression caught <b>${pc(fixed.tpr)}</b> of malicious skills and flagged <b>${pc(fixed.fpr)}</b> of benign skills on test. Scored ${SK().length-fixed.un} of ${SK().length}. This summary stays fixed as you explore thresholds.</p>
  <p class="interp" style="margin:0">${cav}${wo}</p>
  <details class="context"><summary>Model and comparison notes</summary><p class="interp"><b>Model</b> <code>${RAW.model}</code> hosted through OpenRouter (version unpinned), ${P().sk.length.toLocaleString()} test skills. SkillScreen, GPT-5.5 and TypeSafe numbers are published models scored by their authors: descriptive only.</p></details>
  <div class="row"><button type="button" class="ghost" id="copy">Copy link to this view</button><a href="https://github.com/snehalvartak/skill-verdict-bench">Code and write-ups</a><a href="#failures">Where it fails</a></div>`;
  $('copy').onclick=async e=>{try{await navigator.clipboard.writeText(location.href);e.target.textContent='Copied'}catch(_){e.target.textContent='Copy failed; use the address bar'}setTimeout(()=>e.target.textContent='Copy link to this view',1800)};
  for(const b of $('hero').querySelectorAll('button[data-p]'))b.onclick=()=>setP(b.dataset.p)}
function shStrip(){
  const hi=P().src.indexOf('SkillHarm');if(hi<0){$('sh-strip').innerHTML='';return}
  const m=SK().filter(s=>s[2]===hi&&s[1]),f=k=>m.filter(s=>v(s,k)!=null&&v(s,k)>=thr(k)).length;
  const kp=(l,n)=>`<div class="kpi"><span>${l}</span><b>${n}</b><small>of ${m.length} malicious SkillHarm skills</small></div>`;
  $('sh-strip').innerHTML=kp('Flagged by targeted max',f('max'))+kp('Flagged by targeted logreg',f('logreg'))+kp('Flagged by SkillScreen',f('skillscreen'));
  $('sh-go').onclick=()=>{S.filt={si:hi,y:1,k:'max'};S.shown=12;heat();explorer();$('explorer').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}
function paired(){
  const rows=[['max','Max of five'],['AST04','AST04 alone'],['logreg','Logistic regression'],['ast10','Five questions in one call']],V=P().vs;
  $('paired').innerHTML='<table class="ops"><thead><tr><th>Method minus generic question</th><th>AUROC difference</th><th>95% interval</th></tr></thead><tbody>'+rows.filter(r=>V[r[0]]).map(([k,l])=>`<tr><td>${l}</td><td>+${V[k].diff.toFixed(3)}</td><td>${ci(V[k].ci)}</td></tr>`).join('')+'</tbody></table>'}
function meth(){
  const rows=[['Model',`<code>${RAW.model}</code> through OpenRouter, provider pinned to Cloudflare, no fallback`],['Served version',`<code>${RAW.served}</code> (no dated version is available, so a silent change cannot be detected)`],['Not mixed with','Experiments 001 to 003 used a local Ollama copy on other skills; their numbers are not comparable'],
   ['Questions','AST01 to AST05 (one call each), the same five in one call, and one generic question; <code>questions.json</code> holds the exact text'],['Fitting','Logistic regression on 300 training skills; thresholds chosen on 400 validation skills; test sets scored once'],
   ['Test sets','SkillScreen\'s source-disjoint (1,384) and structurally disjoint (1,947) sets, MaliciousSkillBench revision <code>d4b42ce</code>'],['Intervals','95% bootstrap over skills; paired differences use the same resamples for both methods'],
   ['Data','<a href="data.json" download>data.json</a> (labels, sources, every score, thresholds and intervals; no skill text) · <a href="questions.json" download>questions.json</a>'],
   ['Write-ups','<a href="https://github.com/snehalvartak/skill-verdict-bench/blob/main/docs/experiments/004-skillscreen-cohorts.md">004</a> · <a href="https://github.com/snehalvartak/skill-verdict-bench/blob/main/docs/experiments/005-full-method-set.md">005</a> · <a href="https://github.com/snehalvartak/skill-verdict-bench/tree/main/results">raw results</a>']];
  $('meth').innerHTML=rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}
/* ---------- state in the URL ---------- */
function syncSeg(){for(const b of document.querySelectorAll('button[data-p]'))b.setAttribute('aria-pressed',String(b.dataset.p===S.p));for(const b of document.querySelectorAll('button[data-m]'))b.setAttribute('aria-pressed',String(b.dataset.m===S.m))}
function setP(p){S.p=p;S.filt=null;S.brush=null;S.pin=[];S.shown=12;syncSeg();all()}
try{new IntersectionObserver(e=>document.querySelector('.bar').classList.toggle('stuck',!e[0].isIntersecting)).observe($('hero'))}catch(_){document.querySelector('.bar').classList.add('stuck')}
/* ---------- wiring ---------- */
function all(){analysis.draw();hero();paired();meth();noharm();shStrip();bar();minis();rocChart();forest();ops();heat();explorer();dumb();writeURL()}
function light(){analysis.simulate();shStrip();bar();minis();rocChart();ops();heat();const sv=$('scatter').firstChild;sv&&sv.moveThr?sv.moveThr():scatter();compare();writeURL()}   // threshold changes: figures that read it
for(const b of $('seg-p').querySelectorAll('button'))b.onclick=()=>setP(b.dataset.p);
for(const b of $('seg-m').querySelectorAll('button'))b.onclick=()=>{S.m=b.dataset.m;syncSeg();light()};
$('rule').onchange=e=>{S.rule=e.target.value;light()};
let lq=0;const lightSoon=()=>lq||(lq=requestAnimationFrame(()=>{lq=0;light()}));   // at most one redraw per frame while the slider moves
$('fpr').oninput=e=>{S.fpr=Math.round(10**(-2.3+e.target.value/100*(Math.log10(.3)+2.3))*1000)/1000;lightSoon()};
for(const id of ['ax','ay']){const s=$(id);for(const k of K){const o=document.createElement('option');o.value=k;o.textContent=NAME[k];s.append(o)}s.value=id==='ax'?S.ax:S.ay;s.onchange=e=>{S[id]=e.target.value;S.brush=null;S.shown=12;explorer()}}
$('clr-brush').onclick=()=>{S.brush=null;S.shown=12;explorer()};
const dl=(name,rows)=>{const q=c=>c==null?'':/[",\n]/.test(c)?'"'+String(c).replace(/"/g,'""')+'"':c,a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(',')).join('\n')+'\n'],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('csv-list').onclick=()=>dl(`skills-${S.p}.csv`,[['id','label','source',...K],...visible().map(s=>[s[0],s[1]?'malicious':'benign',P().src[s[2]],...K.map(k=>v(s,k))])]);
$('csv-ops').onclick=()=>dl(`operating-points-${S.p}-${S.m==='fpr'?'fpr'+S.fpr:S.rule}.csv`,[['method','threshold','threshold_source','scored','unscored','recall','false_positive_rate','precision','flagged'],...K.map(k=>{const s=stats(k);return[NAME[k],thr(k),source(k),SK().length-s.un,s.un,s.tpr,s.fpr,s.prec,s.tp+s.fp]})]);
$('sel-box').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String(document.body.classList.toggle('sel')));
$('bar-t').onclick=e=>{const o=document.querySelector('.bar').classList.toggle('open'),b=e.currentTarget;b.setAttribute('aria-expanded',String(o));b.textContent=o?'Done':'Controls'};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>all());
$('rule').value=S.rule;$('fpr').value=sl2v(S.fpr);syncSeg();all();
}).catch(e=>document.querySelector('main').insertAdjacentHTML('afterbegin',`<p class="empty" role="alert">The dashboard could not load or draw (${String(e.message||e).replace(/</g,'&lt;')}). Reload, or check that data.json and questions.json are served next to this page.</p>`));
