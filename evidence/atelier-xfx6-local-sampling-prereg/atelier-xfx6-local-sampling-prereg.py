#!/usr/bin/env python3
"""Read-only pre-freeze from exact actual B32 + source owner mask, no Blender and no new render."""
from pathlib import Path as P
import hashlib,json,sys
import numpy as np
from PIL import Image
base=P('/tmp/atelier-facility-xfx6-cg-actual-v1')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'B.png':'1e3c874a3f19bf15ab862854826abe73a3694b570b1641a9f1bf0687673b708b','owner-mask.npz':'eb480dca8b23b38371fbb0812b0321dc39f1bd7dd325dde277e6611f9c266d38','receipt.json':'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'}
assert all(sha(base/k)==v for k,v in pins.items())
q=np.load(base/'owner-mask.npz',allow_pickle=False);masks=q['masks'];owner=q['owner'];assert masks.shape==(3,360,640) and owner.shape==(360,640)
rgb=np.asarray(Image.open(base/'B.png').convert('RGB'));assert rgb.shape==(360,640,3) and hashlib.sha256(rgb.tobytes()).hexdigest()=='a2f288d5eece419315eb5bd37e39c02f7d9522a1cb0f58c2b2735e1628599cbc'
luma=rgb.astype(float)@np.array([.2126,.7152,.0722])
rows=[]
for k,r in enumerate(masks):
 size=(24,24,12)[k];yy,xx=np.where(r);cx=float(np.mean(xx));cy=float(np.mean(yy));c=[]
 for y in range(0,360-size+1,4):
  for x in range(0,640-size+1,4):
   if r[y:y+size,x:x+size].all():c.append(((x+(size-1)/2-cx)**2+(y+(size-1)/2-cy)**2,y,x))
 chosen=[]
 for d,y,x in sorted(c):
  # ROI chosen only by exact source owner mask, not rendered noise or color.
  if all(abs(cx2-x)>=2*size or abs(cy2-y)>=2*size for cx2,cy2 in chosen):
   chosen.append((x,y))
   v=luma[y:y+size,x:x+size];n=float(np.median(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()])))
   rows.append({'role':('floor','wall','cloth')[k],'boxXYXY':[x,y,x+size,y+size],'candidates':len(c),'adjacentDifferenceMedianDN':n,'medianLumaDN':float(np.median(v))})
  if len(chosen)==2:break
 assert len(chosen)==2
edge=[]
for x in range(420,620):
 for y in np.where((owner[:-1,x]==2)&(owner[1:,x]==1))[0]:
  if y>=2 and y+3<360 and np.all(owner[y-2:y+1,x]==2) and np.all(owner[y+1:y+4,x]==1):edge.append([x,int(y)])
assert len(edge)==200 and len({x for x,y in edge})==200
wall=np.median([float(np.mean(luma[y-2:y+1,x]))for x,y in edge]);floor=np.median([float(np.mean(luma[y+1:y+4,x]))for x,y in edge])
res={'terminal':'SOURCE_MASK_FREEZE_ONLY_NO_NEW_RENDER','base':pins,'roiSelection':'source eroded mask only; nearest geometric centroid 4px grid; second rectangle separated at least2size in x OR y; 24x24 floor/wall,12x12 cloth','roi':rows,'edge':{'rule':'one source wall-to-floor adjacent pair per x from420..619; three verified owner pixels each side','count':len(edge),'points':edge,'wallMedianDN':float(wall),'floorMedianDN':float(floor),'contrastDN':float(abs(wall-floor))},'metricsScope':'adjacent spatial differences include actual texture/light gradients; not pure Monte Carlo noise','actualNewRender':False}
print(json.dumps(res,ensure_ascii=False,indent=2))
