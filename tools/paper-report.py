"""Produce paired measurements from paper-perf and isolated paper-load logs."""
import json
import sys
from pathlib import Path
from statistics import mean

root = Path(sys.argv[1])
logs = root / 'log'
def rows(name):
    return [json.loads(x) for x in (logs/name).read_text().splitlines()]
def validate(sample, n):
    assert len(sample)==n
    assert all(r['ms']>=30000 and r['frames']>0 and r['low']>0 for r in sample)
first, base, current = [rows(f+'.jsonl') for f in ('base','recheck','final')]
for sample in (first,base,current):
    validate(sample,9)
    assert [r['k'] for r in sample]==['qingxi','market','bamboo','ridge','summit','tide','reed','plum','phone']
old, *stress1 = rows('stress1')
new, *stress2 = rows('stress2')
for sample in (stress1,stress2):
    validate(sample,4)
    assert all(r['actors']==r['count']==k for r,k in zip(sample,[1,10,20,40]))
labels=['青溪村','白沙鎮','聽竹林','斷霞嶺','天池秘境','怒濤崖試煉','千葦迷林試煉','雪嶺古道試煉','青溪村手機']
def metrics(r):
    return f"{r['fps']:.2f} | {r['ms']/r['frames']:.2f} | {r['p95']:.2f} | {r['low']:.2f} | {r['before']/1024:.1f} → {r['after']/1024:.1f}"
out=['# 紙上山河 · 效能與容量', '',
'## 同場對照', '',
'雲端 Debian 13，Chromium 156.0.8078.79，無頭 SwiftShader WebGL2、軟體 Canvas2D，裝置像素比 1。每地另開瀏覽器環境，匯入同一套受控角色，標準畫質，相同視角與種子。手機 390×844，其餘 1440×900。啟動暖機 900 毫秒，連續 30 秒以上取人物層 drawArrays 提交間隔。計時不包含開機。首領從交手中開始，若在窗口內結束，保留後續場景，沒有重置或強制延長交手。', '',
'每列為單個時間窗。FPS 為觀測提交數除以秒數，平均幀時與 P95 單位為毫秒，1% Low 為最慢百分之一平均間隔的倒數。堆積從 performance.memory 讀取 JavaScript 記憶體，單位 MiB，不含顯存，受回收時點影響。這些數據不能推算實體手機耗電或獨立顯卡的呈現幀率。', '',
'地點 | 版本 | FPS | 平均幀時 | P95 | 1% Low | 堆積起訖',
'---|---|---:|---:|---:|---:|---:']
for label, x,y in zip(labels,base,current):
    out.extend([f'{label} | RC1 | {metrics(x)}',f'{label} | RC2 | {metrics(y)}'])
def avg(arr):
    return mean(r['fps'] for r in arr[:8])
out.extend(['',f'八個桌面場景等權平均由 {avg(base):.2f} 變為 {avg(current):.2f} FPS，手機青溪村由 {base[-1]["fps"]:.2f} 變為 {current[-1]["fps"]:.2f} FPS。桌面達 35 FPS 有 {sum(r["fps"]>=35 for r in current[:8])}/8，手機目標 45 FPS {"達標" if current[-1]["fps"]>=45 else "未達"}。', '',
'平均幀率下降的場景有 '+('、'.join(f"{name}（{y['fps']-x['fps']:.2f} FPS）" for name,x,y in zip(labels,base,current) if y['fps']<x['fps']) or '零處')+'。單次差距可能受執行緒排程、模擬中的世界事件、回收與雲端負載影響。', '',
f'RC1 原報告手機 41.34、桌面 24.95 FPS。本次第一批重跑的手機 {first[-1]["fps"]:.2f}、桌面青溪村 {first[0]["fps"]:.2f}。因工作階段中斷後雲端吞吐有差異，主表改採同工作階段重測的 RC1 全九組。保留先前 base、重測 recheck、候選 final 三份 JSONL。', '',
'## 同畫面人物壓力', '',
'開發量測以同一支正式 scene 原始碼另建加計時器的版本，在斷霞嶺控制同屏人物數，維持鏡頭和預設畫質。每檔 30 秒以上，未經一般 UI 與世界更新，僅用於定位渲染成本。RC1 首輪取樣雲端負載未鎖定，勿視為硬體提升幅度。', '',
'同屏 | 版本 | FPS | 平均幀時 | P95 | 1% Low | 堆積起訖 | 每幀建模毫秒 | 每幀提交毫秒',
'---|---|---:|---:|---:|---:|---:|---:|---:'])
for x,y in zip(stress1,stress2):
    for title,r in [('RC1',x),('RC2',y)]:
        out.append(f"{r['count']} | {title} | {metrics(r)} | {r['cost']['draw'][1]/r['frames']:.2f} | {r['cost']['flush'][1]/r['frames']:.2f}")
out.extend(['','## 工序抽樣','',
'四次地景與八十次正式事件取樣。用同一腳本在函式前後記錄時間，列呼叫數與每次平均毫秒，包含子呼叫，欄位不能相加。冷啟、快取命中與穩態混合，不能等同穩態每幀成本。破折號表示沒有呼叫。', '',
'函式 | 用途 | RC1 次數 / ms | RC2 次數 / ms','---|---|---:|---:'])
def entry(d,k):
    return f'{d[k][0]} / {d[k][1]/d[k][0]:.3f}' if k in d else '—'
for key, name in zip('paper ranges cliff stairs grove brook pool fall draw flush flourish rebuild render'.split(),'宣紙 連峰 近岩 山道 草木 溪岸 水潭 瀑布 人物 頂點提交 招式 地景重建 畫面'.split()):
    out.append(f'{key} | {name} | {entry(old,key)} | {entry(new,key)}')
out.extend(['','## 純遊戲建置','',
'按各提交以同一份依賴重建，計入 HTML、CSS、JS 與離線快取程式，未壓縮。各段差額包含打包器重排。','',
'批次 | 提交 | bytes | 新增','---|---|---:|---:'])
prev=None
for label, row in zip(['RC1','宣紙','人物','地形','構圖','演出','效能及開卷'],(logs/'bytes').read_text().splitlines(),strict=True):
    ref,n=row.split()
    n=int(n)
    out.append(f'{label} | {ref} | {n:,} | {n-prev:+,}' if prev else f'{label} | {ref} | {n:,} | —')
    prev=n
assert sum(p.stat().st_size for p in Path('dist').rglob('*') if p.is_file())==prev
out.extend(['',f'RC2 共 {n:,} bytes，比 RC1 增 {n-487648:,} bytes（{100*(n/487648-1):.2f}%）。1 KB = 1000 bytes。玩家包另含 Node.js 本機啟動器、批次檔與說明，沒有測試、素材包或影片。'])
out.extend(['','## 瓶頸判讀','',
'人物管面使用共用圓周取樣點，相鄰面重用端點。頂點資料保留在可擴容的浮點陣列，只提交已寫入部分。探索時將人物繪圖緩衝與大範圍文字特效分開裁切，維持原解析度、相機、抗鋸齒和視野。戰鬥保留原本的揮擊範圍。', '',
f'代價集中在換景。地景重建每次平均由 {old["rebuild"][1]/old["rebuild"][0]:.1f} 增至 {new["rebuild"][1]/new["rebuild"][0]:.1f} 毫秒。紙紋首次建立、連峰和岩壁筆觸均有開銷。紙紋一經生成即重用，靜態山景由地景快取保留，兩者都未逐幀重建。', '',
'青溪村桌面、千葦迷林和雪嶺古道試煉的 1% Low 低於對照，仍可能出現短暫停頓。高密度人物測試亦會掉幀。40 人時每幀耗時遠高於 JavaScript 建模與提交時間，另有軟體光柵、合成及排程成本，未做 GPU 計時，無法逐項歸因。'])
Path('docs/art-rc2/PERFORMANCE.md').write_text('\n'.join(out)+'\n')
