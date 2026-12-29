"""Source masks only; no looking at candidate filtered pixels to select ROIs."""
import numpy as np,json,hashlib
from pathlib import Path as P
p=P('/tmp/atelier-right1-u4-b32-v1-actual/U4-B-owners.npz')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='bd5b960e5ea5c1c61593de7fafce7c701e8674aa4361489d5fa93c150f8674c7'
z=np.load(p,allow_pickle=False);o=z['candidate'];roles=z['roles'].tolist()
def group(pred):return np.isin(o,[i+1 for i,r in enumerate(roles)if pred(r)])
def erode(m):
 a=np.pad(m,2,constant_values=False);return np.logical_and.reduce([a[j:j+360,k:k+640]for j in range(5)for k in range(5)])
groups={'floor':group(lambda r:r=='Shell_Floor'),'ceiling':group(lambda r:r.startswith('ceiling-')),'wall':group(lambda r:r.startswith('wall-')),'cloth':group(lambda r:r.startswith('CG_ONLY_ATELIER_') and r.endswith('_cloth')),'mirror':group(lambda r:r=='fx-atelier-mirror'),'rack':group(lambda r:r.startswith('fx-atelier-') and ('left' in r or 'right' in r))}
# deterministic selection by role density only, distinct left and right floor/cloth sectors
rois={}
for name,role,sector,w in [('floorLeft','floor',(0,180,320,360),24),('floorRight','floor',(320,180,640,360),24),('ceiling','ceiling',(0,0,640,160),24),('wall','wall',(0,90,640,270),24),('clothLeft','cloth',(0,70,320,330),12),('clothRight','cloth',(320,70,640,330),8)]:
 a=erode(groups[role]);x0,y0,x1,y1=sector;best=None
 for y in range(y0,y1-w+1,2):
  for x in range(x0,x1-w+1,2):
   k=int(a[y:y+w,x:x+w].sum());v=(k,-y,-x)
   if best is None or v>best:best=v
 k,ny,nx=best;assert k==w*w,(name,k)
 rois[name]={'rect':[-nx,-ny,-nx+w,-ny+w],'sourceRole':role,'allOwnerInteriorPixels':k}
# Fixed representative boundaries with ≥3 same exact owner pixels on either side, per source ownership.
edges={}
for label,pred in [('cloth',lambda r:r.startswith('CG_ONLY_ATELIER_')and r.endswith('_cloth')),('mirror',lambda r:r=='fx-atelier-mirror'),('rack',lambda r:r.startswith('fx-atelier-')and ('left'in r or'right'in r))]:
 pairs=[]
 for y in range(3,357):
  for x in range(3,637):
   a,b=int(o[y,x-1]),int(o[y,x])
   if a==b or not a or not b or not(pred(roles[a-1])^pred(roles[b-1])):continue
   if np.all(o[y,x-3:x]==a)and np.all(o[y,x:x+3]==b):pairs.append([y,x,a,b])
 assert len(pairs)>=20,(label,len(pairs));edges[label]=pairs
out={'scope':'source geometry ownership frozen prior to filter; original U4 source RGB not used','ownerSha':hashlib.sha256(o.tobytes()).hexdigest(),'roles':roles,'roi':rois,'rolePixelCounts':{k:int(v.sum())for k,v in groups.items()},'edges':edges,'edgePairCounts':{k:len(v)for k,v in edges.items()}}
P('/tmp/atelier-u4-guide-source-v1/roi-freeze.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print({k:v for k,v in out.items()if k not in ('roles','edges')})
