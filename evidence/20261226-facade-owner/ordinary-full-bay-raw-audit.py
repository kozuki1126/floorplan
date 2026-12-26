"""Independent world-coordinate BIN audit for PUBLIC ordinary legacy full-height source Near export.
No synthetic triangle export; legacy discrepancy and actual M12 HOLD remain. PREPARED NOT RUN.
"""
import argparse,hashlib,json,struct,math,collections
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args()
H=lambda b:hashlib.sha256(b).hexdigest()
receipt=json.loads((a.out/'receipt.json').read_text());assert receipt['status']=='PASS_PUBLIC_ORDINARY_LEGACY_EXPORT_ONLY_RAW_AUDIT_PENDING'
def assert_equal(x,y,msg):assert x==y,(msg,x,y)
def readglb(path):
 b=path.read_bytes();assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b));n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);size,k=struct.unpack_from('<II',b,20+n);assert k==0x004e4942 and 28+n+size==len(b);bin=b[28+n:]
 def get(i):
  x=j['accessors'][i];assert not x.get('sparse');v=j['bufferViews'][x['bufferView']];assert v.get('buffer',0)==0
  typ={5126:'f',5125:'I',5123:'H',5121:'B'}[x['componentType']];w={'SCALAR':1,'VEC3':3}[x['type']];size=struct.calcsize('<'+typ)*w;stride=v.get('byteStride',size);off=v.get('byteOffset',0)+x.get('byteOffset',0)
  assert stride>=size and off+(x['count']-1)*stride+size<=len(bin)
  return [struct.unpack_from('<'+typ*w,bin,off+k*stride)for k in range(x['count'])]
 return b,j,bin,get
I=(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.)
def mul(a,b):return tuple(sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4))
def matrix(n):
 if 'matrix'in n:
  assert not set(n)&{'translation','rotation','scale'} and len(n['matrix'])==16
  return tuple(n['matrix'])
 x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0]);assert abs(x*x+y*y+z*z+w*w-1)<1e-5
 return ((1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,tx,ty,tz,1)
def apply(m,p):return tuple(sum(m[k*4+i]*p[k]for k in range(3))+m[12+i]for i in range(3))
def tick(x):
 r=round(x*10000);assert abs(x*10000-r)<.03,(x,r);return r
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
def stable_doc(x):return {k:v for k,v in x.items()if k!='updatedAt'}
def audit(tag):
 folder=a.out/tag;run=receipt['runs'][tag]
 for f,h in run['hashes'].items():assert H((folder/f).read_bytes())==h
 srcraw=(a.out/(tag+'.native.json')).read_bytes();proofraw=(a.out/(tag+'.role-proof.json')).read_bytes();source_raw=(a.out/(tag+'.source.json')).read_bytes()
 assert H(srcraw)==receipt['sourcePins'][tag]['native.json'] and H(proofraw)==receipt['sourcePins'][tag]['role-proof.json'] and H(source_raw)==receipt['sourcePins'][tag]['source.json']
 src=json.loads(srcraw);pr=json.loads(proofraw);assert H(srcraw)==pr['sourceSha'] and H(source_raw)==pr['sourceSnapshotSha']
 assert stable_doc(src)==stable_doc(json.loads((folder/'before.json').read_bytes())) and (folder/'before.json').read_bytes()==(folder/'after.json').read_bytes()
 b,j,bin,get=readglb(folder/'ordinary-near.glb')
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1;root=j['nodes'][roots[0]]
 assert root['name']=='Floorplan_DetailedExportModel' and root['extras']['exportQuality']=='detailed' and root['extras']['viewportIndependent'] and root['extras']['units']=='meters' and root['extras']['projectName']==src['project']['name']
 nodes=j['nodes'];world={};anc={}
 def visit(i,m,parent):
  assert i not in world and 0<=i<len(nodes);v=mul(m,matrix(nodes[i]));assert all(math.isfinite(x)for x in v);world[i]=v;anc[i]=parent
  for c in nodes[i].get('children',[]):visit(c,v,parent+[i])
 visit(roots[0],I,[])
 assert len(world)==len(nodes)
 level=src['levels'][0];datum=level['elevation'];assert sum(n.get('extras',{}).get('levelId')==level['id'] and n.get('extras',{}).get('levelElevation')==datum for n in nodes)>=1
 edge=pr['design']['edge'];p0=edge['start'];p1=edge['end'];tx=(p1['x']-p0['x'])/edge['length'];tz=(p1['y']-p0['y'])/edge['length'];nx=edge['outwardNormal']['x'];nz=edge['outwardNormal']['y'];assert [tx,tz,nx,nz]==[-1,0,0,1]
 def local(v):
  px=v[0]+src['project']['frontage']/2-p0['x'];pz=v[2]+src['project']['depth']/2-p0['y']
  return tick(px*tx+pz*tz),tick(v[1]-datum),tick(px*nx+pz*nz)
 def mesh(i):
  n=nodes[i];mesh=j['meshes'][n['mesh']];assert len(mesh['primitives'])==1;prim=mesh['primitives'][0];assert prim.get('mode',4)==4
  v=[apply(world[i],p)for p in get(prim['attributes']['POSITION'])];idx=[x[0]for x in get(prim['indices'])];assert len(idx)%3==0
  w=[tuple(tick(z)for z in p)for p in v];loc=[local(p)for p in v]
  return n,prim,v,w,loc,idx
 def bounds(loc):return tuple(z for k in range(3)for z in (min(v[k]for v in loc),max(v[k]for v in loc)))
 def mat(prim,extras):
  m=j['materials'][prim['material']];e=m.get('extras',{});assert e.get('facadeMaterialProfileId')==extras.get('facadeMaterialProfileId') and e.get('facadeMaterialRole')==extras.get('facadeMaterialRole');assert e.get('facadeMaterialProfileId')
  # actual material identity plus texture content, not unstable texture table index alone
  def canonical(x):
   if isinstance(x,dict):
    if 'index'in x and isinstance(x['index'],int):
     t=j['textures'][x['index']];im=j['images'][t['source']];bv=j['bufferViews'][im['bufferView']];off=bv.get('byteOffset',0);length=bv['byteLength'];assert off+length<=len(bin)
     return {**{k:canonical(v)for k,v in x.items()if k!='index'},'imageSha':H(bin[off:off+length]),'sampler':j.get('samplers',[])[t['sampler']]if 'sampler'in t else None}
    return {k:canonical(v)for k,v in x.items()}
   if isinstance(x,list):return [canonical(v)for v in x]
   return x
  # Only material textureInfo objects have index in PBR JSON; material extras are source metadata, untouched.
  return {'name':m.get('name'),'pbr':canonical(m.get('pbrMetallicRoughness',{})),'normal':canonical(m['normalTexture'])if 'normalTexture'in m else None,'extras':e,'extensions':m.get('extensions',{})}
 def boxproof(i,expected):
  n,prim,v,w,loc,idx=mesh(i);actual=bounds(loc);assert_equal(actual,tuple(expected),('box bounds',n['name']))
  assert len(set(loc))==8 and len(idx)==36
  assert set(loc)=={(s,f,d)for s in expected[:2]for f in expected[2:4]for d in expected[4:6]}
  tris=[tuple(w[k]for k in idx[n:n+3])for n in range(0,len(idx),3)];assert len({tuple(sorted(t))for t in tris})==12
  edges=collections.Counter(tuple(sorted((x,y)))for t in tris for x,y in zip(t,t[1:]+t[:1]));assert set(edges.values())=={2}
  vol=math.prod(expected[k+1]-expected[k]for k in (0,2,4));assert sum(det(*t)for t in tris)==6*vol
  return {'boundsTicks':actual,'worldBoundsTicks':bounds(w),'volumeTicks3':vol,'matrix':world[i],'triangles':sorted(tuple(sorted(t))for t in tris),'material':mat(prim,n['extras'])}
 # Full actual ordinary source front assembly roles, all expected IDs unique and complete.
 assembly_nodes=[(i,n)for i,n in enumerate(nodes)if 'mesh'in n and n.get('extras',{}).get('facadeAssemblyElementId')]
 assembly_ids=[n['extras']['facadeAssemblyElementId']for _,n in assembly_nodes];assert len(assembly_ids)==len(set(assembly_ids))==pr['assembly']['allRows'],('global assembly rows',len(assembly_ids),len(set(assembly_ids)),pr['assembly']['allRows'])
 front={n['extras']['facadeAssemblyElementId']:(i,n)for i,n in assembly_nodes if n['extras'].get('facadeEdgeId')==edge['id']}
 expected={r['id']:r for r in pr['assembly']['frontRows']};assert_equal(set(front),set(expected),'front full roster IDs')
 frontproof={}
 for k,r in expected.items():
  i,n=front[k];ex=n['extras'];assert_equal(ex['facadeAssemblyElementKind'],r['kind'],k);assert_equal(ex['facadeAssemblyElementRole'],r['role'],k);assert_equal(ex['facadeAssemblyLayer'],r['layer'],k);assert_equal(ex['facadeAssemblyRectMm'],r['rect'],k);assert_equal(ex.get('sourceOpeningId'),r.get('sourceOpeningId'),k);assert_equal(ex.get('facadeBayId'),r.get('bayId'),k);assert_equal(ex.get('facadeSegmentId'),r.get('segmentId'),k)
  assert ex['facadeRevision']==pr['design']['revision'] and ex['facadeAssemblyId']==pr['assembly']['id'] and ex['facadePhysicalDepthMm']>0
  x,y,w,h=[r['rect'][n]for n in ('xMm','yMm','widthMm','heightMm')]
  dep=24 if r['kind']=='glazing' else max(8,r['depthMm'])
  if r['kind']=='glazing':n0,n1=112,136
  elif r['kind']=='gasket':n0,n1=158-dep/2,158+dep/2
  elif r['kind']in ('flashing','drip'):n0=80+max(25,r.get('projectionMm',45));n1=n0+dep
  else:n0=80+(26 if r['layer']=='trim'else 6);n1=n0+dep
  bounds_expected=(x*10,(x+w)*10,y*10,(y+h)*10,round(n0*10),round(n1*10))
  frontproof[k]=boxproof(i,bounds_expected)
 assert len(frontproof)==119 and len(pr['assembly']['insideIds'])==59
 # All visible normal mullion IDs from derived source, independent raw triangle/world/material check.
 m_expected={x['id']:x for x in pr['independentRendererJobs']['mullionRows']}
 m_actual={};extra=[]
 for i,n in enumerate(nodes):
  if 'mesh'not in n:continue
  ex=n.get('extras',{})
  if ex.get('facadeEdgeId')!=edge['id']:continue
  if ex.get('facadeRole')=='mullion':
   k=ex.get('facadeElementId');assert k not in m_actual;m_actual[k]=(i,n)
  elif not ex.get('facadeAssemblyElementId'):extra.append({'id':ex.get('facadeElementId'),'role':ex.get('facadeRole'),'name':n.get('name')})
 assert_equal(set(m_actual),set(m_expected),'mullion roster');assert not extra,extra
 mullions={}
 for k,r in m_expected.items():
  i,n=m_actual[k];ex=n['extras'];assert ex['mullionRole']=='bay' and ex['stationMm']==r['stationMm'] and ex.get('sourceOpeningId')is None
  assert ex['facadeMaterialProfileId']=='facade-pbr-v1:warm-stone:frame' and ex['facadeMaterialRole']=='frame'
  expected_box=tuple(r['rectTicks']+r['normalFaceTicks']);v=boxproof(i,expected_box)
  me=v['material'];assert me['extras']['facadeMaterialBaseTint']=='#4a4640' and me['extras']['facadeMaterialProfileId']=='facade-pbr-v1:warm-stone:frame'
  assert abs(me['pbr']['roughnessFactor']-.34)<1e-8 and abs(me['pbr']['metallicFactor']-.72)<1e-8
  assert me['pbr']['baseColorTexture']['imageSha'] and me['normal']['imageSha']
  v['stationMm']=r['stationMm'];v['sourceRole']='bay';v['separationToAuthoredBodyTicks']=expected_box[4]-round(src['walls'][0]['thickness']*5000);assert v['separationToAuthoredBodyTicks']>1
  mullions[k]=v
 # Ordinary legacy shell body/vertical solids and baseboards remain old t160; source passive aperture has no shell solid occupying its open interval.
 shell=[];ap=(20000,36000,0,33000)
 for i,n in enumerate(nodes):
  ex=n.get('extras',{})
  if 'mesh'not in n or ex.get('shellEdgeIndex')!=edge['edgeIndex']:continue
  if ex.get('exteriorShellSolid') or ex.get('exteriorOpeningVerticalSolid'):
   _,_,_,_,loc,_=mesh(i);box=bounds(loc)
   assert box[4:6]==(-800,800),('legacy shell t',n['name'],box)
   assert not (min(box[1],ap[1])>max(box[0],ap[0]) and min(box[3],ap[3])>max(box[2],ap[2])),('opaque passage',n['name'],box)
   shell.append({'name':n.get('name'),'role':'vertical-solid' if ex.get('exteriorOpeningVerticalSolid')else 'shell-body','boundsTicks':box,'sourceOpeningIds':ex.get('sourceOpeningIds',[])})
  elif ex.get('exteriorShellBaseboard'):
   _,_,_,_,loc,_=mesh(i);box=bounds(loc);assert box[4:6]==(-870,870);shell.append({'name':n.get('name'),'role':'baseboard','boundsTicks':box})
  else:raise AssertionError(('unclassified exterior shell mesh',n.get('name'),ex))
 assert shell and any(x['role']=='vertical-solid'for x in shell)
 corners=[]
 for i,n in enumerate(nodes):
  ex=n.get('extras',{})
  if 'mesh'in n and ex.get('facadeCornerClosure') and edge['id']in ex.get('facadeCornerEdgeIds',[]):
   _,_,_,_,loc,_=mesh(i);box=bounds(loc);assert box[1]<=10000 or box[0]>=50660;corners.append({'name':n.get('name'),'boundsTicks':box,'edgeIds':ex['facadeCornerEdgeIds']})
 assert len(corners)==len(pr['independentRendererJobs']['cornerRows'])==4
 # No duplicate ordinary authored wall body or opening operation in this passive source.
 assert not any('mesh'in n and n.get('extras',{}).get('selectableType')=='wall' and n.get('extras',{}).get('selectableId')==src['walls'][0]['id'] for n in nodes)
 return {'tag':tag,'sourceSha':H(srcraw),'glbSha':H(b),'bytes':len(b),'globalUniqueAssemblyCount':len(assembly_ids),'frontAssemblyCount':len(frontproof),'insideAssemblyCount':59,'outsideAssemblyCount':60,'mullions':mullions,'frontAssembly':frontproof,'shellRoles':shell,'cornerRoles':corners,'otherFrontFacadeRoles':extra}
results=[audit(tag)for tag in ('t120','t300')]
# normal legacy geometry is expected unchanged (only authored thickness differs, ignored by old shell).
a0,b0=results
assert_equal(a0['frontAssembly'],b0['frontAssembly'],'all front assembly raw geometry/material')
for ident,m in a0['mullions'].items():
 n=b0['mullions'][ident];assert_equal({k:v for k,v in m.items()if k!='separationToAuthoredBodyTicks'},{k:v for k,v in n.items()if k!='separationToAuthoredBodyTicks'},'mullion raw geometry/material')
 assert (m['separationToAuthoredBodyTicks'],n['separationToAuthoredBodyTicks'])==(1975,1075)
assert_equal(a0['shellRoles'],b0['shellRoles'],'legacy shell raw roles')
assert_equal(a0['cornerRoles'],b0['cornerRoles'],'legacy corner raw roles')
print(json.dumps({'status':'PASS_PUBLIC_ORDINARY_LEGACY_RAW_SOURCE_ROLE_PROOF_ONLY','geometryAdmission':False,'actualM12HoldUnchanged':True,'normalFacadeUnchanged':True,'supportVerified':False,'legacyFullHeightSourceStillNotCorrected':True,'results':results},ensure_ascii=False,indent=2))
