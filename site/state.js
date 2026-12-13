export const S={p:'sd',m:'val',rule:'fpr05',fpr:.05,hid:new Set(),ax:'logreg',ay:'skillscreen',brush:null,filt:null,pin:[],roc:null,shown:12};
export const Q0=new URLSearchParams(location.search),sl2v=f=>Math.round((Math.log10(f)+2.3)/(Math.log10(.3)+2.3)*100);
export function writeURL(){const q=new URLSearchParams();if(S.p!=='sd')q.set('p',S.p);if(S.m!=='val'){q.set('m',S.m);q.set('fpr',S.fpr)}else if(S.rule!=='fpr05')q.set('rule',S.rule);for (const [key,value] of Object.entries(defaults)) {
  if (S[key]!==value) q.set(key,S[key]);
}
const s=q.toString();try{history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(_){}}
if(['sd','msd'].includes(Q0.get('p')))S.p=Q0.get('p');if(['val','fpr'].includes(Q0.get('m')))S.m=Q0.get('m');if(['fpr05','youden','tpr95'].includes(Q0.get('rule')))S.rule=Q0.get('rule');
const f0=parseFloat(Q0.get('fpr'));if(f0>0&&f0<=.3)S.fpr=f0;

const defaults = {prior:'0.01',size:'10000',approach:'logreg',inspect:'logreg'};
for (const [key,value] of Object.entries(defaults)) S[key]=Q0.get(key) || value;
if (!['observed','0.5','0.1','0.01','0.001'].includes(S.prior)) S.prior=defaults.prior;
if (!['1000','10000','100000'].includes(S.size)) S.size=defaults.size;
