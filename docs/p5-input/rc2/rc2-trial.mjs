import { create, stats } from "../src/core/math.ts";
import { openStories } from "../src/sim/stories.ts";
import { expand } from "../src/sim/chronicle.ts";
import { upgrade } from "../src/sim/study.ts";
import { openGates } from "../src/sim/visits.ts";
import { sites } from "../src/content/gates.ts";
import {command,step} from "../src/sim/game.ts";import assert from "node:assert/strict"
import {arrive} from "./story-fixtures.mjs"
for(const bonus of [[0,0,0],[70,55,135]])for(const l of [1,10,20,28])for(const t of sites.filter(t=>t.stage===2)){
const base=openStories(upgrade(openGates(expand(create("雁回","海棠",0)))));let e=base.actors[t.npcIds[1]];e.baseModifiers.hp=(e.baseModifiers.hp||0)+bonus[Math.floor(t.i/3)];e.hp=stats(base,e).hp;let w=0;for(let i=0;i<1000;i++){
let s=structuredClone(base),p=s.player;s.rngStreams.combat=(Math.imul(i+1,2654435761)>>>0);for(let a of Object.values(p.arts))a.level=l;p.hp=stats(s).hp;p.mp=stats(s).mp;arrive(s,t);
let r=step(s,[command(s,{type:"StartCombat",targetId:t.npcIds[1],mode:"spar",confirmHostile:false})]);assert.deepEqual(r.errors,[]);for(let j=0;s.activeCombat&&j<2000;j++)r=step(s);assert.ok(!s.activeCombat);w+=Number(r.events.some(e=>e.outcome==="sparWin"))}
console.log([bonus.join("-"),l,t.name,w,1000].join(","))}
