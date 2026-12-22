"""Make review tables from paired group rows, never from acceptance targets."""
from pathlib import Path
import csv, statistics
out=Path('docs/p51')
def read(k):
    with (out/f'RC4_{k}.csv').open() as f:return list(csv.reader(f))[1:]
combat={(r[0],r[1]):r for r in read('COMBAT')}
def table(title,head,rows):
    lines.extend(['', '## '+title, '', '|'+head+'|', '|'+('---|'*(head.count('|')+1))])
    lines.extend('|'+('|'.join(map(str,row)))+'|' for row in rows)
lines=['# 青溪行記 P5.1 RC4 實測數據','', '各類各 1,800 場推薦配置。時間按一倍模擬秒。合格爆發率只計已解鎖且啟用核心招式，命中並消耗至少三層算一次。未爆場分未曾滿三層、到過三層兩欄。']
pairs=[]
for name in '遠弱 普通 同級 同門 切磋 精英 考校 大比 怒濤 千葦 雪嶺 隱士 爭掌'.split():
    old,r=[combat[v,'B/'+name] for v in ('RC3','RC4')]
    pairs.append([name,old[3],r[3],r[4]+'–'+r[5],old[6],r[6],r[7],r[8]+'–'+r[9],r[16]+'/'+r[15],r[17],*r[24:26]])
table('配對對照','對手|RC3 勝%|RC4 勝%|95% 區間|原均秒|均秒|中位秒|P10–P90|爆發／合格|爆發%|未滿|滿而未爆',pairs)
for group in ['鏡','矩陣']:
    pairs=[]
    for (version,key),r in combat.items():
        if version!='RC4' or not key.startswith(group+'/') or '/總/' in key:continue
        name=key.split('/')[-1]
        if name in [p[0] for p in pairs]:continue
        row=[name]+[combat[version,group+'/'+str(l)+'/'+name][3] for l in (20,40,60,80,100)]
        if group=='矩陣':row.extend(combat[v,'矩陣/總/'+name][3] for v in ['RC3','RC4'])
        pairs.append(row)
    table(('五路鏡像' if group=='鏡' else '同級交叉勝率')+'（%）','配置|20|40|60|80|100'+('|RC3 合計|RC4 合計' if group=='矩陣' else ''),pairs)
lines+=['','鏡像每格 600 場，RC4 共 15,000 場，玩家位 50.207%。對戰矩陣每格 600 場，雙方各在玩家位 300 次，勝率歸到名稱左方。招式、傷害、耗氣等欄仍以實際玩家位為準。']
routes=read('ROUTES')
sources=read('SOURCES')
for mode in ['混合','極限']:
    pairs=[]
    for r in routes:
        if r[2]!=mode:continue
        levels=[m[6] for m in sources if m[0]=='RC4' and m[1:5]==r[:4]]
        pairs.append([r[0],r[1],r[3],*levels])
    table(mode+'養成（小時）','門派|悟性|世界|20|50|80|100',pairs)
def avg(g,j):return round(statistics.mean(float(r[j]) for r in g),3)
pairs=[]
for v in ['RC3','RC4']:
    for m in ['混合','極限']:
        for l in ['1–20','20–50','50–80','80–100']:
            g=[r for r in sources if r[0]==v and r[2]=='10' and r[3]==m and r[4]=='溪' and r[5]==l]
            pairs.append([v,m,l,*[avg(g,j) for j in range(6,11)]])
table('同世界「溪」悟性十，三派平均累時與各段主修熟練來源','版本|路線|級段|累時|閉關%|請教%|實戰%|考校%',pairs)
table('純探索用藥，第 200 小時','門派|悟性|世界|10|30|50|100|200|藥費占賞銀%|扣藥後每小時|加計典賣',[ [r[0],r[1],r[3],*r[6:14]] for r in routes if r[2]=='野外用藥'])
table('其他路線，兩世界三派的實測範圍','路線|悟性|時數下界|上界|最低級|最高級',[[mode,iq,min(float(r[4]) for r in g),max(float(r[4]) for r in g),min(int(r[5]) for r in g),max(int(r[5]) for r in g)] for mode in ['閉關','野外無藥','只辦差','請教','繼承'] for iq in ['10','13','16'] if (g:=[r for r in routes if r[1]==iq and r[2]==mode])])
(out/'RC4_TABLES.md').write_text('\n'.join(lines)+'\n')
