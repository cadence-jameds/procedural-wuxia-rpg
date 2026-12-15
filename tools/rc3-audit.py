"""Scan a local wxlm checkout. Only publish coordinates and measurements."""
from pathlib import Path
from collections import defaultdict
import csv,re,sys
root=Path(sys.argv[1])
for file in ['clone/misc/jinchuang.c','clone/vip/xueyao.c','cmds/usr/set_auto_eat_yao.c','d/guanwai/obj/mantou.c','feature/skill.c','adm/daemons/questd.c','adm/daemons/combat/combat_killer_reward.h']:
 lines=(root/file).read_text(errors='replace').splitlines()
 print(file,[i+1 for i,line in enumerate(lines) if re.search('receive_curing|start_busy|auto_huiqi|food_supply|void improve_skill|quest/object|win_exp=',line)][:10])
b=defaultdict(list)
for row in list(csv.reader(open('docs/p51/RC2_DUELS.csv')))[1:]:
 b[row[1]].append(float(row[5]))
for k,v in b.items(): print(k, round(sum(v)/len(v),3))
