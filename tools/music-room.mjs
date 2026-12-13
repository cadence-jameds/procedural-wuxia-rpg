import { build } from "esbuild";
import { writeFileSync } from "node:fs";
const js = await build({
  entryPoints: ["src/presentation/music.ts"],
  bundle: true,
  format: "iife",
  globalName: "QX",
  write: false,
  minify: true,
});
writeFileSync(
  process.argv[2] || "Qingxi.html",
  `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>青溪行記 · 聽音</title>
<style>
body{background:#efe9d8;color:#223a38;margin:0 auto;padding:1.3rem;max-width:38rem;font:17px/1.65 "Noto Serif TC",serif}
h1{font-size:2rem;letter-spacing:.15em;margin:0}small{font-size:.94rem;background:#893c30;color:#fff7df;padding:.35em;vertical-align:middle}
h2{font-size:1rem;letter-spacing:.22em;font-weight:400;margin:1.25rem 0 .45rem;color:#803f30}
div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
button{color:inherit;font:inherit;background:#fffaf050;border:1px solid #87674475;border-radius:2px;min-height:46px;cursor:pointer}
button:active,[aria-pressed=true]{background:#204641;color:#fff9e5}
button:disabled{opacity:.45}header{border-bottom:1px solid #93734b;padding-bottom:1rem}#stop{float:right;width:5em}
label{display:flex;gap:.7rem;margin-top:.7rem}input{flex:1;accent-color:#853529}
@media(max-width:360px){div{grid-template-columns:repeat(2,1fr)}}
</style>
<header><button id="stop" disabled>暫停</button><h1>青溪行記 <small>聽音</small></h1></header>
<h2>點一處，聽沿途聲景</h2><div id="music"></div>
<h2>交手 · 點按試招</h2><div id="fx"></div>
<h2>調音</h2><section></section>
<script>${js.outputFiles[0].text}
const $=s=>document.querySelector(s);
let c,e,mode="",t=0,i=0,paused=false;
function start(){
 if(!c){c=new AudioContext();e=QX.ensemble(c);for(const k of Object.keys(e.buses))e.buses[k].gain.value=QX.levels[k]/100}
 paused=false;c.resume();$("#stop").textContent="暫停";$("#stop").disabled=false;
}
function tick(){
 if(mode&&!paused&&t<c.currentTime+.15){t=Math.max(t,c.currentTime+.03);t+=e.bar(mode,t,i++,0,false)}
}
setInterval(tick,100);
function buttons(sel,choices,run){
 for(const [k,label] of Object.entries(choices)){
 const b=document.createElement("button");b.textContent=label;b.onclick=()=>{start();run(k,b)};$(sel).append(b);
 }
}
buttons("#music",{title:"開卷",village:"青溪村",town:"白沙鎮",bamboo:"聽竹林",cave:"回聲洞",rest:"閉關",tide:"澄江社",reed:"葦渡門",plum:"照雪莊",battle:"切磋",boss:"試煉",off:"只聽招式"},(id,b)=>{
 if(mode!==id){
 if(mode){for(const k of ["music","water"]){e.buses[k].gain.setTargetAtTime(0,c.currentTime,.06);const g=c.createGain();g.gain.value=QX.levels[k]/100;g.connect(e.master);g.connect(e.send[k]);e.buses[k]=g}}
 mode=id==="off"?"":id;t=i=0;tick()
 }
 document.querySelectorAll("#music button").forEach(el=>el.setAttribute("aria-pressed",el===b));
});
buttons("#fx",{blade:"劍風",palm:"掌風",parry:"招架",dodge:"閃避",hit:"命中",crit:"重擊",tide:"聽潮",reed:"孤舟過雨",plum:"雪落千峰",win:"得勝",loss:"落敗"},id=>e.cue(id,c.currentTime+.015));
function pause(){paused=true;c.suspend();$("#stop").textContent="繼續"}
$("#stop").onclick=()=>paused?start():pause();
document.onvisibilitychange=()=>{if(document.hidden&&c)pause()};
for(const [k,title] of Object.entries({master:"音量",music:"配樂",water:"山水",fight:"招式"})){
 const label=document.createElement("label"),v=document.createElement("input");
 label.textContent=title;v.type="range";v.value=QX.levels[k];v.oninput=()=>{QX.levels[k]=+v.value;if(e)(k==="master"?e.master:e.buses[k]).gain.setTargetAtTime(v.value/100,c.currentTime,.02)};
 label.append(v);$("section").append(label)
}
</script></html>`,
);
