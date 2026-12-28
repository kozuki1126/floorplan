#!/usr/bin/env python3
"""Pure source court context geometry only; no Blender/render/output writes."""
import argparse,hashlib,json,struct,itertools,math
from pathlib import Path
import numpy as np
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(p,h):
 b=Path(p).read_bytes();assert sha(b)==h,p;return b
def require(v,m):
 if not v:raise ValueError(m)
def box(lo,hi):
 x,y,z=lo;X,Y,Z=hi
 v=[(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]
 f=[(0,1,5,4),(3,7,6,2),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]
 t=[q for a,b,c,d in f for q in [(a,b,c),(a,c,d)]]
 vv=np.array(v,dtype=np.int64);tt=np.array(t);a,b,c=(vv[tt[:,k]]for k in range(3));vol6=int(np.einsum('ij,ij->i',a,np.cross(b,c)).sum())
 require(vol6==6*(X-x)*(Y-y)*(Z-z)>0,'box positive signed volume')
 edges={}
 for tri in t:
  for a,b in zip(tri,tri[1:]+tri[:1]):edges[a,b]=edges.get((a,b),0)+1
 require(all(q==1 and edges.get((b,a))==1 for (a,b),q in edges.items()),'manifold directed edges')
 return v,t,vol6//6
def convert(p):return [p[0]-4500,p[2],p[1]-5750]
def overlap(a,b):return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i])for i in range(3)]
def main():
 ap=argparse.ArgumentParser();ap.add_argument('descriptor');ap.add_argument('site3');ap.add_argument('native_raw_glb');a=ap.parse_args()
 desc=json.loads(pin(a.descriptor,'bda875e7ae096e5c5b0807b31500e85da99462a8f1d2de3d857a4b1e475f1cac'))
 site=json.loads(pin(a.site3,'9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501'))
 raw=pin(a.native_raw_glb,'dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30')
 n,t=struct.unpack_from('<II',raw,12);require(t==0x4e4f534a,'glb json');j=json.loads(raw[20:20+n]);ns=j['nodes'];parents={c:i for i,u in enumerate(ns)for c in u.get('children',[])};wm={}
 def world(i):
  if i not in wm:
   node=ns[i];require(not any(k in node for k in ('translation','rotation','scale')),'matrix-only')
   m=np.array(node.get('matrix',np.eye(4).flatten())).reshape(4,4).T;wm[i]=world(parents[i])@m if i in parents else m
  return wm[i]
 src=[]
 for i,node in enumerate(ns):
  if 'mesh'not in node:continue
  for pr in j['meshes'][node['mesh']]['primitives']:
   ac=j['accessors'][pr['attributes']['POSITION']];lo,hi=ac['min'],ac['max']
   pts=np.array([(x,y,z,1)for x,y,z in itertools.product(*zip(lo,hi))])
   q=(world(i)@pts.T).T[:,:3]*1000
   src.append((i,[q.min(0).tolist(),q.max(0).tolist()]))
 new=[];boxes=[]
 for r in desc['roles']:
  parts=[r['boundsNativeMm']]if r['shape']=='closed-box'else r['boundsNativeMm'];verts=[];tris=[];vsum=0;partsGltf=[]
  for lo,hi in parts:
   b=[convert(lo),convert(hi)];v,t,volume=box(*b);n=len(verts);verts+=v;tris += [[i+n for i in a]for a in t];vsum+=volume;partsGltf.append(b);boxes.append((r['id'],b))
  new.append({'id':r['id'],'partsGltfMm':partsGltf,'verticesGltfMm':verts,'triangles':tris,'signedVolumeMm3':vsum,'material':r['material']})
 require(len(new)==3 and len(boxes)==60 and sum(len(r['triangles'])for r in new)==720,'new authored role counts')
 for _,a in boxes:
  for i,b in src:require(not all(v>1e-6 for v in overlap(a,b)),('positive-volume native overlap',i,a,b))
  for r in site['roles']:
   for b in r['boundsMm']:require(not all(v>0 for v in overlap(a,b)),('old SITE3 context overlap',r['role']))
 for (i,a),(k,b)in itertools.combinations(boxes,2):require(not all(v>0 for v in overlap(a,b)),('new court overlap',i,k))
 print(json.dumps({'terminal':'EAST_COURT_CONTEXT_SOURCE_MESH_ONLY','sourceNativeRawGlbSha':sha(raw),'newRoleSourceMesh':new,'oldSite3DescriptorSha':'9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501','newCourtDescriptorSha':'bda875e7ae096e5c5b0807b31500e85da99462a8f1d2de3d857a4b1e475f1cac','pairsNativeChecked':len(src)*len(boxes),'contextTriangles':720,'geometryActualBlender':False,'opticalAdmission':False,'rendererAdmission':False,'videoAdmission':False},indent=2))
if __name__=='__main__':main()
