import {art,moves51 as move} from "../content/data.ts"
import {manuals,kinds,extraMoves} from "../content/jiang.ts"
import type {GameSave} from "../content/types.ts"
export const safe=(v:string)=>v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;")
export const button=(a:string,t:string,c="")=>`<button class="${c}" data-act="${safe(a)}">${safe(t)}</button>`
export const link=(a:string,t:string)=>button("river:"+a,t)
export const op=(a:string,t:string,c="")=>button("do:"+a,t,c)
export const warn=(a:string,t:string)=>button("warn:"+a,t,"red")
export const line=(name:string,content:string)=>`<div class="block"><b>${safe(name)}</b><div>${content}</div></div>`
export function render(s:GameSave,path:string){
 const [k,x]=path.split(":"),j=s.book!.river!,p=s.player
 const rows=(a:string[])=>a.join("")
 const info=(id:string)=>art[id].name+" · "+p.arts[id].level+" 級"
 if(k==="home")return link("sets","武學譜")
 if(k==="sets")return rows(j.sets.map((v,i)=>line(v?.name??"空位 "+(i+1),(v?Object.values(v.skills).map(a=>a?info(a):"未配置").join("／")+`<input id="set${i}" maxlength="12" value="${safe(v.name)}">`+button("rename:"+i,"更名")+op("apply:"+i,"套用")+warn("preset:"+i,"覆蓋此譜"):op("preset:"+i,"保存目前配置")))))
 if(k==="slot")return (x!=="external"?op("set:"+x+":none","卸下"+kinds[x as keyof typeof kinds]):"")+rows(Object.keys(p.arts).filter(a=>art[a].category===x).map(id=>{
 const a=art[id],ok=x!=="external"||a.weaponTypes.includes(p.equipped.weapon?"sword":"unarmed")
 return line(info(id),(x==="external"?(a.weaponTypes.includes("sword")?"佩劍":"徒手"):"不拘兵器")+" · "+(manuals[id]??({internal:"增進內力與防禦",lightness:"提高閃避",guard:"招架卸力",external:"外功等級提升攻擊"}[x]??""))+"<br>"+(Object.values(p.loadout).includes(id)?"已配置":ok?op("set:"+x+":"+id,"配置"):"請先換裝")+(x==="external"?link("moves:"+id,"招式偏好"):""))
 }))
 if(k==="moves")return "<p>偏好越高，越常選用。全數停用仍保留平擊。</p>"+rows(art[x].moveIds.map(id=>{
 const m=move[id]
 return line(m.name+" · "+m.requiredLevel+" 級",(extraMoves[id]??(m.effects.length?"破勢":m.impactOffsetsTicks.length>1?"連擊":"直擊"))+` · 內力 ${m.mpCost} · ${m.rangeMm/1000} 公尺 · 冷卻 ${m.cooldownTicks/20} 秒<br>`+(p.arts[x].level<m.requiredLevel?"尚未領悟":rows(["停用","尋常","偏好","優先"].map((n,i)=>op("weight:"+id+":"+i,n,(j.weights[id]??1)===i?"primary":"")))))
 }))
 return ""
}
