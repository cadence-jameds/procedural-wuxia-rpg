"""Batch index the pinned upstream checkout without importing any LPC into the player."""
from pathlib import Path
import subprocess,re,sys,collections
root=Path(sys.argv[1])
print(subprocess.check_output(['git','-C',root,'rev-parse','HEAD'],text=True).strip())
for folder in ['cmds/skill','feature','adm/daemons','kungfu','d']:
 c=collections.Counter()
 for p in sorted((root/folder).rglob('*')):
  if p.suffix not in ['.c','.h']: continue
  s=p.read_text(errors='replace')
  c.update(re.findall(r'\b(?:improve_skill|attempt_apprentice|query_next_level_exp|map_skill|query_action|set_skill|potential|gongxian|fight_ob|kill_ob|die|revive)\b',s))
  c['files']+=1
 print(folder,dict(c))
for p in sorted(Path('tests').glob('*.test.mjs')):
 print(p,len(re.findall(r'\btest\(',p.read_text())))
for p in [*Path('contracts').glob('*.json'),Path('src/persistence/save.ts'),*Path('docs/p51').glob('[A-Z]*.md')]:
 print(p,len(p.read_text().splitlines()))
