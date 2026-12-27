"""Target-only native diffuser screen projection upper bound, not actual occlusion."""
import runpy,contextlib,io,json
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent
with contextlib.redirect_stdout(io.StringIO()):q=runpy.run_path(str(P/'source-audit.py'))
r=q['r'];users=q['users'];v=q['v'];idx=q['idx'];use=q['use']
# Right-handed GLTF→Blender mapping and exact native 180° front correction.
def bl(x):return np.array([x[0],-x[2],x[1]])
sample=r['camera'];pos=np.array(sample['blenderXYZm']);target=np.array(sample['blenderTargetXYZm']);fw=target-pos;fw/=np.linalg.norm(fw);right=np.cross(fw,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,fw)
# Frozen original 26mm? Read actual path.py for exact sensor/lens before projecting.
import sys
sys.path.insert(0,'/tmp/mugi-shelf-dressing-HD-prereg')
from path import H_FOV,V_FOV,LENS,SENSOR
th=np.tan(np.radians(H_FOV)/2);tv=np.tan(np.radians(V_FOV)/2)
zbuf=np.full((360,640),np.inf);labels=np.zeros((360,640),np.uint8);em=np.zeros((360,640),bool)
for k,u in enumerate(users,1):
 V=np.array([bl(np.array([-a[0],a[1],-a[2]])+np.array(u['worldGLTFCenter']))for a in v])
 for j,t in enumerate(idx):
  a,b,c=V[t];ng=np.cross(b-a,c-a);e=V[t]-pos;depth=e@fw
  if np.any(depth<=0):continue
  xx=(e@right/depth/th+1)*.5*640;yy=(1-e@up/depth/tv)*.5*360
  x0=max(0,int(np.floor(xx.min())));x1=min(640,int(np.ceil(xx.max())));y0=max(0,int(np.floor(yy.min())));y1=min(360,int(np.ceil(yy.max())))
  if x0>=x1 or y0>=y1:continue
  xs,ys=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);D=fw[None,:]+right[None,:]*((2*xs.ravel()/640-1)*th)[:,None]+up[None,:]*((1-2*ys.ravel()/360)*tv)[:,None]
  e1=b-a;e2=c-a;p=np.cross(D,e2);det=p@e1;ok=abs(det)>1e-12;iv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=pos-a;U=(p@s)*iv;Q=np.cross(s,e1);Vv=(D@Q)*iv;z=(Q@e2)*iv
  old=zbuf[y0:y1,x0:x1].copy().ravel();hit=ok&(U>=0)&(Vv>=0)&(U+Vv<=1)&(z>0)&(z<old)
  if not hit.any():continue
  old[hit]=z[hit];zbuf[y0:y1,x0:x1]=old.reshape(y1-y0,x1-x0)
  lab=labels[y0:y1,x0:x1].copy().ravel();lab[hit]=k;labels[y0:y1,x0:x1]=lab.reshape(y1-y0,x1-x0)
  tar=em[y0:y1,x0:x1].copy().ravel();tar[hit]=use[j]&(D[hit]@ng<0);em[y0:y1,x0:x1]=tar.reshape(y1-y0,x1-x0)
out={'terminal':'TARGET_ONLY_DIFFUSER_PROJECTION_UPPER_BOUND_NOT_ACTUAL_OCCLUSION','resolution':[640,360],'lensMm':LENS,'sensorWidthMm':SENSOR,'nativeDiffuserPixels':int((labels>0).sum()),'candidateFrontEmitPixels':int(em.sum()),'candidateVisibleFixtureCounts':{u['owner']:int(((labels==i+1)&em).sum())for i,u in enumerate(users)if ((labels==i+1)&em).any()},'housingAndOtherSceneOcclusionIgnored':True}
print(json.dumps(out,indent=2))
