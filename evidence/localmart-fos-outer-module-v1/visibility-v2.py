"""Independent camera owner mask from exact raw GLB plus newly generated local prop vertices.
No Blender import or render. Ray witnesses on fixed 64 x 64 square preview grid.
"""
import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import json,struct,hashlib,collections
from pathlib import Path
import numpy as np
from geometry import build
D=Path(__file__).resolve().parent
plan=json.loads((D/'module-static.json').read_bytes())
pm=json.loads((D/'static-props-receipt.json').read_bytes());f=(D/'source-near.glb').read_bytes()
assert hashlib.sha256(f).hexdigest()==plan['sourceGLBSHA']
l=struct.unpack_from('<I',f,12)[0];j=json.loads(f[20:20+l]);b=f[28+l:]
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);k={'SCALAR':1,'VEC3':3}[a['type']]
 return np.ndarray((a['count'],k),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
sets=[]
for n in j['nodes']:
 if 'mesh' not in n:continue
 p=j['meshes'][n['mesh']]['primitives'][0];v=acc(p['attributes']['POSITION'])[:,[0,2,1]].astype(float);v[:,1]*=-1
 sets.append(('SOURCE:'+n['name'],v[acc(p['indices']).reshape(-1,3)]))
for q in plan['matchedPriorStaticTemplateIDs']:
 a=q['template'];v,ff,mm=build(a['archetype'],pm['geometryTypes'][a['archetype']]['sizeMm']);v=np.array(v)+np.array(a['centerLocalMm'])*.001
 sets.append((q['id'],np.array([v[[f[0],f[i],f[i+1]]]for f in ff for i in range(1,len(f)-1)])))
t=np.concatenate([x[1]for x in sets]);labels=np.concatenate([np.repeat(x[0],len(x[1]))for x in sets])
assert len(t)==plan['sourceOriginalTriangles']+plan['newMeshTriangleCountInstanced']
mn=t.min(1);mx=t.max(1);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0]
eye=np.array(plan['camera']['eyeM']);aim=np.array(plan['camera']['aimM']);F=aim-eye;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F)
def hhit(direction):
 d=direction/np.linalg.norm(direction);end=eye+d*10
 # vectorized slab broad phase, exact per-triangle boxes before Moller-Trumbore
 inv=1/d
 va=(mn-eye)*inv;vb=(mx-eye)*inv;near=np.maximum(np.minimum(va,vb).max(1),0);far=np.minimum(np.maximum(va,vb).min(1),10)
 ii=np.flatnonzero(far>=near-1e-8)
 if not len(ii):return None
 hh=np.cross(np.broadcast_to(d,e2[ii].shape),e2[ii]);dd=np.einsum('ij,ij->i',e1[ii],hh);ok=abs(dd)>1e-12;iv=np.divide(1,dd,out=np.zeros_like(dd),where=ok)
 s=eye-t[ii,0];u=np.einsum('ij,ij->i',s,hh)*iv;v=np.cross(s,e1[ii]);vv=v@d*iv;dist=np.einsum('ij,ij->i',e2[ii],v)*iv
 ix=np.flatnonzero(ok&(u>=-1e-9)&(vv>=-1e-9)&(u+vv<=1+1e-9)&(dist>=0)&(dist<=10))
 if not len(ix):return None
 z=ix[dist[ix].argmin()];di=float(dist[z]);k=ii[z]
 return {'owner':str(labels[k]),'distanceM':di}
plan['camera']['lensMm']=51
cs=np.array([[x,y,z]for x in (-.6,.6) for y in (-.44,.44) for z in (0,1.5)])
def project(pt):
 d=np.array(pt)-eye; z=d@F;return [float(d@R/(z*(18/51))),float(d@U/(z*(18/51)))]
pnd=np.array([project(pt) for pt in cs]);assert np.max(abs(pnd))<.92
plan['camera']['sourceFullAabbNdc']=pnd.tolist();plan['camera']['sourceConservativeNdcMargin']=1-float(np.max(abs(pnd)))
for q in plan['camera']['propProjectedBounds']:
 a,b=next(v['boxM'] for v in plan['matchedPriorStaticTemplateIDs'] if v['id']==q['id']);ps=np.array([project([x,y,z]) for x in (a[0],b[0]) for y in (a[1],b[1]) for z in (a[2],b[2])]);assert np.max(abs(ps))<1;q['ndcBounds']=[ps.min(0).tolist(),ps.max(0).tolist()]
N=64;rows=[]
for y in range(N):
 for x in range(N):
  tx=(x+.5)*2/N-1;ty=1-(y+.5)*2/N;hit=hhit(F+R*tx*(18/51)+U*ty*(18/51))
  rows.append([x,y,hit['owner']if hit else None,hit['distanceM']if hit else None])
counts=collections.Counter(v[2]for v in rows if v[2] and not v[2].startswith('SOURCE:'));source=collections.Counter(v[2]for v in rows if v[2]and v[2].startswith('SOURCE:'))
tier=collections.Counter()
for q in plan['matchedPriorStaticTemplateIDs']:
 if q['id']in counts:tier[str(q['template']['tierFLReferenceMm'])]+=1
ok=len(counts)>=17 and all(tier[k]>=4 for k in ('100','650','1200')) and sum(counts.values())>=500
out={'terminal':'PASS_FOS6_OUTER_ISOLATED_SOURCE_CAMERA_VISIBILITY_MATH_ONLY' if ok else 'HOLD_FOS6_OUTER_ISOLATED_SOURCE_CAMERA_VISIBILITY','gridResolution':[N,N],
 'visibleProps':len(counts),'tierVisibleProps':dict(tier),'newFirstHitGridSamples':sum(counts.values()),'propFirstHits':dict(counts),'sourceFirstHits':dict(source),
 'camera':plan['camera'],'rows':rows,'wholeQualityAdmission':False,'actualBlenderExecuted':False}
p=D/'visibility-v2.json';assert not p.exists();p.write_text(json.dumps(out,separators=(',',':'))+'\n')
print(out['terminal'],len(counts),dict(tier),sum(counts.values()))
