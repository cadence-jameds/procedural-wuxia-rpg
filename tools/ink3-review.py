"""Package verified evidence. Usage: python tools/ink3-review.py ../finish .."""
from html import escape, unescape
import re
import json
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, ZIP_DEFLATED

base, dest = map(Path, sys.argv[1:3])
docs = Path("docs/art-rc3")
names = dict(zip("qingxi school bamboo market ferry valley cavern ridge summit tidehall tidecourt tidewild reedhall reedcourt reedwild plumhall plumcourt plumwild".split(),
                 "青溪村 雲松武館 聽竹林 白沙鎮 石渡 藥泉谷 回聲洞 斷霞嶺 天池秘境 澄江水寨 聽潮臺 怒濤崖 葦渡山門 洗劍池 千葦迷林 照雪山莊 寒梅庭 雪嶺古道".split(), strict=True))
header = """<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>青溪行記 · 紙上山河</title>
<style>body{background:#f3efdf;color:#263438;font:17px/1.65 serif;max-width:1300px;margin:auto;padding:1.2em}
h1{letter-spacing:.12em}h2{border-top:1px solid #607f79;margin:1.8em 0 .5em;padding-top:.4em}
b{color:#973725}a{color:#254d4a;text-underline-offset:.3em;margin-right:1em}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,345px),1fr));gap:1.3em}
img,video{display:block;max-height:70vh;width:100%;object-fit:contain;background:#e7dfc9}
figure{margin:0}figcaption{text-align:center;padding:.35em}</style>
<b>青溪行記　／　墨韻江湖・紙上山河</b>"""
def bundle(kind, groups, note, extra=()):
    file = dest / f"Qingxi-Ink3-{kind}.zip"
    with ZipFile(file,"w") as z:
        parts=[header, f'<h1>{groups[0][0]}</h1><p>{note}</p>', ''.join(f'<a href="#s{i}">{title}</a>' for i,(title,_) in enumerate(groups))]
        for i,(title,group) in enumerate(groups):
            parts.append(f'<h2 id="s{i}">{title}</h2><section>')
            for label, f in group:
                key = title + "/" + f.name
                assert f.stat().st_size and key not in z.namelist()
                z.write(f,key)
                url=escape(key)
                tag=f'<video controls preload="none" src="{url}"></video>' if f.suffix=='.webm' else f'<a href="{url}"><img loading="lazy" src="{url}" alt="{escape(label)}"></a>'
                parts.append(f'<figure>{tag}<figcaption>{escape(label)}</figcaption></figure>')
            parts.append('</section><a href="#">回卷首</a>')
        z.writestr("目錄.html","\n".join(parts)+"</html>",compress_type=ZIP_DEFLATED)
        for f in extra:
            z.write(f,f.name,compress_type=ZIP_DEFLATED)
    print(file.name,file.stat().st_size)
def jpg(folder):
    return [(p.stem,p) for p in sorted((base/folder).glob('*.jpg'))]
def screens():
    before=base.parent/'paper'/'shots'
    groups=[]
    for w,device in [(1440,'桌面'),(390,'手機')]:
        for directory,label in [(base/'shots','紙上山河'),(base/'comp','兩版比較'),(before,'前版原圖')]:
            entries=[]
            for k,name in names.items():
                src=f"{k}-{w}.jpg"
                old=before/src
                if directory==base/'comp':
                    subprocess.run(['montage',str(old),str(base/'shots'/src),'-tile','2x1','-geometry','+1+0','-quality','96',str(directory/src)],check=True)
                entries.append((name,directory/src))
            groups.append((device+label,entries))
    close=dest/'Qingxi-Ink3-Tide.jpg'
    subprocess.run(['montage',str(base/'old/tidewild-1440.jpg'),str(base/'shots/tidewild-1440.jpg'),'-tile','2x1','-crop','530x420+672+308','-geometry','+2+0','-quality','98',str(close)],check=True)
    groups.extend([('怒濤崖石臺',[('左舊右新',close)]),('正式遊戲開卷',[('首頁',base/'shots/home.jpg')]),('操作與交手',jpg('ui')),('回歸',jpg('regression'))])
    bundle("Screens",groups,"點圖開原圖。比較圖左為 Art RC2，右為 Art RC3。十八地受控角色使用相同海棠種子、地圖錨點、時鐘及標準畫質。操作與交手另用測試存檔，回歸包括建角與離線重開。",[docs/'BUGFIX.md',docs/'VISUAL.md'])
    for group,keys in [('Shores','qingxi ferry valley tidehall tidecourt tidewild summit reedcourt reedwild'),('Peaks','ridge tidewild plumwild summit')]:
        subprocess.run(['montage',*[str(base/'comp'/(k+'-1440.jpg')) for k in keys.split()],'-geometry','1600x500+1+2','-tile','1x','-quality','94',str(dest/('Qingxi-Ink3-'+group+'.jpg'))],check=True)
def film():
    groups=[]
    for title,labels in [
        ('三派試煉',{'06-tide':'澄江疊浪','07-reed':'葦渡連劍','08-plum':'照雪霜梅'}),
        ('循階往返',{'walk-'+k:names[k] for k in ['ridge','tidewild','plumwild','summit']}),
        ('同屏測試',{'crowd-'+str(n):f'聽潮臺 · {n} 人' for n in [20,40,60]})]:
        groups.append((title,[(label,base/'film'/(k+'.webm')) for k,label in labels.items()]))
    for _,entries in groups:
        for label,f in entries:
            duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],text=True).strip())
            assert duration>6
            print(label,round(duration,2))
    bundle('Film',groups,'受控角色匯入正式離線遊戲，試煉以八十級角色一倍速自動交手，登山採鍵盤與點地操作。同屏為完整客戶端測試建置，人物以指定數量的快照繪製，沒有新增 NPC 智能。WebM 無聲，雲端軟體繪圖，錄製時可能有重複幀。',[base/'log/film',base/'log/crowd-film',*sorted((base/'log').glob('walk-*'))])
def moves():
    entries=jpg('moves')
    events=json.loads((base/'moves/events.json').read_text())
    assert len(entries)==len(events)==80
    assert len({x['id'] for x in events})==80
    for e,(name,f) in zip(events,entries):
        assert name==e['name']
    assert set(subprocess.check_output(['identify','-ping','-format','%wx%h\\n',*[p for _,p in entries]],text=True).split())=={'1280x800'}
    bundle('Moves',[(f'{i+1:02d} 至 {i+20:02d} 式',entries[i:i+20]) for i in range(0,80,20)],
           '受控角色匯入正式客戶端，從命中前一刻繼續，在右方相符的傷害字樣出現時暫停畫面。每招各一次，並非同一場連續交手。',[base/'moves/events.json',docs/'SKILLS.md',docs/'MOVES.md'])
def review():
    commits=subprocess.check_output(['git','log','--reverse','--format=%H %s','962550b..HEAD'],text=True)
    (dest/'Qingxi-Ink3-Commits.txt').write_text(commits)
    with ZipFile(dest/'Qingxi-Ink3-Review.zip','w',ZIP_DEFLATED) as z:
        z.writestr("COMMITS.txt",commits)
        for pat in ('docs/art-rc3/*.md','tools/ink3-*','tests/ink3*','tests/paper*','tests/art-*.mjs','tests/rc3-routes.mjs','tests/rc4-import.mjs','tests/p51-encounters.mjs','tests/browser.mjs'):
            for f in sorted(Path('.').glob(pat)):
                z.write(f)
        for f in sorted((base/'log').glob('*')):
            if f.is_file(): z.write(f,'logs/'+f.name)
        z.write(base/'moves/events.json','events.json')
    for kind in ('Paper-RC3','Ink3-Screens','Ink3-Film','Ink3-Moves','Ink3-Review'):
        file=dest/('Qingxi-'+kind+'.zip')
        with ZipFile(file) as z:
            assert z.testzip() is None
            if kind.split('-')[-1] in ['Screens','Film','Moves']: assert '目錄.html' in z.namelist()
            if '目錄.html' in z.namelist():
                links=re.findall(r'(?:src|href)="([^"#]+)"',z.read('目錄.html').decode())
                assert all(unescape(path) in z.namelist() for path in links)
                assert {unescape(p) for p in links}=={p for p in z.namelist() if p.endswith(('.jpg','.webm'))}
            print(file.name,file.stat().st_size,len(z.namelist()))
for name in sys.argv[3:] or ['screens','film','moves','review']:
    {'screens':screens,'film':film,'moves':moves,'review':review}[name]()
