#!/usr/bin/env python3
"""Pure raw source camera preflight; no Blender, no render."""
import ast,json,hashlib,math,struct
from pathlib import Path
import numpy as np
V=Path('/tmp/fyy56024k-off-source/verify.py');B=Path('/tmp/fyy56024k-off-actual/near.glb');R=Path('/tmp/fyy56024k-off-actual-verify.log')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(V)=='236b9fbe3850681b15b27e7bc5d854fdeea2397b34d9e8b6178da4c868b088c7'
assert H(B)=='a7d60973a55b79cf54db07d99198f7ce72eb7196915112f8d6e8a135718f2e30' and H(R)=='4a06c40d8e0cfeeb8a302b2776325207933ee550ad1fce3b4a182c0ed39c15e4'
assert json.loads(R.read_bytes())['terminal']=='FYY56024K_OFF_BODY_RAW_REFERENCE_PASS_ONLY'
tr=ast.parse(V.read_text());fn=next(n for n in tr.body if isinstance(n,ast.FunctionDef)and n.name=='read');assert isinstance(fn.body[-1],ast.Return);fn.body[-1]=ast.parse('return t,rolelist,roles').body[0];ns={'__name__':'raw_camera_source'};exec(compile(ast.fix_missing_locations(tr),str(V),'exec'),ns)
t,roles,rc=ns['read'](B,'near',12000);assert len(t)==1748
# exact glTF Y-up to Blender Z-up.
t=t[:,:,[0,2,1]];t[:,:,1]*=-1
va=t[:,0];aa=t[:,1]-va;bb=t[:,2]-va
def unit(v):return v/np.linalg.norm(v)
def hit(o,d):
 d=unit(d);p=np.cross(d,bb);det=np.sum(aa*p,axis=1);ok=np.abs(det)>1e-12;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=o-va;u=inv*np.sum(s*p,axis=1);q=np.cross(s,aa);w=inv*np.sum(d*q,axis=1);dist=inv*np.sum(q*bb,axis=1);ok&=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dist>1e-7);ids=np.where(ok)[0]
 if not len(ids):return None
 i=ids[np.argmin(dist[ids])];return {'role':roles[i],'pointM':(o+dist[i]*d).tolist(),'distanceM':float(dist[i])}
W,Hh,S=800,480,1.65
out=[]
for id0,eye in [('underside-oblique',[1.25,-.8,-1.4]),('top-oblique',[1.25,-.8,1.4])]:
 eye=np.array(eye);target=np.array([0,0,.03]);f=unit(target-eye);right=unit(np.cross(f,[0,0,1]));up=np.cross(right,f);p=t.reshape(-1,3)-eye;u=.5+(p@right)/S;v=.5+(p@up)/(S*Hh/W);bounds=[float(u.min()),float(v.min()),float(u.max()),float(v.max())];assert min(bounds[:2])>=.06 and max(bounds[2:])<=.94
 def pixel(x,y):return hit(eye+right*((x+.5)/W-.5)*S+up*(.5-(y+.5)/Hh)*S*Hh/W,f)
 # fixed grid over actual projected bounds; deterministic first/middle/last sample per visible role.
 groups={};bg=[]
 x0=max(0,int(bounds[0]*W)-16);x1=min(W,int(bounds[2]*W)+17);y0=max(0,int((1-bounds[3])*Hh)-16);y1=min(Hh,int((1-bounds[1])*Hh)+17)
 for y in range(y0,y1,5):
  for x in range(x0,x1,5):
   h=pixel(x,y)
   if h:groups.setdefault(h['role'],[]).append({'xy':[x,y],**h})
   else:bg.append({'xy':[x,y]})
 required=['Body_Aluminum_Curved_Wings_OFF','Ends_ABS_Silver_OFF']+(['Lower_Opal_OFF_reference','Lower_Steel_Louver_OFF_reference']if id0.startswith('underside') else ['Upper_Prism_OFF_reference'])
 assert all(len(groups.get(k,[]))>=3 for k in required),(id0,{k:len(v)for k,v in groups.items()})
 samples={k:[a[i]for i in sorted(set([0,len(a)//2,len(a)-1]))]for k,a in groups.items()}
 bgq=[bg[i]for i in sorted(set([0,len(bg)//2,len(bg)-1]))]
 out.append({'id':id0,'eyeM':eye.tolist(),'targetM':target.tolist(),'forward':f.tolist(),'right':right.tolist(),'up':up.tolist(),'orthoHorizontalM':S,'widthPx':W,'heightPx':Hh,'boundsNormalized':bounds,'rawRoleGridCounts':{k:len(v)for k,v in groups.items()},'roleSamples':samples,'backgroundSamples':bgq})
print(json.dumps({'terminal':'FYY56024K_OFF_STUDIO_RAW_CAMERA_SOURCE_PASS_ONLY','nearSha256':'a7d60973a55b79cf54db07d99198f7ce72eb7196915112f8d6e8a135718f2e30','rawReceiptSha256':'4a06c40d8e0cfeeb8a302b2776325207933ee550ad1fce3b4a182c0ed39c15e4','sourceTriangleCount':1748,'poses':out,'scope':'two fixed studio cameras raw source projection and first-hit geometry only; no rendered image'},indent=2))
