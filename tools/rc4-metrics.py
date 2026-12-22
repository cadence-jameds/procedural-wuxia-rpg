"""Aggregate repeat runs of tests/rc4-perf.mjs, keeping first draws separate."""
import json, sys, math, statistics
from pathlib import Path
runs=[json.loads(Path(f).read_text()) for f in sys.argv[1:]]
assert all(len(run[v])==30 for run in runs for v in ("RC3","RC4"))
Path("docs/p51/RC4_TIMING.json").write_text(json.dumps(runs)+'\n')
print('|版本|開圖|次數|P50 ms|P95 ms|回收後 JS 堆中位 B|相對首次的差值中位 B|')
print('|---|---|---|---|---|---|---|')
for v in ['RC3','RC4']:
    rows=[r for run in runs for r in run[v]]
    for mode in ['首次','重開','合計']:
        a=[r for r in rows if mode=='合計' or (mode=='首次')==(r[1]==0)]
        ms=sorted(r[3] for r in a)
        med=statistics.median
        print(f'|{v}|{mode}|{len(ms)}|{med(ms):.1f}|{ms[math.ceil(.95*len(ms))-1]:.1f}|{med(r[4] for r in a):.0f}|{med(r[4]-r[5] for r in a):.0f}|')
