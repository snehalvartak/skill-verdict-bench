import {S} from './state.js';

export function createStats(P, SK, v, CHECKS) {
const cache={};
function memo(key,fn){return key in cache?cache[key]:(cache[key]=fn())}
function auroc(k){return memo('a'+S.p+k,()=>{const a=SK().filter(s=>v(s,k)!=null).map(s=>[v(s,k),s[1]]).sort((x,y)=>x[0]-y[0]);let pos=0,neg=0,rs=0;for(let i=0;i<a.length;){let j=i;while(j<a.length&&a[j][0]===a[i][0])j++;const r=(i+j+1)/2;for(let m=i;m<j;m++)a[m][1]?(rs+=r,pos++):neg++;i=j}return (rs-pos*(pos+1)/2)/(pos*neg)})}
function roc(k){return memo('r'+S.p+k,()=>{const a=SK().filter(s=>v(s,k)!=null).map(s=>[v(s,k),s[1]]).sort((x,y)=>y[0]-x[0]);const Pn=a.filter(x=>x[1]).length,N=a.length-Pn,pts=[[0,0]];let tp=0,fp=0;for(let i=0;i<a.length;){let j=i;while(j<a.length&&a[j][0]===a[i][0]){a[j][1]?tp++:fp++;j++}pts.push([fp/N,tp/Pn]);i=j}return pts})}
function tprAt(pts,x){let b=0;for(const [f,t] of pts){if(f<=x+1e-12)b=Math.max(b,t);else break}return b}
function benignDesc(k){return memo('b'+S.p+k,()=>SK().filter(s=>!s[1]&&v(s,k)!=null).map(s=>v(s,k)).sort((a,b)=>b-a))}
function thr(k){
  if(S.m==='fpr'){const b=benignDesc(k),n=Math.floor(S.fpr*b.length);return n>=b.length?-1:b[n]+1e-9}
  const T=P().th;return T[k]?T[k][S.rule]:CHECKS.includes(k)?T.max[S.rule]:.5}
function stats(k,t=thr(k)){let tp=0,fp=0,tn=0,fn=0,un=0;for(const s of SK()){const x=v(s,k);if(x==null){un++;continue}const f=x>=t;s[1]?(f?tp++:fn++):(f?fp++:tn++)}return{tp,fp,tn,fn,un,tpr:tp/(tp+fn),fpr:fp/(fp+tn),prec:tp+fp?tp/(tp+fp):null}}

function source(k) {
  if (S.m === 'fpr') return 'Test · exploratory';
  if (P().th[k]) return 'Own validation';
  return CHECKS.includes(k) ? 'Shared from targeted max' : 'Fixed default';
}
return {auroc, roc, tprAt, thr, stats, source};
}
