import csv
U=10**8
def need(l):return (l+1)**2*(l+100)//100+1
def rate(l,new):
    base=840*(l+19)
    return base*max(30,100-7*max(0,l-5))//100 if new else base
def sim(new):
    t=x=0
    for l in range(1,100):
        r=rate(l,new)
        d=(need(l)*U-x+r-1)//r
        if t<=28800000<t+d:print('8h',l,(x+(28800000-t)*r)/U)
        x+=d*r-need(l)*U
        t+=d
        yield r/100000,t/3600000
with open('pace.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['目前等級','升級需求','RC1每秒','RC1累積至下一級小時','RC2每秒','RC2累積至下一級小時'])
    for l,(a,b) in enumerate(zip(sim(False),sim(True)),1):
        w.writerow([l,need(l),*a,*b])
        if l+1 in (5,10,15,20,28,30,50,90,100):print(l+1,round(a[1],3),round(b[1],3))
