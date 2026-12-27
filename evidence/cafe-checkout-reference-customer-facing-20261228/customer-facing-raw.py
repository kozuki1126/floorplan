import hashlib,struct,json,sys,glob,pathlib,math
import numpy as np
P=pathlib.Path
base=P('/tmp/W5-camera-static-lineage/W1-corrected.glb')
d=P(glob.glob('/tmp/deluxe900-actual-NEW/*near.glb')[0])
s=P(glob.glob('/tmp/square-s145-actual-NEW/*near.glb')[0])
pins={base:'b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a',d:'ba9c937743e762f4a531e38557692407b3b2dce7b096b23697e2b4f0f74b7e42',s:'25a6558d244e7c319eb17414ab02312547dd8750b98a8ebcd68e4d8af3f85959'}
def read(p):
 raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()==pins[p];n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5123:'<u2',5126:'<f4'}[a['componentType']]);m={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.ndarray((a['count'],m),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',m*dt.itemsize),dt.itemsize))
 def walk(i,M,k):
  node=j['nodes'][i];local=np.eye(4)
  if 'matrix'in node:local=np.array(node['matrix']).reshape(4,4).T
  else:assert not any(z in node for z in ('translation','rotation','scale'))
  T=M@local; owner=node.get('extras',{}).get('selectableId',k)
  if 'mesh'in node:
   for q in j['meshes'][node['mesh']]['primitives']:
    assert q.get('mode',4)==4; v=acc(q['attributes']['POSITION']).astype(float); f=(acc(q['indices']).reshape(-1,3) if 'indices'in q else np.arange(len(v)).reshape(-1,3));v=v@T[:3,:3].T+T[:3,3];yield (owner or '',node.get('name',''),v[f])
  for x in node.get('children',[]):yield from walk(x,T,owner)
 return [(own,name,tr)for i in j['scenes'][j.get('scene',0)]['nodes']for own,name,tr in walk(i,np.eye(4),'')]
B=read(base);D=read(d);S=read(s)
# glTF world X,Z are source plan x,y shifted by room center; local Blender +Y -> glTF -Z. 180° about vertical.
dc=np.array([-1.05,0,-1.975]);sc=np.array([-1.05,1.1,-1.7875])
R=np.diag([-1.,1.,-1.])
D=[('DELUXE-reference',n,t@R+dc)for _,n,t in D];S=[('S145-reference',n,t+sc)for _,n,t in S]
assert sum(len(t)for _,_,t in B)==187040
assert sum(len(t)for _,_,t in D)==752 and sum(len(t)for _,_,t in S)==636
def bounds(g):
 v=np.concatenate([t.reshape(-1,3)for _,_,t in g]);return v.min(0),v.max(0)
def overlap(a,b):return np.minimum(a[1],b[1])-np.maximum(a[0],b[0])
db,sb=bounds(D),bounds(S);assert np.max(np.abs(db[0]-[-1.5,0,-2.25]))<1e-6;assert np.max(np.abs(db[1]-[-.6,1.1,-1.7]))<1e-6
assert np.max(np.abs(sb[0]-[-1.0932,1.1,-1.8586]))<1e-6;assert np.max(np.abs(sb[1]-[-1.0068,1.1635,-1.7164]))<1e-6
# body and device vs untouched original: exclude floor contact/slightly nonzero AABB of floor only, not others.
hits=[(o,n,list(overlap(db,bounds([(o,n,t)]))))for o,n,t in B if np.min(overlap(db,bounds([(o,n,t)])))>1e-5]
print('raw AABB hits DELUXE',hits[:12],len(hits))
hitsS=[(o,n)for o,n,t in B if np.min(overlap(sb,bounds([(o,n,t)])))>1e-5]
print('raw AABB hits S145',hitsS)
# Exact triangle ray ownership, all original and added meshes. 
allg=B+D+S;ts=np.concatenate([t for _,_,t in allg]);ids=np.concatenate([np.full(len(t),i,np.int32)for i,(_,_,t)in enumerate(allg)])
A=ts[:,0];E1=ts[:,1]-A;E2=ts[:,2]-A
def ray(eye,target):
 dr=np.array(target)-eye;dist=np.linalg.norm(dr);dr/=dist
 h=np.cross(dr,E2);a=np.einsum('ij,ij->i',E1,h);ok=np.abs(a)>1e-10;f=np.zeros_like(a);f[ok]=1/a[ok];q=eye-A;u=f*np.einsum('ij,ij->i',q,h);cx=np.cross(q,E1);v=f*(cx@dr);length=f*np.einsum('ij,ij->i',E2,cx);valid=ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(length>1e-7)
 if not valid.any():return None
 i=np.argmin(np.where(valid,length,np.inf));g=allg[ids[i]];return [g[0],g[1],round(float(length[i]),6)]
def plan(x,y,z):return np.array([x-4.5,z,y-5.75])
for label,e,tgt in [('staff',(4.70,2.30,1.56),(3.45,3.775,.60)),('customer',(4.65,5.50,1.56),(3.45,3.775,.60))]:
 eye=plan(*e);tar=plan(*tgt)
 print(label,'eyes',e,'target',tgt)
 near=sorted([(float(np.linalg.norm(np.maximum(np.maximum(bounds([(o,n,tr)])[0]-eye,eye-bounds([(o,n,tr)])[1]),0))),o,n) for o,n,tr in allg]);print('AABB bound nearest',near[:3])
 # projections at W960/H640 focal45 sensor36; camera lens horizontal fit
 direction=tar-eye;direction/=np.linalg.norm(direction);right=np.cross(direction,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,direction);
 for nm,g in [('D',D),('S',S)]:
  v=np.concatenate([t.reshape(-1,3)for _,_,t in g])-eye;z=v@direction;xx=480+v@right/z*(960*28/36);yy=320-v@up/z*(960*28/36);print(nm,'bbox px',[float(xx.min()),float(yy.min()),float(xx.max()),float(yy.max())])
 for tag,q in [('Dtop',plan(3.4,3.81,1.11)),('Dface',plan(3.45,4.05,.6)),('Dstaff',plan(3.45,3.5,.7)),('S',plan(3.45,3.9625,1.143))]:
  print(tag,ray(eye,q))
 # sample distinct projected actual surfaces: triangles of target mesh, centroid first-hit same asset (coverage only)
 for g in (D,S):
  c=0; tot=0;roles={}
  for o,n,tr in g:
   # deterministic approx 8 selected triangles per each mesh
   for i in np.linspace(0,len(tr)-1,min(len(tr),8),dtype=int):
    hit=ray(eye,tr[i].mean(0));tot+=1
    if hit and hit[0]==o:c+=1;roles[n]=roles.get(n,0)+1
  print('target ray',g[0][0],c,tot,roles)
