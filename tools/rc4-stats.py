"""Summarize raw trials, with Wilson 95% intervals and explicit denominators."""
import sys,csv,math,collections,statistics
from pathlib import Path
def read(path):
    with open(path) as f:
        it=csv.reader(f);next(it);yield from it
def summary(k,rows):
    n=len(rows)
    def total(i):return sum(float(a[i]) for a in rows)
    def avg(i):return total(i)/n
    def ratio(i,j):return 100*total(i)/max(1,total(j))
    def pct(fn):return 100*sum(fn(r) for r in rows)/n
    p=pct(lambda a:a[6]=='sparWin')/100
    z=1.959964;d=1+z*z/n;mid=(p+z*z/(2*n))/d;err=z*math.sqrt((p*(1-p)+z*z/(4*n))/n)/d
    time=sorted(float(r[7]) for r in rows)
    qualified=[r for r in rows if int(r[15])]
    burst=sum(int(r[18])>0 for r in qualified)
    return [k,n,*[round(x,3) for x in (p*100,(mid-err)*100,(mid+err)*100,avg(7),statistics.median(time),time[math.ceil(.1*n)-1],time[math.ceil(.9*n)-1],avg(8),ratio(9,10),ratio(11,13),ratio(12,13),avg(14)*100,len(qualified),burst,100*burst/max(1,len(qualified)),avg(19),avg(20),avg(21),pct(lambda r:r[6]=='defeat'),pct(lambda r:r[6]=='retreat'),pct(lambda r:r[6] not in ('sparWin','sparLoss')),sum(int(r[16])<3 and not int(r[18]) for r in qualified),sum(int(r[16])>=3 and not int(r[18]) for r in qualified))]]
def run(folder):
    groups=collections.defaultdict(list);rowkeys=[]
    for file in sorted(folder.glob('*.csv')):
        for a in read(file):
            cat,persona,l,x,y,seed=a[:6]
            rowkeys.append((cat,persona,l,x,y,seed,*a[-2:]))
            if persona in ['鏡','陣']:
                if persona=='鏡':
                    groups['鏡'].append(a);groups['鏡/'+l+'/'+x].append(a)
                else:
                    if x>y:
                        x,y=y,x
                        a=a.copy();a[6]={'sparWin':'sparLoss','sparLoss':'sparWin'}.get(a[6],a[6])
                    for v in [l,'總']:groups['矩陣/'+v+'/'+x+'對'+y].append(a)
            else:
                groups[persona+'/'+cat].append(a)
                if persona=='B':
                    for q in [x,'策'+a[23],'速'+a[22]]:groups['B/'+cat+'/'+q].append(a)
                else:
                    groups[persona+'/'+l].append(a)
                    groups[persona+'/'+cat+'/'+l].append(a)
    assert len(rowkeys)==102720
    return rowkeys,groups
rows=['版本,組別,場,勝率%,下界%,上界%,均秒,中位秒,P10,P90,出招,命中%,閃避%,招架%,效果提示%,合格,爆發場,合格爆發%,傷害,耗氣,用藥,致死敗%,撤離%,其他%,未達三勢,達勢未爆'.split(',')]
root=Path(sys.argv[1])
old,g=run(root/'old');new,h=run(root/'new')
assert old==new
for k in sorted(g):
    for v,r in [('RC3',g),('RC4',h)]:rows.append([v,*summary(k,r[k])])
with open('docs/p51/RC4_COMBAT.csv','w') as f:csv.writer(f,lineterminator='\n').writerows(rows)
for r in rows:
    if r[0]=='RC4' and (r[1]=='鏡' or r[1].startswith('B/') and r[1].count('/')==1):print(r[1],r[3],r[6],r[17])
