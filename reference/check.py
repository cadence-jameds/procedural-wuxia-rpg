"""Schema, cross-reference and selected deterministic contract checks."""
import copy,json,unittest
from model import *
from jsonschema import Draft202012Validator
SC=json.loads((BASE/'contracts/p1.schema.json').read_text())
SAVE=json.loads((BASE/'fixtures/save.v1.json').read_text())
def validate(x,kind):
    v=Draft202012Validator({'$defs':SC['$defs'],'$ref':'#/$defs/'+kind})
    errs=[(list(e.path),e.message) for e in v.iter_errors(x)]
    if errs:raise ValueError(errs)
def ids(rows):return {r['id'] for r in rows}
def semantic(c,s):
    loc={r['id']:r for r in c['locations']};arts={r['id']:r for r in c['arts']};moves={r['id']:r for r in c['moves']};edge={r['id']:r for r in c['edges']};npc=ids(c['npcs']);items={r['id']:r for r in c['items']};shop=ids(c['shops']);quests=ids(c['quests'])
    for name in ('locations','arts','moves','edges','factions','npcs','items','lootTables','shops','quests','jianghuEvents'):
        assert len(ids(c[name]))==len(c[name]),name
    for m in moves.values():
        assert m['artId'] in arts and m['id'] in arts[m['artId']]['moveIds']
        assert len(m['impactOffsetsTicks'])==len(m['powerBpByHit'])
        assert m['impactOffsetsTicks']==sorted(set(m['impactOffsetsTicks'])) and m['windupTicks']==m['impactOffsetsTicks'][0]
        assert set(m['logTemplateIds'].values())<=c['logTemplates'].keys()
    for a in arts.values():
        assert set(a['moveIds'])<=moves.keys()
        assert a['category']!='external' or len(a['moveIds'])>0
        assert a['schoolId'] is None or a['schoolId'] in ids(c['factions'])
    for l in loc.values():
        assert set(l['npcIds'])<=npc
        assert set(l['connectionIds'])<=edge.keys()
    adj={l:set() for l in loc}
    for e in edge.values():
        assert e['a'] in loc and e['b'] in loc and e['a']!=e['b']
        assert e['id'] in loc[e['a']]['connectionIds'] and e['id'] in loc[e['b']]['connectionIds']
        if e['walkable']:adj[e['a']].add(e['b']);adj[e['b']].add(e['a'])
    reached={'loc.qingxi'}
    while True:
        new=reached|set().union(*(adj[i] for i in reached))
        if new==reached:break
        reached=new
    assert reached==set(loc)
    for q in c['quests']:
        assert q['giverId'] in npc
        for r in q['rewards']:assert r['itemId'] is None or r['itemId'] in items
    for e in c['jianghuEvents']:
        assert e['locationId'] in loc and e['newsTemplateId'] in c['logTemplates']
        assert e['targetId'] in (shop if e['kind']=='arrival' else quests if e['kind']=='notice' else loc.keys())
    for sh in s['shops'].values():
        for stock in sh['stock']: assert stock['templateId'] in items and stock['qty']<=stock['cap']
    actors={s['player']['id']:s['player'],**s['actors']}
    seen=set()
    for a in actors.values():
        assert a['locationId'] in loc and a['inventoryId'] in s['inventories']
        inv=s['inventories'][a['inventoryId']]; it={i['instanceId']:i for i in inv['items']}
        assert len(it)==len(inv['items']) and not seen.intersection(it);seen.update(it)
        for i in it.values():assert i['templateId'] in items and i['quantity']<=items[i['templateId']]['stackCap']
        for slot,iid in a['equipped'].items():
            if iid:assert iid in it and items[it[iid]['templateId']]['equipSlot']==slot
        for k,aid in a['loadout'].items():
            if aid:assert aid in a['arts'] and aid in arts and arts[aid]['category']==k
        for aid,level in a['arts'].items():
            assert aid in arts and level['level']<=arts[aid]['levelGate']
            assert level['xp']<(need(level['level']) if level['level']<100 else 1)
    assert s['nextEventSlot']==s['eventClockMs']//7200000+1
    assert len(set(s['rewardLedger']))==len(s['rewardLedger'])
    assert len({e['eventId'] for e in s['eventJournal']})==len(s['eventJournal'])
    assert s['activeCombat'] is None or all(i in actors for i in s['activeCombat']['actorIds'])
    act=s['offlineActivity']
    if act:
        assert act['elapsedEligibleMs']<=act['maxDurationMs'] and act['rulesVersion']==s['rulesVersion']
        assert act['targetArtId'] in s['player']['arts'] if act['kind']=='training' else act['targetArtId'] is None
class Contract(unittest.TestCase):
    def setUp(self):self.s=copy.deepcopy(SAVE);self.t=self.s['lastSettledWallMs']
    def test_schema(self):
        Draft202012Validator.check_schema(SC)
        for v,k in [(RULES,'Rules'),(CONTENT,'Content'),(SAVE,'GameSave')]:validate(v,k)
        semantic(CONTENT,SAVE)
    def test_invalid(self):
        s=copy.deepcopy(SAVE);s['player']['hp']=-1
        with self.assertRaises(ValueError):validate(s,'GameSave')
    def test_prng(self):
        x=1;v=[]
        for _ in range(5):x=xorshift32(x);v.append(x)
        self.assertEqual(v,[270369,67634689,2647435461,307599695,2398689233])
    def test_stats(self):
        self.assertEqual(derived(self.s['player']),dict(hp=268,mp=152,atk=38,defense=19,accuracy=70,evasion=46,speed=3500))
    def test_damage(self):
        th=(7500,800,500,500)
        for d,want in [([0,9999,9999,9999,10000],66),([0,9999,0,9999,10000],29),([0,9999,9999,0,10000],99),([9999,0,0,0,10000],0),([0,0,0,0,10000],0)]:
            self.assertEqual(hit(80,50,12500,th,d,100)['appliedDamage'],want)
        self.assertEqual(hit(80,50,12500,th,[0,9999,9999,9999,10000],10,True)['hpAfter'],1)
    def test_training(self):
        self.assertEqual(need(1),120);self.assertEqual(rate_training(10,10000,10000),120)
        self.assertEqual(progress(1,0,120), (2,0,120,None))
        self.assertEqual(progress(99,need(99)-1,999),(100,0,1,'cap'))
        self.assertEqual(progress(1,0,999,1),(1,119,119,'gate'))
    def act(self,kind,rate,cap,target=None):
        self.s['offlineActivity']=dict(activityId='activity.demo',kind=kind,startWallMs=self.t,rateMilliPerSec=rate,carry=0,targetArtId=target,maxDurationMs=cap,elapsedEligibleMs=0,rulesVersion=1)
    def test_meditation(self):
        # Uses coherent fixture max HP/MP of 268/152.
        self.s['player']['hp']=100;self.s['player']['mp']=20
        self.act('meditation',840,86400000)
        v,r=catchup(self.s,self.t+600000)
        self.assertEqual((v['player']['hp'],v['player']['mp'],r['hpGain'],r['mpGain']),(268,152,168,132))
        self.assertIsNone(v['offlineActivity']);validate(v,'GameSave')
    def test_idle(self):
        self.s['player']['hp']=100;self.s['player']['mp']=20
        v,r=catchup(self.s,self.t+60000)
        self.assertEqual((v['player']['hp'],v['player']['mp']),(116,20))
    def test_hp_example(self):
        self.assertEqual(accrue(200,600000,0,130)[0],120);self.assertEqual(accrue(800,600000,0,80)[0],80)
    def test_training_cap(self):
        self.act('training',120,28800000,'art.palm')
        v,r=catchup(self.s,self.t+30*86400000)
        self.assertEqual(r['trainingGains'][0]['xpGain'],3456);self.assertIsNone(v['offlineActivity']);self.assertEqual(r['slotsProcessed'],12)
        v2,r2=catchup(v,self.t+30*86400000)
        self.assertEqual(v2['player']['arts'],v['player']['arts']);self.assertFalse(r2['eventIds'])
    def test_clock(self):
        v,r=catchup(self.s,self.t-1000);self.assertEqual(v['lastSettledWallMs'],self.t);self.assertTrue(r['clockWarning']);self.assertEqual(r['actualElapsedMs'],0)
    def test_event(self):
        v,r=catchup(self.s,self.t+18000000);self.assertEqual(r['slotsProcessed'],2)
        self.assertEqual(v['nextEventSlot'],3);validate(v,'GameSave');semantic(CONTENT,v)
        for e in v['eventJournal']:self.assertTrue(e['changes'])
        v2,r2=catchup(v,self.t+18000000);self.assertFalse(r2['eventIds'])
        self.assertEqual(v2['eventJournal'],v['eventJournal'])
    def test_partition(self):
        self.act('training',120,28800000,'art.palm');self.s['player']['hp']=100
        whole,_=catchup(self.s,self.t+18000000)
        a,_=catchup(self.s,self.t+1001);b,_=catchup(a,self.t+7200001);c,_=catchup(b,self.t+18000000)
        for k in ('player','offlineActivity','regenCarries','eventClockMs','nextEventSlot','regionEvents','shops','eventJournal','eventCooldowns'): self.assertEqual(whole[k],c[k],k)
    def test_combat_frozen(self):
        self.s['player']['locationId']='loc.bamboo';self.s['player']['hp']=50
        self.s['activeCombat']={'actorIds':['actor.player','npc.bandit']}
        v,r=catchup(self.s,self.t+86400000)
        self.assertEqual(v['player'],self.s['player']);self.assertEqual(v['activeCombat'],self.s['activeCombat'])
        self.assertFalse(any(e['locationId']=='loc.bamboo' for e in v['eventJournal']))
    def test_events_long(self):
        v=self.s
        for i in range(1,101):v,r=catchup(v,self.t+i*86400000)
        self.assertLessEqual(len(v['eventJournal']),202)
        self.assertEqual(v['regionEvents']['threatByLocation']['loc.bamboo'],3)
        self.assertEqual(v['nextEventSlot'],1201)
        self.assertEqual(v['inventories'],self.s['inventories']);validate(v,'GameSave');semantic(CONTENT,v)
    def test_reject_invalid_refs(self):
        c=copy.deepcopy(CONTENT);c['moves'][0]['artId']='art.missing'
        with self.assertRaises(AssertionError):semantic(c,self.s)
if __name__=='__main__':unittest.main(verbosity=2)
