import json,sys,subprocess
from pathlib import Path
p=Path("docs/p51")
stages="來源與架構 武學 師門 離門恩怨 交手生死 野外秘籍 物品生活 整合驗收".split()
items="配置 跨派 武器記憶 招式 拜師 輩分 離門 改投 九階掌門 首席競爭 門派管理 交手模式 職務補位 繼承 重傷 追捕 野外 秘籍物品 殘頁 倉庫 生活 閉關 尋路 舊檔 長期模擬".split()
f=p/'checklist.json'
d=json.loads(f.read_text()) if f.exists() else dict(stages={s:"pending" for s in stages},acceptance={str(i+1)+s:"pending" for i,s in enumerate(items)})
n=int(sys.argv[1])
d['stages'][stages[n-1]]=sys.argv[2]
for pair in sys.argv[4:]:
 i,state=pair.split('=')
 d['acceptance'][i+items[int(i)-1]]=state
f.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
with (p/'PROGRESS.md').open('a') as out:
 print('\n##',n,stages[n-1],sys.argv[2],file=out)
 print('前次提交',subprocess.check_output(['git','rev-parse','--short','HEAD'],text=True).strip(),sys.argv[3],file=out)
 print('待辦見 checklist.json。',file=out)
