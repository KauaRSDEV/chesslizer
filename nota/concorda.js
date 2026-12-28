// compara as notas dadas pelo motor leve e pelo completo às mesmas partidas. uso: concorda.js <full.jsonl> <lite.jsonl>
const {le}=require('./base.js'),R=require('../src/review.js'),{Chess}=require('../node_modules/chess.js'),fs=require('fs');const w={};new Function('window',fs.readFileSync(__dirname+'/../site/data.js','utf8'))(w);
const [,,ff,fl]=process.argv,F=new Map(le(ff).map(g=>[g.i,g])),L=new Map(le(fl).map(g=>[g.i,g])),_=[...L.values()].forEach(g=>g.ev.forEach(e=>e.lines.forEach(l=>{if(l.cp!==undefined)l.cp=R.regua(l.cp,false)}))),ks=[...F.keys()].filter(i=>L.has(i)),ORD=['brilliant','great','best','excellent','good','inaccuracy','mistake','miss','blunder'],BOM=new Set(ORD.slice(0,5));
function notas(g){let livro=true,prev=null;return g.mv.map((m,i)=>{livro=livro&&w.BOOK.has(R.hash(R.epd(m.after)));const r=R.classify(Chess,g.mv,g.ev,i,livro,prev);prev=r;return r})}
let n=0,ig=0,perto=0,lado=0,dl=[],conta={f:{},l:{}},troca={};const da=[];
for(const i of ks){const a=F.get(i),b=L.get(i),x=notas(a),y=notas(b);x.forEach((p,k)=>{const q=y[k];if(!p||!q||p.k==='book'||p.k==='forced')return;n++;conta.f[p.k]=(conta.f[p.k]||0)+1;conta.l[q.k]=(conta.l[q.k]||0)+1;if(p.k===q.k)ig++;else troca[p.k+'>'+q.k]=(troca[p.k+'>'+q.k]||0)+1;const o=k=>['brilliant','great','best','excellent'].includes(k)?0:ORD.indexOf(k==='miss'?'mistake':k)-3;if(Math.abs(o(p.k)-o(q.k))<=1)perto++;if(BOM.has(p.k)===BOM.has(q.k))lado++;dl.push(Math.abs(p.loss-q.loss))});
const A=R.accuracy(a.ev,a.mv),B=R.accuracy(b.ev,b.mv);da.push(A.w-B.w,A.b-B.b)}
const pc=x=>(100*x/n).toFixed(1)+'%',m=l=>l.reduce((s,v)=>s+v,0)/l.length;
console.log(ks.length,'partidas,',n,'lances | mesma nota',pc(ig),'| no máximo um degrau',pc(perto),'| mesmo lado (bom ou ruim)',pc(lado),'| diferença média de perda',(100*m(dl)).toFixed(2),'pontos');
console.log('precisão: diferença média',m(da.map(Math.abs)).toFixed(2),'viés completo-leve',m(da).toFixed(2),'pior',Math.max(...da.map(Math.abs)).toFixed(1));
console.log('nota        completo  leve');for(const k of ORD)console.log(k.padEnd(12),String(conta.f[k]||0).padStart(6),String(conta.l[k]||0).padStart(6));
console.log('trocas mais comuns:',Object.entries(troca).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x.join(' ')).join(', '));
