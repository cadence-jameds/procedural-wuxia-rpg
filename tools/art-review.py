"""Assemble offline QA evidence from live captures. No images go in the player."""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
from subprocess import check_output, run
from hashlib import sha256
from sys import argv
import gzip
import json

base = "43d0dcdbf6b7cc8d847d2c5289d8c90e12b3011c"
work = Path(argv[1])
output = Path(argv[2])
current = work / "final"
logs = current / "log"
output.mkdir(exist_ok=True, parents=True)


def command(*args):
    return check_output(args, text=True).strip()


def archive(suffix, parts, extra=()):
    dest = output / ("Qingxi-Ink-" + suffix + ".zip")
    with ZipFile(dest, "w", ZIP_DEFLATED, compresslevel=9) as z:
        for prefix, root, glob in parts:
            files = sorted(root.glob(glob))
            assert files, root
            for src in files:
                media = src.suffix in (".jpg", ".webm")
                z.write(src, prefix + src.name, ZIP_STORED if media else ZIP_DEFLATED)
        for path in extra:
            z.write(path, path.name)
    with ZipFile(dest) as z:
        assert z.testzip() is None
    print(dest.name, dest.stat().st_size, sha256(dest.read_bytes()).hexdigest())


def measure(rev, root):
    tree = command("git", "ls-tree", "-rl", rev, "src", "index.html")
    blobs = [p.read_bytes() for p in root.rglob("*") if p.is_file()]
    assert len(blobs) == 4
    return dict(source=sum(int(x.split()[3]) for x in tree.splitlines()),
                build=sum(map(len, blobs)),
                gzip=sum(len(gzip.compress(b, compresslevel=9)) for b in blobs))


if "size" in argv:
    stats = dict(RC4=measure(base, Path(argv[4])), ink=measure("HEAD", Path("dist")))
    print(stats)
    (logs / "size.json").write_text(json.dumps(stats, indent=2))
if "moves" in argv:
    moves = work / "moves"
    hits = json.loads((moves / "events.json").read_text())
    assert len(hits) == 83 and len({e["id"] for e in hits[:80]}) == 80
    assert all("迸發" in h["detail"] for h in hits[80:])
    assert {p.stem for p in moves.glob("*.jpg")} == {h["name"] for h in hits}
    archive("Moves", [("", moves, "*.jpg")], [moves/"events.json", Path("docs/art/ART_SKILLS.md")])
if "screens" in argv:
    before = work / "before"
    after = current / "after"
    pairs = current / "pairs"
    pairs.mkdir(exist_ok=True)
    assert len(list(before.glob("*-1440.jpg"))) == 18
    assert len(list(after.glob("*-390.jpg"))) == 18
    for old in sorted(before.glob("*.jpg")):
        new = after / old.name
        assert old.read_bytes() != new.read_bytes()
        # Contact sheet only. Both originals are included unchanged.
        run(["montage", old, new, "-tile", "2x1", "-geometry", "1120x700+2+2",
             "-background", "#f4f0e2", "-quality", "92", pairs / old.name], check=True)
    assert (logs/"screen.log").read_text().count("PASS") == 7
    archive("Screens", [("01-before/", before, "*.jpg"), ("02-after/", after, "*.jpg"),
                        ("03-left-RC4-right-Art/", pairs, "*.jpg"),
                        ("04-gameplay/", current / "ui", "*.jpg"),
                        ("05-regression/", current / "regression", "*.jpg")])
if "film" in argv:
    movies = sorted((current / "film").glob("*.webm"))
    log = (logs/"film.log").read_text()
    assert len(movies) == 10 and log.count("戰果") == 3
    assert all(k in log for k in ["觀景台", "折返", "引路", "抵達", "入夜"])
    lines = ["name,width,height,seconds"]
    for i, video in enumerate(movies, 1):
        assert video.name.startswith(f"{i:02d}-")
        data = json.loads(command("ffprobe", "-v", "error", "-show_format",
                                  "-show_streams", "-of", "json", video))
        st = data["streams"][0]
        assert st["codec_type"] == "video" and float(data["format"]["duration"]) > 3
        lines.append(f'{video.name},{st["width"]},{st["height"]},{data["format"]["duration"]}')
    (logs / "film.csv").write_text("\n".join(lines) + "\n")
    archive("Film", [("", current/"film", "*.webm")], [logs/"film.csv", logs/"film.log"])
if "review" in argv:
    history = command("git", "log", "--reverse", "--format=%H %s", base + "..HEAD")
    commits = output / "Qingxi-Ink-commits.txt"
    commits.write_text(history+"\n")
    archive("Review", [("docs/art/", Path("docs/art"), "*.md"), ("tests/", Path("tests"), "art-*.mjs"),
                       ("log/", logs, "*.*")], [commits, Path(__file__)])
