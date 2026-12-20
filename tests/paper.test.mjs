import test from 'node:test'
import assert from 'node:assert/strict'
import {nib} from '../src/presentation/ink.ts'
test('飛白固定於筆路，乾濕及種子可變',()=>{
 function strokes(seed,dry){
 const pts=[]
 const g={globalAlpha:1,save(){},restore(){},beginPath(){},lineTo(x,y){pts.push([x,y])},fill(){}}
 nib(g,seed,0,0,8,1,.7,1,'#151C20',dry)
 assert(pts.every(p=>p.every(Number.isFinite)))
 return pts
 }
 assert.deepEqual(strokes(11,.5),strokes(11,.5))
 assert.notDeepEqual(strokes(11,.5),strokes(11,0))
 assert.notDeepEqual(strokes(11,.5),strokes(12,.5))
})
