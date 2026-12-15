"""Index upstream evidence without bundling text or game assets."""
import re, sys, hashlib, csv
from pathlib import Path
root=Path(sys.argv[1])
with open('docs/p51/RC4_INDEX.csv','w') as f:
 w=csv.writer(f,lineterminator='\n')
 w.writerow(['source','sha256','skill/map','combat','recovery','busy'])
 for p in sorted(root.rglob('*')):
  if p.suffix not in {'.c','.h'} or not str(p.relative_to(root)).startswith(('kungfu/class/','adm/daemons/combat/','cmds/skill/','feature/','kungfu/skill/taiji-jian/')):continue
  raw=p.read_bytes()
  text=raw.decode('utf8',errors='replace').splitlines()
  groups=['set_skill|map_skill|master_skill','perform_action|skill_power|ap \\+ [dp]p|calc_damage','neili|recover|heal_up','busy|resist']
  hits=[' '.join(str(i+1) for i,x in enumerate(text) if re.search(g,x)) for g in groups]
  if any(hits):w.writerow([p.relative_to(root),hashlib.sha256(raw).hexdigest(),*hits])
