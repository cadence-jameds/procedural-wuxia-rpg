// Independent JS verification of PRNG, fixed point damage and training.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const f=JSON.parse(fs.readFileSync(new URL('../fixtures/golden.v1.json', import.meta.url),'utf8'));
const xstep=(v)=>{let x=v||0x6d2b79f5;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0};
const seed=(...a)=>{let h=2166136261;for(const b of new TextEncoder().encode(JSON.stringify(a)))h=Math.imul(h^b,16777619)>>>0;return h||0x6d2b79f5};
let x=f.xorshift32.initial;assert.deepEqual(f.xorshift32.outputs.map(()=>x=xstep(x)),f.xorshift32.outputs);
for(const {args,output} of f.seedCases)assert.equal(seed(...args),output);
function sample(s,lo,hi){const n=hi-lo+1,lim=Math.floor(4294967295/n)*n;for(let i=0;i<128;i++){s=xstep(s);const u=s-1;if(u<lim)return [s,lo+u%n]}throw Error('rejection cap')}
let st=f.combatDraws.initial, draws=[];for(let i=0;i<5;i++){let d;[st,d]=sample(st,i===4?9000:0,i===4?11000:9999);draws.push(d)}
assert.deepEqual({initial:1,next:st,draws},f.combatDraws);
function hit({atk,defense,power,threshold:t,draws:[h,p,b,c,v],hp,spar}) {
 const result=h>=t[0]?'dodge':p<t[1]?'parry':b<t[2]?'block':c<t[3]?'crit':'hit';
 const normal=Math.max(1,Number(BigInt(atk)*BigInt(power)*BigInt(v)*100n/(100000000n*BigInt(100+Math.max(0,defense)))));
 const d={dodge:0,parry:0,hit:normal,block:Math.max(1,Math.floor(normal*0.45)),crit:Math.max(1,Math.floor(normal*1.5))}[result];
 const hpAfter=Math.max(spar?1:0,hp-d);return {result,normal,hpBefore:hp,hpAfter,appliedDamage:hp-hpAfter}
}
for(const v of f.damageCases)assert.deepEqual(hit(v.input),v.expected);
const need=l=>100+15*l+5*l*l;
function train([l,x,g,gate]){let accepted=0;while(g>0&&l<gate){let n=Math.min(g,need(l)-x);x+=n;g-=n;accepted+=n;if(x===need(l)){l++;x=0}}
 if(l<100&&g>0){let n=Math.min(g,need(l)-1-x);x+=n;g-=n;accepted+=n}
 return [l,x,accepted,l===100?'cap':l===gate&&x===need(l)-1?'gate':null]}
for(const v of f.trainingCases)assert.deepEqual(train(v.input),v.expected);
console.log('PASS: independent JS PRNG, FNV-1a, five draws, 5 damage and 5 training vectors. Offline JSON vectors available for P2 runtime comparison.');
