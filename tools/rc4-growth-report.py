"""Merge the eight routes. Segment on the first recorded crossing of each threshold."""
import csv,sys,statistics,collections
from pathlib import Path
root=Path(sys.argv[1])
out=Path('docs/p51')
def write(k,rows):
    with (out/('RC4_'+k+'.csv')).open('w') as f:csv.writer(f,lineterminator='\n').writerows(rows)
def read(f):
    with open(f) as h:return list(csv.reader(h))
def group(data):
    runs=collections.defaultdict(list)
    for row in data:
        runs[tuple(row[n] for n in (0,1,2,19))].append(row)
    return runs
rows=[]
for k in ['rest','g1','g2溪','g2煙雨','g5','limit','g7']:
    head,*data=read(root/'growth'/(k+'.csv'))
    rows+=data
runs=group(rows)
assert len(runs)==144
write('GROWTH',[head,*rows])
segments=[['版本','門派','悟性','玩法','種子','級段','累時','區間閉關%','請教%','實戰%','考校%']]
summary=[['門派','悟性','路線','種子','終時','終級','十時','三十時','五十時','百時','兩百時','總開銷占賞銀%','每時賞銀扣藥錢','計典賣每時淨入','職位']]
for k,rr in runs.items():
    r=rr[-1]
    lv=[next((x[4] for x in rr if t<=float(x[3])<t+1.1),'') for t in [10,30,50,100,200]]
    net=int(r[12])-int(r[11])
    summary.append([*k,*r[3:5],*lv,r[17],round(net/float(r[3]),3),round((net+int(r[18]))/float(r[3]),3),r[7]])
for v,groups in [('RC3',group(read(root/'og.csv')[1:])),('RC4',runs)]:
    for k,rr in groups.items():
        if k[2] not in ('混合','極限'):continue
        prev=[0]*4
        l=1
        for end in (20,50,80,100):
            r=next(x for x in rr if int(x[4])>=end)
            xp=list(map(int,r[20:24]))
            diff=[b-a for a,b in zip(prev,xp)]
            segments.append([v,*k,f'{l}–{end}',r[3],*[round(100*n/sum(diff),2) for n in diff]])
            prev=xp
            l=end
write('SOURCES',segments)
write('ROUTES',summary)
for v in ['RC3','RC4']:
    for route in ['混合','極限']:
        for end in (20,50,80,100):
            g=[r for r in segments if r[0]==v and r[3]==route and r[2]=='10' and r[5].endswith('–'+str(end))]
            print(v,route,end,*[round(statistics.mean(float(r[n]) for r in g),2) for n in range(6,11)])
