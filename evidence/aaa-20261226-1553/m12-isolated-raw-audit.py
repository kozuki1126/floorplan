"""Independent raw GLB audit for isolated M12 reference only; no renderer/default GLB certification."""
import argparse,hashlib,json,struct,collections,math
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--archive-dir',type=Path,required=True);a=p.parse_args()
sha=lambda x:hashlib.sha256(x).hexdigest()
OLD='e73f782fdcabeb478797eaa0cdcbdbb1cf493f6420964830854ccf913ff162c0'
SOURCE={'t120':'347232a39a343e1e0feeab950f7d9f220791842031def90ac97c6fbe6b385ecc','t300':'460422920e35b429bdb538c7524774405d407833d6c32fb13afc39b46df6ec03'}
def readglb(path):
 b=path.read_bytes();assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b));n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);length,k=struct.unpack_from('<II',b,20+n);assert k==0x004e4942 and 28+n+length==len(b);raw=b[28+n:]
 def get(i):
  acc=j['accessors'][i];buf=j['bufferViews'][acc['bufferView']];assert not acc.get('sparse') and buf.get('buffer',0)==0
  typ={5126:'f',5125:'I',5123:'H',5121:'B'}[acc['componentType']];width={'SCALAR':1,'VEC3':3}[acc['type']];size=struct.calcsize('<'+typ)*width;stride=buf.get('byteStride',size);off=buf.get('byteOffset',0)+acc.get('byteOffset',0)
  return [struct.unpack_from('<'+typ*width,raw,off+n*stride)for n in range(acc['count'])]
 return b,j,get
def q(p):
 r=tuple(round(x*10000)for x in p);assert max(abs(x*10000-v)for x,v in zip(p,r))<.02,(p,r);return r
def local(p):return (80000-p[0],p[1]-12345,p[2]-120000)
def cyc(t):return min(t,t[1:]+t[:1],t[2:]+t[:2])
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
def ray(ts,s,f):
 hits=[]
 for tri in ts:
  a,b,c=tri;u=tuple(b[i]-a[i]for i in range(3));v=tuple(c[i]-a[i]for i in range(3));d=u[0]*v[1]-u[1]*v[0]
  if not d:continue
  x,y=s-a[0],f-a[1];w=(x*v[1]-y*v[0])/d;z=(u[0]*y-u[1]*x)/d
  if w>=-1e-10 and z>=-1e-10 and w+z<=1+1e-10:hits.append(round(a[2]+w*u[2]+z*v[2],5))
 return sorted(set(hits))
results={}
for tag in ('t120','t300'):
 name='A-t120-2160'if tag=='t120'else'B-t300-2160';th=1200 if tag=='t120'else 3000
 assert sha((a.archive_dir/name/'input.json').read_bytes())==SOURCE[tag] and sha((a.archive_dir/name/'normal.glb').read_bytes())==OLD
 m=json.loads((a.out/(tag+'.manifest.json')).read_text());b,j,get=readglb(a.out/(tag+'.reference.glb'))
 assert m['referenceGlbSha']==sha(b) and m['referenceGlbBytes']==len(b) and m['sourceArchiveSha']==SOURCE[tag] and m['normalOwnerState']=='old-shell-conflict HOLD' and m['normalFacadeUnchanged']
 assert j['asset']['version']=='2.0' and not j.get('images') and not j.get('textures')
 nodes=j['nodes'];roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1 and len(nodes)==3
 root=nodes[roots[0]];x=root['extras'];assert x['scope']=='isolated-registered-wall-and-old-upper-reference-v1' and x['sourceArchiveSha']==SOURCE[tag] and x['oldNormalGlbSha']==OLD and x['normalOwnerState']=='old-shell-conflict HOLD' and x['referenceOnly'] and x['coordinateFrame']=='document-world'
 assert len(root['children'])==2 and set(root['children'])==set(range(3))-{roots[0]}
 for node in nodes:assert not any(k in node for k in ('matrix','translation','rotation','scale'))
 roles={};allts=[];edgeCounts=collections.Counter()
 for i in root['children']:
  node=nodes[i];e=node['extras'];role=e['role'];assert role not in roles and role in ('registered-wall-design-reference','old-upper-shell-reference') and e['referenceOnly'] and e['sourceArchiveSha']==SOURCE[tag] and e['oldNormalGlbSha']==OLD
  if role=='registered-wall-design-reference':assert e['wallId']=='front-wall-authored' and e['openingId']=='front-passage-authored'
  else:assert 'wallId'not in e and 'openingId'not in e and e['generatedUpperReference'] and len(e['oldCellIds'])==7
  prim=j['meshes'][node['mesh']]['primitives'];assert len(prim)==1
  pr=prim[0];assert pr.get('mode',4)==4 and j['materials'][pr['material']]['name']==role
  pos=[q(x)for x in get(pr['attributes']['POSITION'])];inds=[x[0]for x in get(pr['indices'])];assert len(inds)%3==0 and all(0<=i<len(pos)for i in inds)
  ts=[tuple(pos[i]for i in inds[ix:ix+3])for ix in range(0,len(inds),3)]
  assert all(len(set(t))==3 for t in ts)
  expected=[]
  for f in m['faces']:
   if f['role']==role:
    v=[q(x)for x in f['worldVerticesM']];expected.extend([(v[0],v[1],v[2]),(v[0],v[2],v[3])])
  assert collections.Counter(map(cyc,ts))==collections.Counter(map(cyc,expected))
  for tri in ts:
   for k in range(3):edgeCounts[tuple(sorted((tri[k],tri[(k+1)%3])))]+=1
  roles[role]=[tuple(local(v)for v in tri)for tri in ts];allts.extend(ts)
 assert len(allts)==m['expectedTriangles'] and len(set(tuple(sorted(t))for t in allts))==len(allts) and all(n==2 for n in edgeCounts.values())
 sourceVolume=220800000000 if th==1200 else 552000000000
 assert sum(det(*tri)for tri in allts)==6*(sourceVolume+280889600000)
 body=roles['registered-wall-design-reference'];upper=roles['old-upper-shell-reference'];direct=body+upper
 bodyV=[v for t in body for v in t];upV=[v for t in upper for v in t]
 assert [(min(v[d]for v in bodyV),max(v[d]for v in bodyV))for d in range(3)]==[(18000,38000),(0,26000),(-th//2,th//2)]
 assert [(min(v[d]for v in upV),max(v[d]for v in upV))for d in range(3)]==[(18000,38000),(26000,35000),(-800,800)]
 probes={}
 for s,f,expected in [(19003,10003,[-th//2,th//2]),(37003,10003,[-th//2,th//2]),(28003,21503,[-th//2,th//2]),(28003,27003,[-800,800]),(18503,27003,[]),(37503,27003,[]),(20003,3,[]),(28003,10503,[]),(35997,20997,[])]:
  hits=ray(direct,s,f);assert hits==expected,(s,f,hits,expected);probes[str((s,f))]=hits
 assert sha((a.archive_dir/name/'input.json').read_bytes())==SOURCE[tag] and sha((a.archive_dir/name/'normal.glb').read_bytes())==OLD
 results[tag]={'rawReferenceGlbSha':sha(b),'bytes':len(b),'triangles':len(allts),'roleTriangles':{k:len(v)for k,v in roles.items()},'bodyVolumeTicks3':sourceVolume,'upperVolumeTicks3':280889600000,'combinedSignedVolumeTicks3':sum(det(*t)for t in allts)//6,'combinedEdgesIncidence2':True,'duplicateTriangles':0,'rayProbesNormalTicks':probes,'ordinaryRawGlbUnchanged':True}
print(json.dumps({'state':'PASS_ISOLATED_REFERENCE_RAW_GLB_ONLY','notQualified':['ordinary facade geometry','whole-raster/WebGL','physical clearance','construction','JIS'],'results':results},indent=2))
