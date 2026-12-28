#!/usr/bin/env python3
"""Read-only HIBIKI exact source raw fixed camera proof, no renderer."""
import hashlib,json,struct,collections,math
from pathlib import Path
import numpy as np
P=Path;H=lambda b:hashlib.sha256(b).hexdigest();EPS=2e-5
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'source pin '+str(p));return b
def pack(v):return json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def save(p,v):
 t=p.with_suffix('.tmp');need(not t.exists(),'fresh temporary');t.write_bytes(json.dumps(v,indent=2,ensure_ascii=False,allow_nan=False).encode()+b'\n');os.replace(t,p)
def vec(v):return list(map(float,v))
def bounds(v):return [v.min(axis=0).tolist(),v.max(axis=0).tolist()]
def quat(q):
 x,y,z,w=q;need(abs(x*x+y*y+z*z+w*w-1)<1e-5,'unit GLTF quaternion');return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def localmat(node):
 if 'matrix'in node:return np.array(node['matrix'],float).reshape(4,4,order='F')
 m=np.eye(4);m[:3,:3]=quat(node.get('rotation',[0,0,0,1]))@np.diag(node.get('scale',[1,1,1]));m[:3,3]=node.get('translation',[0,0,0]);return m
def owner_props(p,fallback):
 return str(p.get('selectableId')or p.get('facadeElementId')or p.get('sourceOpeningId')or p.get('facadeRole')or fallback)
def actual_owner(o):
 props={};n=o
 while n is not None:
  for k in ('selectableType','selectableId','facadeElementId','facadeRole','sourceOpeningId'):
   if k in n and k not in props:props[k]=str(n[k])
  n=n.parent
 return owner_props(props,o.name),props
def glb_raw(b):
 magic,ver,size=struct.unpack_from('<III',b,0);need(magic==0x46546c67 and ver==2 and size==len(b),'GLB header')
 n,t=struct.unpack_from('<II',b,12);need(t==0x4e4f534a,'GLB JSON');j=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<II',b,20+n);need(bt==0x004e4942 and 28+n+bn==len(b),'GLB binary');raw=b[28+n:]
 def acc(i):
  a=j['accessors'][i];need('sparse'not in a and a.get('bufferView')is not None,'no unsupported accessor');v=j['bufferViews'][a['bufferView']];need(v.get('buffer',0)==0,'one binary')
  dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);dim={'VEC3':3,'SCALAR':1}[a['type']];stride=v.get('byteStride',dt.itemsize*dim);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  need(off+(a['count']-1)*stride+dim*dt.itemsize<=len(raw),'accessor range');return np.ndarray((a['count'],dim),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize)).copy()
 rows={};triangles=[];labels=[];allpts=[]
 def visit(i,parent,anc):
  need(i not in rows,'unique active source node');nd=j['nodes'][i];need('EXT_mesh_gpu_instancing'not in nd.get('extensions',{}),'no unsupported instancing')
  world=parent@localmat(nd);props={**anc,**nd.get('extras',{})};own=owner_props(props,nd.get('name',str(i)));rows[i]=None
  if 'mesh'in nd:
   pts=[];nt=0;nl=0
   for p in j['meshes'][nd['mesh']]['primitives']:
    need('targets'not in p and 'POSITION'in p['attributes'],'static raw primitive');v=acc(p['attributes']['POSITION']).astype(np.float64);v=v@world[:3,:3].T+world[:3,3];v=v[:,[0,2,1]]*np.array([1,-1,1]);pts.append(v);allpts.append(v)
    ids=acc(p['indices']).reshape(-1).astype(int)if 'indices'in p else np.arange(len(v));need(len(ids)>0 and ids.min()>=0 and ids.max()<len(v),'primitive indices')
    mode=p.get('mode',4)
    if mode==4:
     need(len(ids)%3==0,'triangle mode');tri=v[ids.reshape(-1,3)];triangles.append(tri);labels.extend([own]*len(tri));nt+=len(tri)
    elif mode==1:need(len(ids)%2==0,'line mode');nl+=len(ids)//2
    else:raise ValueError('unsupported non-triangle/line primitive mode')
   vv=np.concatenate(pts);rows[i]={'node':i,'name':nd.get('name'),'owner':own,'props':props,'triangles':nt,'lineSegments':nl,'boundsM':bounds(vv)}
  for ch in nd.get('children',[]):visit(ch,world,props)
 for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,np.eye(4),{})
 return j,{i:v for i,v in rows.items()if v is not None},np.concatenate(triangles),np.array(labels,dtype=object),np.concatenate(allpts)
def raw_ray(tris,labels,e,d,maxdist=100.):
 e=np.asarray(e,float);d=np.asarray(d,float);d=d/np.linalg.norm(d);a=tris[:,0];e1=tris[:,1]-a;e2=tris[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);ok=np.abs(det)>1e-12;t=e-a;u=np.divide(np.einsum('ij,ij->i',t,h),det,out=np.zeros_like(det),where=ok);q=np.cross(t,e1);v=np.divide(q@d,det,out=np.zeros_like(det),where=ok);z=np.divide(np.einsum('ij,ij->i',e2,q),det,out=np.zeros_like(det),where=ok)
 hit=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(z>1e-8)&(z<=maxdist)
 if not hit.any():return None
 zmin=float(z[hit].min());owners=sorted(set(labels[hit&(abs(z-zmin)<=EPS)].tolist()))
 return {'distanceM':zmin,'pointM':(e+d*zmin).tolist(),'coNearestSourceOwners':owners,'uniqueSourceOwner':owners[0]if len(owners)==1 else None}

base=P('/tmp/hibiki-retail-1255-A-preencode-B-raw');raw=exact(base/'offline-diagnostic.glb','1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758');receipt=json.loads(exact(base/'receipt.json','b960812a065a76afd3a3553947cb93a1514097949294113ce13319f2e410a170'))
need(receipt['terminal']=='HIBIKI_RETAIL_A_PREENCODE_RAW_DIAGNOSTIC_ONLY' and receipt['cgEvidence']['includedCeilingIds']==[] and receipt['cgEvidence']['registeredCeilingIds']==[],'unknown ceiling remains absent')
j,nodes,tris,labels,pts=glb_raw(raw);need(len(tris)==109488,'actual source triangle roster')
def cv(p):return np.array([p[0]/1000-6.4,8.2-p[1]/1000,p[2]/1000])
def planpt(p):return [(p[0]+6.4)*1000,(8.2-p[1])*1000,p[2]*1000]
prefix='fixture-fictional-mini-super-hibiki-20261227-'
S=[('HIBIKI-sales-whole','Source customer view, open top unknown; no merch/installation claims',[11550,14750,1620],[7200,9000,1100],24,[(-.8,0,prefix+'low-4'),(-.4,0,prefix+'low-3'),(.4,-.66,prefix+'island-2')]),('HIBIKI-chilled-detail','Source cold case and island detail, no actual refrigeration/display product claims',[10200,12400,1620],[11400,9300,900],35,[(0,0,prefix+'chilled-1'),(.4,0,prefix+'chilled-2'),(-.8,0,prefix+'island-1')]),('HIBIKI-storefront','Exterior source envelope, no invented site or actual road',[6400,32800,1620],[6400,16400,1500],40,[(-.8,0,'opening-fictional-mini-super-hibiki-20261227-show-left'),(0,0,'opening-fictional-mini-super-hibiki-20261227-show-center'),(.8,0,'opening-fictional-mini-super-hibiki-20261227-entry')])]
shots=[]
for name,label,eye,aim,lens,tg in S:
 e=cv(eye);f=cv(aim)-e;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);sc=18/lens
 def ray(x,y,l=100.):return raw_ray(tris,labels,e,f+x*sc*r+y*sc*9/16*u,l)
 near=[ray(x,y,.35)for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]];need(all(q is None for q in near),'raw camera near5')
 grid=[{'ndc':[x,y],'hit':ray(x,y)}for y in [-.66,0,.66]for x in [-.8,-.4,0,.4,.8]]
 targets=[]
 for x,y,own in tg:
  z=ray(x,y);need(z and z['uniqueSourceOwner']==own,'source fixed target owner '+own);targets.append({'ownerId':own,'pointPlanMmFL':planpt(z['pointM']),'ndc':[x,y],'rawFirstHit':z})
 row={'id':name,'label':label,'levelId':'level_ground','eyePlanMmFL':eye,'aimPlanMmFL':aim,'lensMm':lens,'sourceCameraContext':label,'rawNear5':near,'grid':grid,'targets':targets}
 if name=='HIBIKI-storefront':
  v=pts-e;dep=v@f;need(dep.min()>.05,'source extent in front camera');xy=np.stack([v@r/(dep*sc),v@u/(dep*sc*9/16)],axis=1);lo=xy.min(0);hi=xy.max(0);need(max(abs(lo).max(),abs(hi).max())<=.95,'whole existing source extent inside');row['allRawSourceNdcBounds']=[lo.tolist(),hi.tolist()]
 shots.append(row)
out={'terminal':'HIBIKI_FIXED_SOURCE_CAMERA_RAW_WITNESSES_ONLY','sourceRawSha':H(raw),'sourceIndependentReceiptSha':'095067849de853231e7373a04c1e7262782639568e37cc5f2b0610488d80e78a','eyePlanMmFL':shots[0]['eyePlanMmFL'],'targetPlanMmFL':shots[0]['aimPlanMmFL'],'lensMm':shots[0]['lensMm'],'shots':shots,'noCeilingInvented':True,'sourceGeometryOnly':True,'noRenderer':True,'noRouteOrSafetyAdmission':True}
print(json.dumps(out,indent=2,allow_nan=False))
