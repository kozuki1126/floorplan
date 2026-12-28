#!/usr/bin/env python3
"""Read-only raw MUGI RTS worktop target camera diagnostic. Not physical clearance."""
import pathlib,struct,json,hashlib
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')
b=p.read_bytes();assert H(b)=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);buf=b[28+n:];nodes=j['nodes'];meshes=j['meshes']
def acc(ix):
 a=j['accessors'][ix];assert 'sparse'not in a and a['bufferView']>=0
 v=j['bufferViews'][a['bufferView']];assert v['buffer']==0
 dt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC3':3}[a['type']]
 start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*c);assert stride>=dt.itemsize*c and start+stride*(a['count']-1)+dt.itemsize*c<=v.get('byteOffset',0)+v['byteLength']
 return np.ndarray((a['count'],c),dtype=dt,buffer=buf,offset=start,strides=(stride,dt.itemsize))
def local(o):
 if 'matrix'in o:return np.array(o['matrix'],dtype=float).reshape(4,4,order='F')
 x,y,z,w=o.get('rotation',[0,0,0,1]);r=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 m=np.eye(4);m[:3,:3]=r@np.diag(o.get('scale',[1,1,1]));m[:3,3]=o.get('translation',[0,0,0]);return m
ts=[];ns=[];lines=[]
def traverse(i,m,wall=None):
 o=nodes[i];M=m@local(o);u=o.get('extras',{});wall=u.get('selectableId')if u.get('selectableType')=='wall' else wall
 if 'mesh'in o:
  for pr in meshes[o['mesh']]['primitives']:
   mode=pr.get('mode',4)
   if mode!=4:
    assert mode==1 and wall=='wall-fictional-bakery-mugi-20261227-partition';lines.append(i);continue
   pos=acc(pr['attributes']['POSITION']).astype(float);x=pos@M[:3,:3].T+M[:3,3]
   idx=acc(pr['indices']).ravel()if 'indices'in pr else np.arange(len(x));assert len(idx)%3==0 and np.max(idx)<len(x)
   tr=x[idx.reshape(-1,3)];ts.append(tr);ns.extend([i]*len(tr))
 for c in o.get('children',[]):traverse(c,M,wall)
for root in j['scenes'][j['scene']]['nodes']:traverse(root,np.eye(4))
assert sorted(lines)==[831,833,835,843,845,848]
tri=np.concatenate(ts);owner=np.array(ns);t0=tri[:,0];e1=tri[:,1]-t0;e2=tri[:,2]-t0
def hit(eye,target,limit=None):
 eye=np.array(eye);d=np.array(target)-eye;length=np.linalg.norm(d);d=d/length
 p=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,p);ok=np.abs(det)>1e-12;inv=np.zeros_like(det);inv[ok]=1/det[ok]
 s=eye-t0;u=np.einsum('ij,ij->i',s,p)*inv;q=np.cross(s,e1);v=q@d*inv;t=np.einsum('ij,ij->i',e2,q)*inv
 valid=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-7)
 if limit is not None:valid&=t<=limit
 if not np.any(valid):return None
 t[~valid]=np.inf;i=int(np.argmin(t));return {'node':int(owner[i]),'distanceM':float(t[i]),'targetDistanceM':float(length)}
targ=tri[owner==919];assert len(targ)==188
lo=targ.min(axis=(0,1));hi=targ.max(axis=(0,1));assert np.max(abs(lo-np.array([-4.3,.76,3.0])))<1e-6 and np.max(abs(hi-np.array([-3.1,.8,3.45])))<1e-6
# Fixed authored diagnostic camera: plan x2200,y10400,FL1620; target top center.
eye=np.array([-2.6,1.62,4.0]);center=np.array([-3.7,.8,3.225])
rows=[]
for x in [-4.15,-3.7,-3.25]:
 for z in [3.07,3.225,3.38]:
  target=[x,.7999999523162842,z];q=hit(eye,target,3.0);rows.append({'target':target,'hit':q,'targetTopFirst':q is not None and q['node']==919 and abs(q['distanceM']-q['targetDistanceM'])<1e-5})
# Six directional rays 0.35m from eye, conservative nonphysical camera-only witness.
near=[]
for d in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]:
 q=hit(eye,eye+np.array(d),.35);near.append({'direction':d,'hit':q})
r=dict(terminal='PASS_STATIC_RAW_RTS_WORKTOP_CAMERA_WITNESSES_ONLY'if all(x['targetTopFirst']for x in rows)and all(x['hit']is None for x in near)else 'HOLD_STATIC_RAW_RTS_WORKTOP_CAMERA_WITNESSES',rawSHA=H(b),triangleCount=len(tri),excludedNonphysicalDisplayLineNodes=sorted(lines),worktopWorldAABB=[lo.tolist(),hi.tolist()],cameraPlanMmFL=[2200,10400,1620],targetPlanMmFL=[1100,9625,800],gltfEye=eye.tolist(),gltfAim=center.tolist(),lensMm=40,sensorWidthMm=36,targetRays=rows,nearAxes=near,scope='raw geometric sampled rays only; no Blender, route/physical clearance, actual pixel or operational claim')
print(json.dumps(r,indent=2))
