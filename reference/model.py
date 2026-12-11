"""Integer specification oracle, intentionally not production game code."""
import copy, json
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
RULES=json.loads((BASE/'contracts/rules.v1.json').read_text())
CONTENT=json.loads((BASE/'fixtures/content.v1.json').read_text())
MASK=0xffffffff
def clamp(v,a,b):return min(b,max(a,v))
def xorshift32(x):
    x=x or 0x6d2b79f5
    x=(x^(x<<13))&MASK; x=(x^(x>>17))&MASK; return (x^(x<<5))&MASK
def seed(*arr):
    b=json.dumps(arr,ensure_ascii=False,separators=(',',':')).encode('utf-8')
    h=2166136261
    for c in b:h=((h^c)*16777619)&MASK
    return h or 0x6d2b79f5
def sample(state,lo,hi):
    n=hi-lo+1
    assert 1<=n<=MASK
    for _ in range(128):
        state=xorshift32(state); u=state-1
        if u<(MASK//n)*n:return state,lo+u%n
    raise ArithmeticError('PRNG rejection cap')
def derived(a, gear=None):
    m={**a.get('baseModifiers',{})}
    for k,v in (gear or {}).items():m[k]=m.get(k,0)+v
    q=a['attributes']; l=lambda k:a['arts'].get(a['loadout'].get(k),{}).get('level',0)
    return dict(hp=100+12*q['constitution']+5*a['realm']+m.get('hp',0),mp=40+8*q['resolve']+4*l('internal')+m.get('mp',0),atk=10+2*q['strength']+m.get('atk',0)+l('external')*8//10,defense=5+q['constitution']+m.get('def',0)+3*l('internal')//10,accuracy=50+2*q['agility']+m.get('accuracy',0),evasion=25+2*q['agility']+l('lightness')+m.get('evasion',0),speed=clamp(3500+25*(q['agility']-10)+m.get('speedMmPerSec',0),2500,6000))
def thresholds(accuracy,evasion,guard,art,hit_bonus=0,guard_bonus=0,block_bonus=0,crit_bonus=0):
    return (clamp(7500+((accuracy-evasion)*10000)//300+hit_bonus,1500,9500),clamp(800+(guard-art)*20+guard_bonus,0,3500),clamp(500+block_bonus,0,3000),clamp(500+crit_bonus,0,3000))
def hit(atk,defense,power,threshold,draws,hp,spar=False):
    h,p,b,c,v=draws
    result='dodge' if h>=threshold[0] else 'parry' if p<threshold[1] else 'block' if b<threshold[2] else 'crit' if c<threshold[3] else 'hit'
    normal=max(1,atk*power*v*100//(10000**2*(100+max(0,defense))))
    damage={'dodge':0,'parry':0,'block':max(1,normal*4500//10000),'crit':max(1,normal*15000//10000),'hit':normal}[result]
    after=max(1 if spar else 0,hp-damage)
    return dict(result=result,normal=normal,hpBefore=hp,hpAfter=after,appliedDamage=hp-after)
def five_draws(state):
    out=[]
    for lo,hi in [(0,9999)]*4+[(9000,11000)]:
        state,n=sample(state,lo,hi);out.append(n)
    return state,out
def need(l):return 100+15*l+5*l*l
def rate_training(insight,place,difficulty):return 120*(10000+150*(insight-10))*place*difficulty//(10000**3)
def progress(level,xp,gain,gate=100):
    # gate is highest permitted level; progress may not exceed need(gate)-1.
    before=(level,xp); accepted=0
    while gain>0 and level<gate:
        n=min(gain,need(level)-xp);accepted+=n;xp+=n;gain-=n
        if xp==need(level):level+=1;xp=0
    if level<100 and gain>0:
        n=min(gain,need(level)-1-xp);accepted+=n;xp+=n;gain-=n
    return level,xp,accepted,('cap' if level==100 else 'gate' if level==gate and xp==need(level)-1 else None)
def accrue(rate,ms,carry,capacity):
    if capacity<=0:return 0,0,0
    if rate<=0:return 0,carry,0
    used=min(ms,max(0,(capacity*1000000-carry+rate-1)//rate))
    q,r=divmod(rate*used+carry,1000000)
    return min(q,capacity),0 if q>=capacity else r,used
def capacity(level,xp,gate):
    if level==100:return 0
    return sum(need(l) for l in range(level,gate))-xp+(need(gate)-1 if gate<100 else 0)
def cap_clock(clock,next_slot,delta):
    end=clock+min(max(0,delta),86400000)
    return end,list(range(next_slot,end//7200000+1))
def store_event(s,slot,kind,loc,changes,actors,template):
    eid=f'jianghu.{slot}.{len([e for e in s["eventJournal"] if e["slot"]==slot])}'
    e=dict(eventId=eid,slot=slot,ruleVersion=1,kind=kind,locationId=loc,actorIds=actors,occurredEventClockMs=slot*7200000,changes=changes,newsTemplateId=template,newsParams={},status='history' if kind.startswith('expire') else 'active',read=False)
    s['eventJournal'].append(e)
    return eid
def conflict(s,loc,actors):
    b=s['activeCombat']
    if not b:return False
    roster=[s['player'] if i==s['player']['id'] else s['actors'][i] for i in b['actorIds']]
    return any(a['id'] in actors or a['locationId']==loc for a in roster)
def slot_step(s,slot):
    r=s['regionEvents'];ids=[]
    # Deterministic cleanup first; defer conflicting expiry without changing battle state.
    for key,kind in [('visitor','expireVisitor'),('notice','expireNotice')]:
        old=r[key]
        if old and old['expiresSlot']<=slot and not conflict(s,old['locationId'],[old.get('actorId','npc.master')]):
            for e in s['eventJournal']:
                if e['eventId']==old['eventId']:e['status']='history'
            r[key]=None
            ids.append(store_event(s,slot,kind,old['locationId'],[dict(kind=key,targetId=old['locationId'],before=1,after=0)],[],f'log.{kind.lower()}'))
    candidates=[]
    for e in sorted(CONTENT['jianghuEvents'],key=lambda x:x['id']):
        k=e['kind'];loc=e['locationId']
        if slot<s['eventCooldowns'].get(e['id'],0):continue
        if conflict(s,loc,['npc.merchant'] if k=='arrival' else ['npc.master'] if k=='notice' else ['npc.bandit']):continue
        if k=='arrival' and r['visitor'] is not None:continue
        if k=='notice' and r['notice'] is not None:continue
        if k=='threat' and r['threatByLocation'][loc]>=3:continue
        candidates.append(e)
    if candidates:
        _,roll=sample(seed(s['worldSeed'],slot,1,'world-event'),1,sum(e['weight'] for e in candidates))
        for e in candidates:
            roll-=e['weight']
            if roll<=0:break
        loc=e['locationId'];k=e['kind'];c=[]
        if k=='arrival':
            stock=next(x for x in s['shops'][e['targetId']]['stock'] if x['templateId']=='item.herb');before=stock['qty'];stock['qty']=min(stock['cap'],before+3)
            c=[dict(kind='visitor',targetId='npc.merchant',before=0,after=1),dict(kind='stock',targetId='item.herb',before=before,after=stock['qty'])]
            eid=store_event(s,slot,k,loc,c,['npc.merchant'],e['newsTemplateId']);r['visitor']=dict(eventId=eid,expiresSlot=slot+3,actorId='npc.merchant',locationId=loc)
        elif k=='notice':
            eid=store_event(s,slot,k,loc,[dict(kind='notice',targetId=e['targetId'],before=0,after=1)],['npc.master'],e['newsTemplateId']);r['notice']=dict(eventId=eid,expiresSlot=slot+4,locationId=loc,questId=e['targetId'])
        else:
            before=r['threatByLocation'][loc];r['threatByLocation'][loc]=before+1
            eid=store_event(s,slot,k,loc,[dict(kind='threat',targetId=loc,before=before,after=before+1)],['npc.bandit'],e['newsTemplateId'])
        ids.append(eid);s['eventCooldowns'][e['id']]=slot+e['cooldownSlots']
    s['nextEventSlot']=slot+1
    return ids
def catchup(old,now):
    s=copy.deepcopy(old);from_ms=s['lastSettledWallMs'];to=max(from_ms,now);delta=to-from_ms
    p=s['player'];gear={}
    items={i['instanceId']:i for i in s['inventories'][p['inventoryId']]['items']}
    templates={i['id']:i for i in CONTENT['items']}
    for iid in p['equipped'].values():
        if iid:
            instance=items[iid]
            for mod in (templates[instance['templateId']]['statModifiers'],instance['rolledModifiers']):
                for k,v in mod.items():gear[k]=gear.get(k,0)+v
    d=derived(p,gear);activity=s['offlineActivity'];safe=next(l['safe'] for l in CONTENT['locations'] if l['id']==p['locationId'])
    summary=dict(settlementId=f'settlement.{from_ms}.{to}',fromMs=from_ms,toMs=to,actualElapsedMs=delta,appliedMsByActivity=dict(hp=0,meditation=0,training=0,jianghu=min(delta,86400000)),hpGain=0,mpGain=0,trainingGains=[],eventIds=[],slotsProcessed=0,noNewEvents=True,clockWarning=now<from_ms)
    if safe and p['alive'] and p['hp']>0 and not s['activeCombat']:
        hp,carry,used=accrue(20*p['attributes']['constitution'],delta,s['regenCarries']['hp'],d['hp']-p['hp'])
        p['hp']+=hp;s['regenCarries']['hp']=carry;summary['hpGain']=hp;summary['appliedMsByActivity']['hp']=used
        if activity:
            k=activity['kind'];ms=min(delta,activity['maxDurationMs']-activity['elapsedEligibleMs']);rate=activity['rateMilliPerSec']
            if k=='meditation':
                g,carry,used=accrue(rate,ms,activity['carry'],d['mp']-p['mp']);p['mp']+=g;summary['mpGain']=g
                done=p['mp']==d['mp']
            else:
                art=p['arts'][activity['targetArtId']];gate=next(a['levelGate'] for a in CONTENT['arts'] if a['id']==activity['targetArtId'])
                before=art['level'];g,carry,used=accrue(rate,ms,activity['carry'],capacity(before,art['xp'],gate))
                l,x,accepted,reason=progress(before,art['xp'],g,gate);art.update(level=l,xp=x);done=reason is not None
                if g or done or activity['elapsedEligibleMs']+used>=activity['maxDurationMs']:
                    summary['trainingGains'].append(dict(artId=activity['targetArtId'],xpGain=accepted,levelBefore=before,levelAfter=l,stopReason=reason or ('duration' if activity['elapsedEligibleMs']+used>=activity['maxDurationMs'] else None)))
            activity['carry']=carry;activity['elapsedEligibleMs']+=used;summary['appliedMsByActivity'][k]=used
            if done or activity['elapsedEligibleMs']>=activity['maxDurationMs']:s['offlineActivity']=None
    s['eventClockMs'],slots=cap_clock(s['eventClockMs'],s['nextEventSlot'],delta)
    for slot in slots:summary['eventIds']+=slot_step(s,slot)
    summary['slotsProcessed']=len(slots);summary['noNewEvents']=not summary['eventIds']
    protected={r['eventId'] for r in (s['regionEvents']['visitor'],s['regionEvents']['notice']) if r}
    protected.update(summary['eventIds'])
    tail=s['eventJournal'][-200:]
    keep=protected|{e['eventId'] for e in tail}
    s['eventJournal']=[e for e in s['eventJournal'] if e['eventId'] in keep]
    s['lastSettledWallMs']=to;s['lastSummary']=summary
    return s,summary
