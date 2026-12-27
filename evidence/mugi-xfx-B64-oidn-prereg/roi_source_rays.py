"""Read-only deterministic raw GLB camera rays + ideal planar reflection, not a Cycles path reconstruction."""
import sys,json,hashlib,subprocess,struct,math,collections
from pathlib import Path
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
root=Path('/tmp/mugi-xfx-B64-guide-actual');glb=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb')
assert H(glb)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
r=json.loads((root/'guide-receipt.json').read_bytes());rg=json.loads((root/'guide-range.json').read_bytes());assert rg['terminal']=='HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE' and r['sourceGLBSHA']==H(glb) and rg['captureReceiptSHA']==H(root/'guide-receipt.json')
# Shared independent GLB reader, actual authored triangles only.
sys.path.insert(0,'/tmp/cafe-E-checkout-source/prereg-W900/raw')
from verify import read,walk,scene_roots,accessor,trans
j,b=read(glb);ts=[];nodeids=[];mids=[];ancestors={};non_triangles=[]
for i,n,m,parents in walk(j,scene_roots(j)):
 if 'mesh' not in n:continue
 ancestors[i]=next((j['nodes'][p].get('extras',{}).get('selectableId') for p in reversed(parents+(i,)) if j['nodes'][p].get('extras',{}).get('selectableId')),None)
 for q in j['meshes'][n['mesh']]['primitives']:
  if q.get('mode',4)!=4:
   assert q.get('mode') in (0,1,2,3);non_triangles.append({'node':i,'primitiveMode':q['mode'],'positionCount':j['accessors'][q['attributes']['POSITION']]['count']});continue
  vs=accessor(j,b,q['attributes']['POSITION']).astype(float);idx=accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(vs));assert len(idx)%3==0 and q.get('mode',4)==4
  v=trans(vs,m)[idx].reshape(-1,3,3);v=v[:,:,[0,2,1]]*np.array([1,-1,1])
  ts.append(v);nodeids.extend([i]*len(v));mids.extend([q['material']]*len(v))
T=np.concatenate(ts);N=np.asarray(nodeids);M=np.asarray(mids);assert len(T)==r['cameraBvh']['meshTriangles']==100902 and np.isfinite(T).all()
v0=T[:,0];e1=T[:,1]-v0;e2=T[:,2]-v0;ng=np.cross(e1,e2);nl=np.linalg.norm(ng,axis=1)
O=np.array(r['camera']['blenderXYZm']);F=np.array(r['camera']['blenderTargetXYZm'])-O;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F);U/=np.linalg.norm(U)
W,Ht=960,540
def dfor(x,y):
 d=F+R*((x+.5)/W*2-1)*(36/52)+U*(1-(y+.5)/Ht*2)*(36*9/16/52);return d/np.linalg.norm(d)
def cast(o,d,only=None,skip_node=None):
 # Vectorized Moller-Trumbore, center rays, no path-tracer jitter.
 P=np.cross(d,e2);de=np.einsum('ij,ij->i',e1,P);ok=np.abs(de)>1e-10
 if only is not None:ok &= only
 if skip_node is not None:ok &= N!=skip_node
 inv=np.zeros(len(T));inv[ok]=1/de[ok];s=o-v0;u=np.einsum('ij,ij->i',s,P)*inv;Q=np.cross(s,e1);v=Q@d*inv;t=np.einsum('ij,ij->i',e2,Q)*inv
 valid=ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>1e-5)
 if not valid.any():return None
 ti=int(np.argmin(np.where(valid,t,np.inf)));return ti,float(t[ti]),o+d*t[ti]

# Fixed ROIs selected on actual raw B64 before any denoise; edge windows isolate
# one source transition instead of choosing a later output-favored location.
flat={"ceiling":[410,25,550,70],"partitionWall":[450,210,550,300],"centerAisleFloor":[420,445,550,515]}
edge={"leftBreadDisplayRightUpright":[365,282,380,325],"rightBreadDisplayLeftUpright":[580,282,592,325],"productionWindowRightJamb":[392,182,407,246],"replenishmentOpeningRightJamb":[879,192,900,245]}
rows={}
for k,(x0,y0,x1,y1) in {**flat,**edge}.items():
 points=[((x0+x1)//2,(y0+y1)//2)] if k in flat else [(x,(y0+y1)//2)for x in range(x0,x1)]
 hits=[]
 for x,y in points:
  h=cast(O,dfor(x,y));assert h
  i,t,p=h;n=int(N[i]);mi=int(M[i]);hits.append({"xy":[x,y],"sourceId":ancestors[n],"node":n,"material":mi,"materialName":j["materials"][mi].get("name"),"distanceM":t})
 rows[k]=hits
# Project exact analytic rectangle mirrored across first pane's raw front face.
for i,n,m,parents in walk(j,scene_roots(j)):
 if i==837:
  q=j["meshes"][n["mesh"]]["primitives"][0];v=trans(accessor(j,b,q["attributes"]["POSITION"]).astype(float),m)[:,[0,2,1]]*[1,-1,1];plane=float(v[:,1].min())
def project(p):
 q=np.array(p)-O;depth=q@F
 return ((q@R/depth/(36/52)+1)*960/2-.5,(1-q@U/depth/(36*9/16/52))*540/2-.5)
mirrors=[]
for l in r["sceneLightsExactHistoricalB"]:
 if not l["name"].startswith("PRESENTATION"):continue
 x,y,z=l["loc"];corners=[project((x+dx,2*plane-(y+dy),z))for dx in (-l["size"]/2,l["size"]/2)for dy in(-l["sizeY"]/2,l["sizeY"]/2)]
 mirrors.append({"light":l["name"],"idealReflectedRectanglePixelBBox":[np.min(corners,0).tolist(),np.max(corners,0).tolist()]})
out=Path("/tmp/mugi-xfx-B64-oidn-prereg/ROI-source-rays.json");assert not out.exists()
out.write_text(json.dumps({"terminal":"SOURCE_ONLY_ROI_RAY_WITNESS_NO_FILTER","sourceGLBSHA":H(glb),"rawImageSHA":H(root/"B64.png"),"flatROIs":flat,"edgeROIs":edge,"centerRayRows":rows,"idealMirrorRectangles":mirrors,"scope":"fixed image plane source geometry center rays, no path tracer stochastic proof"},indent=2)+"\n")
for k,v in rows.items():print(k,[(q["xy"][0],q["sourceId"],q["node"],q["material"])for q in v])
print(mirrors[-3:])
