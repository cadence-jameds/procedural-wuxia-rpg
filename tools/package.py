"""Bundle an already-verified dist with a local-only launcher."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from json import loads
from sys import argv
from hashlib import sha256

root = Path(__file__).resolve().parents[1]
players = sorted(x for x in (root / "dist").rglob("*") if x.is_file())
assert len(players) == 4
target = Path(argv[1])
version = loads((root / "package.json").read_text(encoding="utf-8"))["gameVersion"]
assert any(version.encode() in src.read_bytes() for src in players if src.suffix == ".js"), "請先建置目前版號"
info = f"""青溪行記　{version}

解壓後，Windows 可雙擊 青溪行記.cmd 來啟動本機伺服器與預設瀏覽器。
其他系統請在解壓資料夾開啟終端機，執行 node play.mjs。
需先安裝 Node.js 24。無須 npm install 或外部服務。
保留終端機，在 Chromium 或 Chrome 開啟 http://127.0.0.1:4178/ 。
請勿直接開啟 index.html。第一次需從本機伺服器載入。
之後若瀏覽器保留完整快取，即可在原網址離線重開。

《墨韻江湖・紙上山河》沿用《江湖恩仇》的角色與玩法。從設定調整畫質，預設標準。到斷霞嶺從中央向北沿木棧道登高，過山腰平台再往北可到觀雲亭。
選「初入江湖」建立角色。點地行走，或用方向鍵。靠近金色陣紋會自動換區，點地名後按「開始引路」可自動尋找傳送點。找青溪村民接委託，
在商店購買木劍，從地圖前往雲松武館，向程師父學流雲劍法再裝備。
也可以點輿圖前往白沙鎮、石渡、藥泉谷，三派只能擇一。接兩封急信，
分別在當地探查並回信，再向師父求授真傳。考校和普通切磋每日首勝分開計算。
《初入門庭》從行記進入訪門，無須拜師。先去石渡、白沙鎮或藥泉谷，再循旗進入三派。
從當地地圖選取編號尋物。完成委託及首次勝過試煉者可得潛能，找程師父或本門師父請教。
尋路途中再開地圖，金色虛線會標出餘程。人物行囊點物品格可查看詳情與裝卸。
武學自第六級起逐級放慢，十五級起以三成速度深修。師門考校當日首勝外功得三成，心法得兩成。
試煉受傷可以回前一區調息。訪門可查委託、奇遇與稱號。
《江湖恩仇》可從行囊、江湖進入。村鎮書肆可購買全本練功，武學配置可更換四欄並保存三套。點人物再選「江湖往來」可結交或約鬥。死鬥有折損風險，請先備份。野外先勝過當地遊俠再挑戰精英，門中輪值及再拜名師請查師門名冊。
音樂與音效預設開啟，首次點選首頁按鈕後開始播放。遊戲設定會記住靜音偏好，展開「琴簫與聲響」調整配樂、山水環境、交手與介面音量。
切磋與戰鬥都會自動出招。戰報預設跟隨最新一行，可按「慢讀」或往上翻，按「下一段」逐段閱讀，按「放大」展卷，按「最新」跟隨出招。戰後按「戰果」查看交手結算，按「收起」繼續行走。閉關或打坐時先停止修練才能移動。
右側打開藥囊可備藥、指定三種補品及設定自動服藥。戰速按鈕可循環切換。到師門名冊領取差帖，按追蹤引路，到場選擇後返回接引師父處覆命。行記與設定可查江湖指南。
離線時不會自動作戰。存檔只存在目前瀏覽器與網址，請用設定匯出備份。
"""
with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=9) as z:
    for src in players:
        z.write(src,src.relative_to(root))
    z.write(root / "tools/play.mjs", "play.mjs")
    z.writestr("遊玩說明.txt", info.encode("utf-8-sig"))
    z.writestr("青溪行記.cmd", '@echo off\r\ncd /d "%~dp0"\r\nnode play.mjs --open\r\npause\r\n')
with ZipFile(target) as z:
    assert z.testzip() is None
    for src in players:
        assert z.read(src.relative_to(root).as_posix()) == src.read_bytes()
print(target.name, target.stat().st_size, sha256(target.read_bytes()).hexdigest())

