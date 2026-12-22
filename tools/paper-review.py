"""Package verified evidence. Usage: python tools/paper-review.py ../paper .."""
from html import escape
import json
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, ZIP_DEFLATED

base, dest = map(Path, sys.argv[1:3])
docs = Path("docs/art-rc2")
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
    file = dest / f"Qingxi-Paper-{kind}.zip"
    with ZipFile(file,"w") as z:
        parts=[header, f'<h1>{groups[0][0]}</h1><p>{note}</p>', ''.join(f'<a href="#s{i}">{title}</a>' for i,(title,_) in enumerate(groups))]
        for i,(title,group) in enumerate(groups):
            parts.append(f'<h2 id="s{i}">{title}</h2><section>')
            for label, f in group:
                key = title + "/" + ('05-bends.webm' if f.parent.parent.name=='path' and f.suffix=='.webm' else f.name)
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
    groups=[]
    for w,device in [(1440,'桌面'),(390,'手機')]:
        for directory,label in [('comp','兩版比較'),('shots','紙上山河'),('before','前版原圖')]:
            groups.append((device+label,[(name,base/directory/f"{k}-{w}.jpg") for k,name in names.items()]))
    groups.extend([
        ('用筆與人物',[(label,base/'comp'/(k+'.jpg')) for k,label in zip(['hero1440','hero390','paper','brush','rocks'],['三版人物 · 桌面','三版人物 · 手機','紙面與枯草','竹葉飛白','山腳積墨'])]),
        ('開卷',jpg('cover')),
        ('操作與交手',[(name,p) for name,p in jpg('ui') if '開卷' not in name]),
        ('彎道',jpg('path/ui')),
        ('回歸',jpg('regression'))])
    bundle("Screens",groups,"點圖開原圖。兩版比較左為 Art RC1，右為 Art RC2。三版人物由左至右為 P5.1 RC4、Art RC1、Art RC2。場景取自相同錨點、同一遊戲時刻及海棠種子。操作與交手另用受控存檔。",[docs/'MAPS.md',docs/'CHARACTERS.md'])
def film():
    videos=sorted((base/'film').glob('*.webm'))
    videos.insert(4,base/'path/film/04-ridge.webm')
    labels=['青溪村過橋','聽竹林往返','白沙鎮走訪','斷霞嶺鍵盤折返','循彎道登亭下山','澄江社對段驚濤','葦渡門對顧穿林','照雪莊對秦望雪']
    bundle('Film',[('行走與交鋒',list(zip(labels,videos,strict=True)))],
           '八段 Chromium 連續錄影。受控角色從匯入開始，試煉使用八十級角色，以一倍速自動交手至結算，核心招式由引擎選擇。WebM 無聲，軟體繪圖下可能有重複幀。',[base/'log/film',base/'log/path'])
def moves():
    entries=jpg('moves')
    events=json.loads((base/'moves/events.json').read_text())
    assert len(entries)==len(events)==80
    assert len({x['id'] for x in events})==80
    for e,(name,f) in zip(events,entries):
        assert name==e['name']
    assert set(subprocess.check_output(['identify','-ping','-format','%wx%h\\n',*[p for _,p in entries]],text=True).split())=={'1280x800'}
    bundle('Moves',[(f'{i+1:02d} 至 {i+20:02d} 式',entries[i:i+20]) for i in range(0,80,20)],
           '受控角色匯入正式客戶端，從命中前一刻繼續，在右方相符的傷害字樣出現時暫停畫面。每招各一次，並非同一場連續交手。',[base/'moves/events.json',docs/'SKILLS.md'])
def review():
    commits=subprocess.check_output(['git','log','--reverse','--format=%H %s','e4e9cb3..HEAD'],text=True)
    (dest/'Qingxi-Paper-Commits.txt').write_text(commits)
    files=['ci','build','testfinal','base.jsonl','final.jsonl','recheck.jsonl','stress1','stress2','bench-time','core-old','core-rc1','film','path','moves','retake','after','before','ref','browser','browser-final','art-landing','rc4-import','p51-encounters','cover','screen','routes','world','zip','bytes']
    with ZipFile(dest/'Qingxi-Paper-Review.zip','w',ZIP_DEFLATED) as z:
        z.writestr("COMMITS.txt",commits)
        for pat in ('docs/art-rc2/*.md','tools/paper-*','tests/paper*','tests/art-*.mjs','tests/rc3-routes.mjs','tests/rc4-import.mjs','tests/p51-encounters.mjs'):
            for f in sorted(Path('.').glob(pat)):
                z.write(f)
        for k in files:
            z.write(base/'log'/k,'logs/'+k)
    for kind in ('Ink-RC2','Paper-Screens','Paper-Film','Paper-Moves','Paper-Review'):
        file=dest/('Qingxi-'+kind+'.zip')
        with ZipFile(file) as z:
            assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
            print(file.name,file.stat().st_size,len(z.namelist()))
for part in sys.argv[3:] or ['screens','film','moves','review']:
    dict(screens=screens, film=film, moves=moves, review=review)[part]()
