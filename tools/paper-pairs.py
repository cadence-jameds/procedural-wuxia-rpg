"""Lay out only real screenshot pixels, ordered by version. No game drawing."""
import subprocess
from pathlib import Path
import sys

base=Path(sys.argv[1])
out=base/'comp'
out.mkdir(exist_ok=True)
def plate(name, sources, size, crop=None):
    args=['montage',*sources]
    if crop:
        args.extend(['-crop',crop])
    args.extend(['-tile',str(len(sources))+'x1','-gravity','center','-geometry',size+'+2+2','-background','#f3efdf','-quality','95',out/name])
    subprocess.run(args,check=True)
def pair(label):
    return [base/d/(label+'.jpg') for d in ('before','shots')]
for w, size in [(1440,'1440x900'),(390,'390x844')]:
    scenes=sorted((base/'shots').glob(f'*-{w}.jpg'))
    assert len(scenes)==18
    for place in scenes:
        plate(place.name,pair(place.stem),size)
    plate(f'hero{w}.jpg',[base/'ref'/f'qingxi-{w}.jpg',*pair(f'qingxi-{w}')],
          '476x450','238x225+601+288' if w==1440 else '238x225+76+270')
for k,name,rect in [('qingxi','paper','300x200+785+529'),('ridge','rocks','300x200+321+142'),('bamboo','brush','300x200+864+244')]:
    plate(name+'.jpg',pair(k+'-1440'),'900x600',rect)
