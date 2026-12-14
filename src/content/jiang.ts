// Shared tuning. Numeric IDs and authored lists are stable across saves.
export const ranks=["雜役弟子","外門弟子","內門弟子","真傳弟子","執事","長老","傳功長老","執法長老","副掌門","掌門"]
export const limits=[0,3501,7001,10501,17501,24501,35001,45501,60001]
export const tuning={service:1800,contest:3,quit:10,betray:80,capLoss:2,maxLoss:10,silver:15,potential:10,xp:5,injury:300,storage:60}
export function catalog<T extends {id:string}>(rows:T[]){
 const map:Record<string,T>=Object.create(null)
 for(const row of rows){if(map[row.id]||!/^[a-z][a-z0-9_.]*$/.test(row.id))throw Error("內容識別碼衝突 "+row.id);map[row.id]=row}
 return map
}
