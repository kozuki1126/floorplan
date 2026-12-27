"""Single target-only analytic ray projection, ignores all other prop/native occlusion."""
import numpy as np,json,sys
sys.path.insert(0,"/tmp/mugi-close-shape1-prereg")
from shape1 import geom
v,f,mi,ds=geom();v=np.array(v)+np.array([-.83,-.905,1.03])
pos=np.array([-.35,-2.85,1.55]);target=np.array([-1.2,-.9,1.18]);fw=target-pos;fw/=np.linalg.norm(fw);right=np.cross(fw,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,fw)
xs,ys=np.meshgrid(np.arange(760,928)+.5,np.arange(420,510)+.5);h=2*xs.ravel()/1280-1;t=1-2*ys.ravel()/720;d=fw[None,:]+right[None,:]*h[:,None]*36/70+up[None,:]*t[:,None]*36/70*9/16
best=np.full(len(d),1e9);group=np.zeros(len(d),int)
for tri in f:
 a,b,c=v[list(tri)];e1=b-a;e2=c-a;p=np.cross(d,e2);det=p@e1;ok=abs(det)>1e-12;inv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=pos-a;u=(p@s)*inv;q=np.cross(s,e1);vv=(d@q)*inv;z=(q@e2)*inv
 hit=ok&(u>=0)&(vv>=0)&(u+vv<=1)&(z>0)&(z<best);best[hit]=z[hit];gg=0
 if max(ds[i]for i in tri)>=.0005:gg=1 if np.mean([v[i,0]+.83 for i in tri])<0 else 2
 group[hit]=gg
out={'terminal':'TARGET_ONLY_PROJECTION_UPPER_BOUND_NOT_ACTUAL_OCCLUSION','total':int(sum(best<1e9)),'grooveGroup1':int(sum(group==1)),'grooveGroup2':int(sum(group==2)),'cameraLensMm':35,'resolution':[1280,720],'crop':[760,420,928,510],'otherPropsAndSourceIgnored':True}

print(json.dumps(out,indent=2))
