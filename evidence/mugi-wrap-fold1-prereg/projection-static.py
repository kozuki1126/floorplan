"""Analytic target-only projection upper bound; no source/other prop occlusion."""
import numpy as np,json
from fold1 import geom
v,f,mi,ds=geom();v=np.array(v)+np.array([-1.075,-1.045,1.04]);tri=[];flags=[]
for p in f:
 for j in range(1,len(p)-1):
  t=(p[0],p[j],p[j+1]);tri.append(t);flags.append(max(ds[i]for i in t)>=.0005)
pos=np.array([-.35,-2.85,1.55]);target=np.array([-1.2,-.9,1.18]);fw=target-pos;fw/=np.linalg.norm(fw);right=np.cross(fw,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,fw)
x,y=np.meshgrid(np.arange(600,760)+.5,np.arange(410,520)+.5);h=2*x.ravel()/1280-1;t=1-2*y.ravel()/720;d=fw[None,:]+right[None,:]*h[:,None]*36/70+up[None,:]*t[:,None]*36/70*9/16
best=np.full(len(d),1e9);flag=np.zeros(len(d),bool)
for j,tt in enumerate(tri):
 a,b,c=v[list(tt)];e1=b-a;e2=c-a;p=np.cross(d,e2);det=p@e1;ok=abs(det)>1e-12;inv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=pos-a;u=(p@s)*inv;q=np.cross(s,e1);vv=(d@q)*inv;z=(q@e2)*inv
 hit=ok&(u>=0)&(vv>=0)&(u+vv<=1)&(z>0)&(z<best);best[hit]=z[hit];flag[hit]=flags[j]
out={'terminal':'TARGET_ONLY_PROJECTION_UPPER_BOUND_NOT_ACTUAL_OCCLUSION','resolution':[1280,720],'crop':[600,410,760,520],'targetOnlyPixels':int((best<1e9).sum()),'foldRegionPixels':int(flag.sum()),'otherPropsAndNativeIgnored':True}
print(json.dumps(out,indent=2))
