"""Python 3, standard library. Integer units = 1e-8 XP, clock = ms."""
import csv, math
U=10**8
def need(l): return (l+1)**2*(l+100)//100+1
def base(l,legacy=False): return 100+15*l+5*l*l if legacy else need(l)
def rate(l,mode='B',place=14000,insight=10,basic=1,diff=10000):
    if mode in ('RC7','A'):return 120*(10000+150*(insight-10))*place*diff//10**12*100
    return 12000*(10000+250*(insight-10))*place*diff*(l+19+min(10,max(0,basic-l)))//(20*10**12)
def up(state,ms,**kw):
    l,x=state
    while ms and l<100:
        r=rate(l,**kw)
        n=need(l)*U-x
        d=min(ms,(n+r-1)//r)
        x+=d*r
        ms-=d
        if x>=need(l)*U:
            x-=need(l)*U
            l+=1
    return (l,x if l<100 else 0)
def migrate(l,x):return (l,0 if l==100 else x*need(l)//base(l,True))
def teach(l,intel=10):
    return min(max(1,need(l)//4),intel+l//4)
def main():
    modes=['RC7','A','B']
    totals=[0.]*3
    with open('levels.csv','w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow(['目前等級','RC7需求','新需求','B每秒','B每點潛能','RC7單級小時','A單級小時','B單級小時','RC7累積至下一級小時','A累積至下一級小時','B累積至下一級小時'])
        for l in range(1,100):
            h=[base(l,m=='RC7')*U/rate(l,m)/3600000 for m in modes]
            totals=[a+b for a,b in zip(totals,h)]
            w.writerow([l,base(l,True),need(l),rate(l)/100000,teach(l)]+h+totals)
            assert migrate(l,base(l,True)-1)[1]<need(l)
            if l in (9,19,29,49,99):print('to',l+1,*(round(v,3) for v in totals))
    assert [need(i) for i in [1,10,50,99]]==[5,134,3902,19901]
    assert migrate(10,375)==(10,67)
    assert rate(1)==16800 and rate(1,basic=50)==25200
    for place in (10000,11000,12000,14000):
        for insight in (5,10,20):
            for basic in (1,50):
                k=dict(place=place,insight=insight,basic=basic)
                a=up((1,0),28800000,**k)
                s=(1,0)
                for i in range(480):s=up(s,60000,**k)
                assert s==a
    assert up((99,0),28800000)==(100,0)
    print('8h',up((1,0),28800000),'24 split checks passed')
if __name__=='__main__':main()
