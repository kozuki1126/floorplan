from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,statistics
r=Path(__file__).resolve().parent;receipt=json.loads((r/'receipt.json').read_text())
result={'cases':{},'resources':receipt['meta']['assets'],'errors':receipt['errors'],'note':'Standalone exact SHA-authenticated geometry and Lambert material clone. Fixed cameras are precisely identical per triplet, no app integrated promotion. Timings are small software WebGL diagnostic samples (no GPU certification).'}
def z(m,v,k):return np.asarray(Image.open(r/f'{m}-{v}-{k}.png').convert('RGB')).astype(np.int16)
for m in ['scale','diw']:
 for v in ['front','overview']:
  a,b,a2=(z(m,v,k) for k in ['a','b','a2']);d=abs(a-b).max(2);aa=abs(a-a2).max(2)
  cases=[c for c in receipt['cases'] if c['id'].startswith(m+'-') and c['view']==v]
  result['cases'][m+'-'+v]={'sameCamera':cases[0]['camera']==cases[1]['camera']==cases[2]['camera'],'pixels':int(d.size),'changed':int((d>0).sum()),'threshold3':int((d>=3).sum()),'threshold6':int((d>=6).sum()),'max':int(d.max()),'rollbackChanged':int((aa>0).sum()),'rollbackMax':int(aa.max()),'measurements':[{**c,'medianMs':statistics.median(c['samplesMs'])} for c in cases]}
(r/'audit.json').write_text(json.dumps(result,indent=2))
for k,v in result['cases'].items():print(k,{x:y for x,y in v.items() if x!='measurements'})
W,H=960,540; im=Image.new('RGB',(W*2,(H+26)*4+28),'#263238');draw=ImageDraw.Draw(im)
for row,(m,v) in enumerate([(m,v) for m in ['scale','diw'] for v in ['front','overview']]):
 for col,k in enumerate(['a','b']):
  im.paste(Image.open(r/f'{m}-{v}-{k}.png'),(col*W,row*(H+26)+26))
  draw.text((col*W+15,row*(H+26)+8),f'{m.upper()} {v.upper()} | '+('A: far lightweight' if col==0 else 'B: near selected candidate'),fill='white')
draw.text((20,4*(H+26)+8),'Actual standalone software WebGL, exact verified GLB; app promotion not yet integrated.',fill='white')
im.resize((1440,1719)).save(r/'comparison.jpg',quality=93)
