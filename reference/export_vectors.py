from model import *
s=json.loads((BASE/'fixtures/save.v1.json').read_text());t=s['lastSettledWallMs']
state,draws=five_draws(1)
vectors={'format':'p1-v1','xorshift32':{'initial':1,'outputs':[270369,67634689,2647435461,307599695,2398689233]},
         'seedCases':[{'args':a,'output':seed(*a)} for a in [['qingxi-demo-001',1,1,'world-event'],['青溪',2,1,'world-event'],['demo',0,0,'terrain']]],
         'combatDraws':{'initial':1,'next':state,'draws':draws},
         'damageCases':[],'trainingCases':[],'offlineCases':[]}
for name,dr in [('normal',[0,9999,9999,9999,10000]),('block',[0,9999,0,9999,10000]),('crit',[0,9999,9999,0,10000]),('dodge',[9999,0,0,0,10000]),('parry',[0,0,0,0,10000])]:
 inp=dict(atk=80,defense=50,power=12500,threshold=[7500,800,500,500],draws=dr,hp=100,spar=False);vectors['damageCases'].append(dict(name=name,input=inp,expected=hit(**inp)))
for l,x,g,gat in [(1,0,120,100),(1,119,1,100),(1,0,3456,100),(99,need(99)-1,999,100),(1,0,999,1)]:
 vectors['trainingCases'].append(dict(input=[l,x,g,gat],expected=progress(l,x,g,gat)))
for name,delta,act in [('idle',600000,None),('meditation',600000,'meditation'),('training',30*86400000,'training'),('rollback',-1000,None),('events5h',18000000,None)]:
 before=copy.deepcopy(s);before['player']['hp']=100;before['player']['mp']=20
 if act:before['offlineActivity']=dict(activityId='activity.demo',kind=act,startWallMs=t,rateMilliPerSec=840 if act=='meditation' else 120,carry=0,targetArtId='art.palm' if act=='training' else None,maxDurationMs=86400000 if act=='meditation' else 28800000,elapsedEligibleMs=0,rulesVersion=1)
 after,summary=catchup(before,t+delta)
 keys=['player','offlineActivity','regenCarries','eventClockMs','nextEventSlot','regionEvents','shops','eventJournal','eventCooldowns','lastSettledWallMs']
 vectors['offlineCases'].append(dict(name=name,observedWallMs=t+delta,input=before,expected={k:after[k] for k in keys},summary=summary))
(BASE/'fixtures/golden.v1.json').write_text(json.dumps(vectors,ensure_ascii=False,indent=2)+'\n')
