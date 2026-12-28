#!/usr/bin/env python3
"""Independent read-only HIBIKI exact actual preencode raw source geometry + inverse-face discovery, no Blender."""
import hashlib,json,struct,collections,sys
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

def main():
 base=P('/tmp/hibiki-retail-1255-A-preencode-B-raw');nativePath=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-bakery-foodretail-20261227/food-retail.project.json')
 raw=exact(base/'offline-diagnostic.glb','1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758');native=json.loads(exact(nativePath,'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'));exact(base/'canonical-source.json','ddec6440da2409dff107d7d3b1682e0068c53981b97ed88b3ab7d8ed52e51217')
 rb=(base/'receipt.json').read_bytes();r=json.loads(rb);need(r['terminal']=='HIBIKI_RETAIL_A_PREENCODE_RAW_DIAGNOSTIC_ONLY'and r['output']['fileSha']==H(raw)and r['nativeSha']==H(nativePath.read_bytes())and r['canonicalSha']==H((base/'canonical-source.json').read_bytes()),'actual raw lineage')
 j,nodes,tris,labels,pts=glb_raw(raw)
 nd={k:[]for k in [f['id']for f in native['fixtures']]}
 for i,v in nodes.items():
  if v['props'].get('selectableType')=='fixture':
   need(v['owner']in nd,'known source fixture');nd[v['owner']].append(v)
 exactRows=[]
 need(set(nd)=={f['id']for f in r['fixtureRows']}and len(nd)==28,'native fixture roster')
 for f in r['fixtureRows']:
  rows=nd[f['id']];need(rows,'actual source fixture nodes')
  tri=sum(q['triangles']for q in rows);lo=np.min([q['boundsM'][0]for q in rows],axis=0);hi=np.max([q['boundsM'][1]for q in rows],axis=0);mn=f['worldAabbM']['min'];mx=f['worldAabbM']['max'];exp=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]];delta=max(abs(x-y)for x,y in zip(list(lo)+list(hi),exp));need(tri==f['triangleCount']and delta<=EPS,'raw fixture triangle/dimension '+f['id'])
  exactRows.append({'id':f['id'],'nodes':len(rows),'triangles':tri,'boundsBlenderM':[lo.tolist(),hi.tolist()],'maxDeltaM':delta,'assetSha':f.get('sha')})
 n=struct.unpack_from('<I',raw,12)[0];binary=raw[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);dim={'VEC3':3,'SCALAR':1}[a['type']];stride=v.get('byteStride',dt.itemsize*dim);off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],dim),dtype=dt,buffer=binary,offset=off,strides=(stride,dt.itemsize)).copy()
 def cyclic(v):a,b,c=v;return min((a,b,c),(b,c,a),(c,a,b))
 duplicates=[];modeRoster=collections.Counter();meshInstances=collections.defaultdict(list)
 for i,q in enumerate(j['nodes']):
  if i in nodes:meshInstances[q['mesh']].append(i)
 for mi,mesh in enumerate(j['meshes']):
  if mi not in meshInstances:continue
  seen=collections.defaultdict(list);inverse=[];same=[]
  for pi,p in enumerate(mesh['primitives']):
   mode=p.get('mode',4);modeRoster[str(mode)]+=len(meshInstances[mi])
   if mode!=4:continue
   v=acc(p['attributes']['POSITION']);idx=acc(p['indices']).reshape(-1).astype(int)if 'indices'in p else np.arange(len(v));idx=idx.reshape(-1,3)
   # Raw float local position identity, not approximate spatial clustering.
   for ti,t in enumerate(idx):
    a,b,c=[tuple(map(float,v[x]))for x in t];key=cyclic((a,b,c));rev=cyclic((a,c,b))
    if rev in seen:inverse.append({'first':seen[rev][0],'second':[pi,ti,p.get('material')],'sameMaterial':seen[rev][0][2]==p.get('material')})
    elif key in seen:same.append({'first':seen[key][0],'second':[pi,ti,p.get('material')],'sameMaterial':seen[key][0][2]==p.get('material')})
    seen[key].append([pi,ti,p.get('material')])
  if inverse or same:duplicates.append({'mesh':mi,'instances':meshInstances[mi],'inversePairs':inverse,'sameDirectionPairs':same,'inversePairInstanceCount':len(inverse)*len(meshInstances[mi]),'sameDirectionPairInstanceCount':len(same)*len(meshInstances[mi])})
 out={'terminal':'HIBIKI_PRIVATE_PREENCODE_RAW_GEOMETRY_AND_DUPLICATE_DISCOVERY_ONLY','sourceRawSha':H(raw),'sourceNativeSha':r['nativeSha'],'canonicalSha':r['canonicalSha'],'workerReceiptSha':H(rb),'sourceInventory':r['sourceInventory'],'physicalTriangles':len(tris),'activeMeshNodes':len(nodes),'rawNodes':len(j['nodes']),'rawMeshes':len(j['meshes']),'fixtureCount':len(exactRows),'fixtureTriangles':sum(z['triangles']for z in exactRows),'fixtureRows':exactRows,'primitiveModeInstances':dict(modeRoster),'lineSegments':sum(q['lineSegments']for q in nodes.values()),'rawDuplicatePositionTriangles':duplicates,'inversePairInstanceCount':sum(z['inversePairInstanceCount']for z in duplicates),'sameDirectionPairInstanceCount':sum(z['sameDirectionPairInstanceCount']for z in duplicates),'scope':'exact raw node/canonical source geometry and raw inverse duplicate discovery only; no actual Blender import/render/physical/quality admission'}
 print(json.dumps(out,indent=2,allow_nan=False))
if __name__=='__main__':main()
