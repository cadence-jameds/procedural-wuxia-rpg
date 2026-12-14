import {social,socialize} from "./bonds.ts"
import {term,establish,school} from "./school.ts"
import {check,art,moves51 as move,R} from "../content/data.ts"
import {clans} from "../content/north.ts"
import type {GameSave,ActorState} from "../content/types.ts"
import {kinds} from "../content/jiang.ts"
import {loadout} from "./game.ts"
type SetUp=ActorState["loadout"]
export function initialRiver(){
 return {...social(),halls:clans.map(term),debt:0,history:[] as string[],version:51,serial:0,notice:"",memory:{} as Record<string,string>,sets:[null,null,null] as ({name:string,skills:SetUp}|null)[],weights:{} as Record<string,number>}
}
export type River=ReturnType<typeof initialRiver>
export function openRiver(s:GameSave){
 const b=s.book!
 if(!b.river&&b.study?.edition===2&&!s.activeCombat){
 const j=b.river=initialRiver();establish(s)
 if(s.player.loadout.external)j.memory[s.player.equipped.weapon?"sword":"unarmed"]=s.player.loadout.external
 }
 return s
}
export const day=(s:GameSave)=>Math.floor(s.activeTick/R.world.dayTicks)
export function validateRiver(s:GameSave){
 const j=s.book?.river;if(!j)return
 check(j.version===51&&s.book?.study?.edition===2&&Number.isSafeInteger(j.serial)&&j.serial>=0&&typeof j.notice==="string"&&j.notice.length<=300&&j.sets.length===3,"江湖記錄損壞")
 for(const v of j.sets)if(v)check(typeof v.name==="string"&&v.name.length<=24&&v.skills.external&&Object.keys(v.skills).length===4&&Object.entries(v.skills).every(([k,id])=>Object.hasOwn(kinds,k)&&(id===null||s.player.arts[id]&&art[id]?.category===k)),"失效配置")
 for(const [w,id] of Object.entries(j.memory))check((w==="sword"||w==="unarmed")&&s.player.arts[id]&&art[id].category==="external"&&art[id].weaponTypes.includes(w),"兵器記錄錯誤")
 for(const [id,n] of Object.entries(j.weights))check(move[id]&&s.player.arts[move[id].artId]&&[0,1,2,3].includes(n),"招式偏好錯誤")
}
export function operate(s:GameSave,input:string){
 const [serial,key,x,y,z]=input.split(":"),b=s.book!,j=b.river,p=s.player
 check(j&&serial===String(j.serial)&&!s.activeCombat&&!s.offlineActivity,"狀態已變，請重新操作")
 j.serial++;j.notice="已記入行冊"
 if(key==="set"){
 check(Object.hasOwn(kinds,x)&&y,"欄位不符")
 loadout(p,{...p.loadout,[x]:y==="none"?null:y})
 }else if(key==="weight"){
 const m=move[x]
 check(m&&p.arts[m.artId]?.level>=m.requiredLevel&&["0","1","2","3"].includes(y),"尚未領悟")
 j.weights[x]=Number(y)
 }else if(key==="preset"||key==="rename"||key==="apply"){
 const n=Number(x),v=j.sets[n]
 check([0,1,2].includes(n),"配置編號不符")
 if(key==="preset")j.sets[n]={name:v?.name??"第"+(n+1)+"式",skills:{...p.loadout}}
 else{
 check(v,"尚未保存")
 if(key==="rename"){
 const text=new TextDecoder().decode(Uint8Array.from(y.match(/../g)??[],h=>parseInt(h,16))).trim()
 check(text.length>0&&text.length<=24,"名稱過長或空白")
 v.name=text
 }else loadout(p,{...v.skills})
 }
 }else if(["friend","help","present","rescue","atone","leave"].includes(key))socialize(s,key,x);else school(s,key,x,y)
}
