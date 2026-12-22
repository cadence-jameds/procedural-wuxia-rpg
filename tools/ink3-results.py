"""Generate the measurement appendix from both runs, retaining all outliers."""
from pathlib import Path
import json, sys
from statistics import mean
log=Path(sys.argv[1])/'log'
def rows(k):
    return [json.loads(x) for x in (log/k).read_text().splitlines()]
def table(title,columns,data):
    out.extend(['','## '+title,'',' | '.join(columns.split()),' | '.join('---' for c in columns.split())])
    for row in data:
        assert len(row)==len(columns.split()),row
        out.append(' | '.join(f'{v:.2f}' if isinstance(v,float) else str(v) for v in row))
out=['# 紙上山河 · 同機量測附表','','Chromium 156，Linux 雲端，SwiftShader，標準畫質，裝置像素比 1。時長與幀間隔單位為毫秒。記憶體為 Chromium 提供的 JavaScript 堆 KiB，未含圖面、顯示記憶體及瀏覽器其他進程。長幀計相鄰提交超過 50 ms。1% Low 用最慢 1% 間隔的平均值換算 FPS。各組完整紀錄另附。']
table('容量（bytes）','版本 純遊戲 gzip-9 Brotli 初始封裝存檔 離線包',[[x[k] for k in ['version','bytes','gzip','brotli','save','zip']] for x in rows('bytes')])
out+=['','純遊戲合計四個檔案，壓縮分檔計算。初始存檔為悟性十、海棠世界的知返，用相同入口建立並經 pack 序列化。離線包另含啟動程式及文字說明。']
scenes=[];cold=[];loads=[];crowds=[];switch=[];groups={};costs=[]
metric=['fps','mean','p95','p99','low','long','before','after']
for version in ['2','3']:
    v='RC'+version
    a=rows('rc'+version+'.jsonl')
    assert len(a)==15
    for x in a:
        assert x['ms']>=30000
        groups.setdefault(x['k'],{}).setdefault(v,[]).append(x)
        scenes.append([v,x['k'],x['run'],x['viewport']['width'],x['localActors'],x['ms'],x['submitFps'],*[x[k] for k in metric]])
    a=rows('load'+version)
    n,ms=a[0]['rebuild']
    cold.append([v,n,ms,ms/n,*[a[0][k][1] for k in ['cliff','ranges','paper','grove','render']]])
    for x in a[1:]:
        assert x['ms']>=30000 and x['actors']==x['count']
        loads.append([v,x['count'],x['ms'],*[x[k] for k in metric]])
        costs.append([v,x['count'],*[x['cost'][k][1]/x['frames'] for k in ['draw','flush','render']]])
    a=rows('crowd'+version)
    for x in a:
        assert x['ticks']>0 and x['actors']==[x['count']] and not x['errors']
        crowds.append([v,x['count'],x['ms'],x['ticks'],*[x[k] for k in metric]])
    b=rows('switch'+version)
    assert len(b)==14
    for keys,arr in [('初訪',[b[i] for i in (0,1,4,5,8,9,10)]),('返回',[b[i] for i in (2,3,6,7,11,12,13)])]:
        switch.append([v,keys,len(arr),sum(x['cost'].get('rebuild',[0])[0] for x in arr),mean(x['submit'] for x in arr),mean(x['twoFrames'] for x in arr),max(x['twoFrames'] for x in arr)])
assert len(loads)==len(crowds)==14
table('84 次場景繪製','版本 重建次數 重建總計 每次重建 山岩 遠山 宣紙 樹叢 總渲染',cold)
table('切換定位','版本 類別 次數 重建 同步均值 兩幀均值 兩幀最長',switch)
table('正式遊戲各組平均','地點 每版次數 RC2幀率 RC3幀率 RC2低幀 RC3低幀',[[name,len(group['RC2']),*[mean(x[k] for x in group[v]) for k in ['fps','low'] for v in ['RC2','RC3']]] for name,group in groups.items()])
out+=['','青溪村 qingxi、白沙鎮 market、聽竹林 bamboo、斷霞嶺 ridge、天池秘境 summit、怒濤崖 tide、千葦迷林 reed、雪嶺古道 plum、青溪村手機 phone。後三處試煉以受控戰鬥開局，一倍速，含窗口內的結算。390 指 390×844，1440 指 1440×900。人數為當地存檔中的存活角色含主角，未計動態巡行者，亦非逐幀可見人數。提交欄計 WebGL 人物呼叫，FPS 計包住提交的瀏覽器動畫回呼完成速率。兩者都不能量出實體顯示器呈現幀率。原始 open 是按關閉前到首次提交的間隔，不作換景統計。']
header='FPS 平均 P95 P99 低幀 長幀 堆前 堆後'
table('正式遊戲逐段','版本 地點 次 寬 當地人數 取樣長度 提交 '+header,scenes)
out+=['','以下兩組均為 1440×900 標準畫質。斷霞嶺計提交速率，聽潮臺計完整客戶端完成場景繪製的速率。壓力測試為指定人數的場景快照。']
table('斷霞嶺 · 獨立繪製','版本 人數 取樣長度 '+header,loads)
table('斷霞嶺 · 每次提交的同步成本','版本 人數 人物幾何 WebGL提交 渲染合計',costs)
table('聽潮臺 · 完整更新','版本 人數 取樣長度 世界步數 '+header,crowds)
Path('docs/art-rc3/RESULTS.md').write_text('\n'.join(out)+'\n')
