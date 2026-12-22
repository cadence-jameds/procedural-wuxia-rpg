"""Usage: python tools/p51-audit.py /path/to/wxlm"""
from pathlib import Path
import re,sys,subprocess,collections,hashlib
root=Path(sys.argv[1])
print(subprocess.check_output(['git','-C',root,'rev-parse','HEAD'],text=True).strip())
docs=[Path('AGENTS.md'),Path('README.md')]+[p for d in ['baseline','docs','contracts'] for p in sorted(Path(d).rglob('*')) if p.suffix in ['.md','.csv','.json'] and 'p51' not in p.parts]
for p in docs:
 s=p.read_text()
 print(p,len(s),hashlib.sha256(s.encode()).hexdigest()[:12],len(re.findall('存檔|離線|禁止|不可|門派|武學',s)))
files={str(p.relative_to(root)):p.read_text(errors='replace') for p in root.rglob('*') if p.suffix in ['.c','.h']}
for d in ['kungfu/skill/','adm/daemons/combat/']:
 fs=[s for p,s in files.items() if p.startswith(d)]
 print(d,len(fs),collections.Counter(re.findall(r'\b(valid_learn|valid_enable|perform|query_skill|practice_skill|do_attack|do_damage|skill_power|improve_skill|query_action)\s*\(', '\n'.join(fs))))
for parent,names,ext in [('feature','skill apprentice attribute','c'),('cmds/skill','apprentice learn practice enable expell perform','c'),('cmds/std','fight kill','c'),('adm/daemons','familyd afkd','c'),('adm/daemons/familyd','rank shouxi fame hatred','h'),('adm/special_ob/multi_family','multi_family_master','c')]:
 for name in names.split():
  path=f'{parent}/{name}.{ext}'
  s=files.get(path,'')
  defs=re.findall(r'^(?:varargs |nomask |private |public |protected )*(?:int|void|mixed|object|string|mapping|float)\s+\*?(\w+)\(',s,re.M)
  calls=collections.Counter(re.findall(r'->(\w+)\(',s))
  print(path,len(s) or 'MISSING',','.join(dict.fromkeys(defs))[:200],','.join(k for k,v in calls.most_common(8)))
