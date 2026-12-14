import test from "node:test"
import assert from "node:assert/strict"
import {activateRC2} from "../src/sim/revision.ts"
import {openRiver} from "../src/sim/river.ts"
import {traveler,arrive} from "./story-fixtures.mjs"
import {step,command} from "../src/sim/game.ts"
import {art,moves51 as moves} from "../src/content/data.ts"
import {syllabus,extraMoves} from "../src/content/jiang.ts"
import {pack,unpack,migrateSave} from "../src/persistence/save.ts"
import {bag,stats} from "../src/core/math.ts"
import {give} from "../src/sim/inventory.ts"
import {startBattle,fight} from "../src/sim/combat.ts"
const fresh=()=>openRiver(activateRC2(traveler()))
function act(s,x,fail=false){
const v=typeof x==="string"?{type:"Interact",targetId:"j."+s.book.river.serial+":"+x}:x
const r=step(s,[command(s,v)])
assert.equal(!!r.errors.length,fail,JSON.stringify([x,r.errors]))
}
function outfit(s){
for(const id of ["art.sword",...syllabus.flat()])s.player.arts[id]={level:60,xp:0}
give(s,"item.sword",1)
}
test("四欄、跨派、武器記憶、原子套用",async()=>{
const s=fresh();outfit(s)
for(const [i,k] of ["external","internal","guard","lightness"].entries()){
if(i)act(s,"set:"+k+":none")
act(s,"set:"+k+":"+["art.j00","art.j12","art.j24","art.j33"][i])
}
act(s,"preset:0")
const equip=instanceId=>act(s,{type:"Equip",slot:"weapon",instanceId})
const blade=bag(s).items[0].instanceId
equip(blade);act(s,"set:external:art.j11");act(s,"apply:0",true)
equip(null);assert.equal(s.player.loadout.external,"art.j00")
equip(blade);assert.equal(s.player.loadout.external,"art.j11")
assert.deepEqual((await unpack(await pack(s))).book.river,s.book.river)
})
test("逐式出招、實際命中事件與途中存檔",()=>{
for(const id of Object.keys(extraMoves)){
 const s=fresh();outfit(s)
 const a=moves[id].artId,p=s.player
 if(art[a].weaponTypes.includes("sword"))p.equipped.weapon=bag(s).items[0].instanceId
 p.loadout.external=a
 for(const m of art[a].moveIds)act(s,"weight:"+m+":"+(id===m?3:0))
 const e=s.actors["npc.ridge"]
 Object.assign(s.player,{locationId:e.locationId,xMm:e.xMm,zMm:e.zMm})
 startBattle(s,e.id,"fight",false)
 let hit=false
 for(let t=0;t<12&&s.activeCombat;t++){
 s.activeTick++;const es=fight(s)
 if(es.some(v=>v.type==="HitResolved"&&v.moveId===id))hit=true
 if(t===0)migrateSave(s)
 }
 assert.ok(hit,id)
}
})
