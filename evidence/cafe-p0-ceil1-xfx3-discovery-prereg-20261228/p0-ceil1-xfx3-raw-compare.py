#!/usr/bin/env python3
"""Private exact raw CEIL1 A/B/passive structural comparison, not renderer or native admission."""
import sys,json,hashlib,struct,copy,math
from pathlib import Path
OLD='/tmp/offline-cg-result-ceil1-passive-v1/worker/offline-diagnostic.glb'
OLD_SHA='1ba6f541eaaf45934f048159f2e200b82815e351b2e9aade6b12bc3ff09a28d4'
CID='ceiling-fictional-cafe-P0-service-reference-v1'
NATIVE='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
CANON='34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61'
SRC='6f8bdbfa82d8b67f1b6a8aa973a321be4012dd2985a5296546cb88c34a196709'
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def check(c,m):
 if not c:raise ValueError(m)
def take(d,k,allowed):
 check(set(d)<=set(allowed),f'unsupported {k} keys {sorted(set(d)-set(allowed))}')
 return dict(d)
def file(p,cap):
 p=Path(p);check(p.is_file() and not p.is_symlink() and p.resolve()==p and 0<p.stat().st_size<=cap,'raw file bound')
 return p.read_bytes()
IDS=['fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-'+str(i) for i in range(1,4)]
ASSET='builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb'
ASSET_SHA='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
CONTROL='/tmp/offline-cg-result-pack-1210-passive/worker/offline-diagnostic.glb'
CONTROL_SHA='76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce'
def arm(path):
 check(str(path).startswith('/tmp/offline-cg-result-xfx3-off-passive-'),'private output route');p=Path(path)
 s=json.loads(file(p/'supervisor.json',65536));rraw=file(p/'worker/receipt.json',16*1024*1024);r=json.loads(rraw);b=file(p/'worker/offline-diagnostic.glb',32*1024*1024)
 check(s['terminal']==r['terminal']=='CEIL1_XFX3_OFF_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and s['mode']==r['discovery']['mode']=='off-passive' and s['workerExit']=={'code':0,'signal':None,'interrupted':None} and s['sourceInventory']==s['sourceAfter'] and s['sourceAfter']['sha256']==SRC and s['sourceAfter']['files']==1210,'source discovery receipt')
 check(s['nativeSha']==r['nativeSha']==NATIVE and s['canonicalSha']==r['canonicalSha']==CANON and s['workerReceiptSha']==sha(rraw) and s['outputSha']==r['output']['fileSha']==sha(b) and s['outputBytes']==r['output']['size']==len(b),'raw identity')
 check(all(s[k] is r[k] is False for k in ['rendererAdmission','videoAdmission','packageAdmission']) and s['rawExpectedSha'] is None and r['discovery']['rawExpectation'] is None,'not admitted')
 return b,s,r
class GLB:
 def __init__(self,raw):
  check(len(raw)>=28 and struct.unpack_from('<4sII',raw)==(b'glTF',2,len(raw)),'GLB header')
  n,t=struct.unpack_from('<I4s',raw,12);check(t==b'JSON' and n%4==0 and 20+n+8<=len(raw),'JSON chunk')
  self.j=json.loads(raw[20:20+n]);l,t=struct.unpack_from('<I4s',raw,20+n);check(t==b'BIN\0' and l%4==0 and 28+n+l==len(raw),'BIN chunk')
  self.bin=raw[28+n:];self.raw=raw;self.used={k:set() for k in ['nodes','meshes','accessors','bufferViews','materials','textures','images','samplers']};self.cache={}
  check(set(self.j)=={'asset','scenes','scene','nodes','bufferViews','buffers','accessors','materials','textures','images','samplers','meshes','extensionsUsed'},'unsupported GLB fields')
  check(len(self.j['buffers'])==1 and self.j['buffers'][0]=={'byteLength':len(self.bin)},'one exact embedded BIN')
 def get(self,k,i):
  check(type(i) is int and 0<=i<len(self.j[k]),'bad GLB index '+k);self.used[k].add(i);return self.j[k][i]
 def view(self,i):
  v=take(self.get('bufferViews',i),'bufferView',['buffer','byteLength','byteOffset','byteStride','target'])
  off=v.pop('byteOffset',0);check(v['buffer']==0 and type(off) is int and 0<=off and type(v['byteLength']) is int and 0<v['byteLength']<=len(self.bin)-off,'buffer range')
  return v,self.bin[off:off+v['byteLength']]
 def resolve(self,k,i):
  key=(k,i)
  if key in self.cache:return self.cache[key]
  a=copy.deepcopy(self.get(k,i))
  if k=='accessors':
   take(a,k,['bufferView','byteOffset','componentType','count','max','min','type','normalized']);view,b=self.view(a.pop('bufferView'));a['resolvedView']={'shape':view,'sha256':sha(b)}
  elif k=='images':
   take(a,k,['bufferView','mimeType','name']);view,b=self.view(a.pop('bufferView'));check(a['mimeType']=='image/png' and b[:8]==b'\x89PNG\r\n\x1a\n','PNG embedded');a['resolvedImage']={'shape':view,'sha256':sha(b)}
  elif k=='textures':
   take(a,k,['sampler','source','name']);a['source']=self.resolve('images',a['source']);a['sampler']=self.resolve('samplers',a['sampler'])
  elif k=='samplers':take(a,k,['magFilter','minFilter','wrapS','wrapT','name'])
  elif k=='materials':
   def walk(d,key=''):
    if isinstance(d,dict):
     if 'index' in d:
      check(key.endswith('Texture'),'unknown material index role '+key);d['index']=self.resolve('textures',d['index'])
     for n,v in d.items():
      if n!='index':walk(v,n)
    elif isinstance(d,list):
     for x in d:walk(x,key)
   walk(a)
  elif k=='meshes':
   take(a,k,['primitives','name'])
   for p in a['primitives']:
    take(p,'primitive',['mode','attributes','indices','material','extras']);p['attributes']={n:self.resolve('accessors',v) for n,v in p['attributes'].items()};
    if 'indices' in p:p['indices']=self.resolve('accessors',p['indices'])
    if 'material' in p:p['material']=self.resolve('materials',p['material'])
  else:raise ValueError(k)
  # Resolve each semantic row to a compact hash; exact payload bytes participate.
  v=sha(enc(a));self.cache[key]=v;return v
 def root(self):
  check(self.j['scene']==0 and len(self.j['scenes'])==1 and self.j['scenes'][0]=={'name':'AuxScene','nodes':[0]},'scene root unsupported')
  check(self.j['nodes'][0]['name']=='Floorplan_DetailedExportModel','root identity');return self.j['nodes'][0]
 def branch_hash(self,i,seen,normalize=False,owner=None):
  check(i not in seen,'node reuse/cycle');seen.add(i);a=copy.deepcopy(self.get('nodes',i));take(a,'node',['children','extras','matrix','mesh','name','translation','rotation','scale'])
  if normalize:
   u=a['extras'];sid=u['selectableId'];check(a['name'].endswith(sid) and a['name'].startswith('Imported_XFX450DEN_LE9_'),'exact XFX imported root name')
   a['name']=a['name'][:-len(sid)]+'__ID__';u['selectableId']='__ID__';owner=sid
   matrix=a.get('matrix');check(len(matrix)==16,'root matrix');matrix[12:15]=[0,0,0]
  elif owner is not None and 'selectableId' in a.get('extras',{}):
   check(a['extras']['selectableId']==owner,'unexpected descendant owner');a['extras']['selectableId']='__ID__'
  if 'mesh' in a:a['mesh']=self.resolve('meshes',a['mesh'])
  if 'children' in a:a['children']=[self.branch_hash(j,seen,False,owner) for j in a['children']]
  return sha(enc(a))
 def tree_without_xfx(self,omit):
  self.root();seen=set();removed={}
  def rec(i):
   check(i not in seen,'node reuse/cycle');a=copy.deepcopy(self.get('nodes',i));take(a,'node',['children','extras','matrix','mesh','name','translation','rotation','scale'])
   sid=a.get('extras',{}).get('selectableId')
   if omit and sid in IDS:
    check(i in self.j['nodes'][0]['children'] and sid not in removed and a['extras'].get('importedAssetVerifiedPresetId')=='panasonic-xfx450denle9','exact scoped direct imported root')
    before=len(seen);h=self.branch_hash(i,seen,True);removed[sid]={'normalizedSubtreeSha':h,'nodes':len(seen)-before};return None
   seen.add(i)
   if i==0:
    check(a['extras']['importedFixtureCount']==(34 if omit else 31),'root count');a['extras']['importedFixtureCount']=31
   if 'mesh' in a:a['mesh']=self.resolve('meshes',a['mesh'])
   if 'children' in a:a['children']=[n for j in a['children'] if (n:=rec(j)) is not None]
   return sha(enc(a))
  h=rec(0);check(len(seen)==len(self.j['nodes']),'orphan node')
  for k,v in self.used.items():check(len(v)==len(self.j[k]),f'unreachable {k}: {len(v)} / {len(self.j[k])}')
  check(set(removed)==(set(IDS) if omit else set()),'exact removed XFX branches')
  return h,removed
 def inspect_light(self,sid,x):
  match=[(i,n) for i,n in enumerate(self.j['nodes']) if n.get('extras',{}).get('selectableId')==sid and n.get('extras',{}).get('importedAssetVerifiedPresetId')=='panasonic-xfx450denle9'];check(len(match)==1,'unique light native owner '+sid);i,node=match[0]
  u=node['extras'];expected={'selectableType':'fixture','importedAssetId':ASSET,'levelId':'level_ground','importedAssetVerifiedPresetId':'panasonic-xfx450denle9','importedAssetVerifiedSha256':ASSET_SHA,'importedAssetVerifiedLod':'near','importedAssetUniformScaleMicrounits':1000000,'importedAssetRenderableMeshCount':3,'importedAssetRenderedTriangleCount':1392,'importedAssetDirectCeilingHostVerified':True,'importedAssetDirectCeilingTopElevationMm':2740,'importedAssetPlacementBaseElevationMm':2690,'importedAssetWorldBaseElevationMm':2690,'importedAssetRotationMilliDegrees':0,'importedAssetLightState':'off','importedAssetInstallationStatus':'unverified'}
  check(all(u.get(k)==v for k,v in expected.items()),'light source metadata '+sid)
  matrix=node['matrix'];check(len(matrix)==16 and matrix[:12]==[1,0,0,0,0,1,0,0,0,0,1,0] and matrix[15]==1 and max(abs(a-b) for a,b in zip(matrix[12:15],[x+.625-4.5,2.69,1.51+.115-5.75]))<=1e-6,'exact native root transform')
  I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
  def mul(a,b):return [sum(a[i+4*k]*b[k+4*j] for k in range(4)) for j in range(4) for i in range(4)]
  points=[];tris=0;materials=set();prims=0
  def rec(k,parent):
   nonlocal tris,prims
   a=self.j['nodes'][k];check(not any(t in a for t in ['translation','rotation','scale']),'unsupported light TRS');M=mul(parent,a.get('matrix',I))
   if 'mesh' in a:
    for p in self.j['meshes'][a['mesh']]['primitives']:
     prims+=1;check(p.get('mode',4)==4 and 'indices' in p,'light indexed triangles')
     ia=self.j['accessors'][p['indices']];check(ia['type']=='SCALAR' and ia['count']%3==0,'light index count');tris+=ia['count']//3
     v=self.j['accessors'][p['attributes']['POSITION']];check(v['componentType']==5126 and v['type']=='VEC3','light position type')
     vv,vb=self.view(v['bufferView']);stride=vv.get('byteStride',12)
     pts=[struct.unpack_from('<3f',vb,v.get('byteOffset',0)+j*stride) for j in range(v['count'])]
     iv,ib=self.view(ia['bufferView']);f={5121:'B',5123:'H',5125:'I'}[ia['componentType']];step=struct.calcsize('<'+f)
     for j in range(ia['count']):
      index=struct.unpack_from('<'+f,ib,ia.get('byteOffset',0)+j*step)[0];check(0<=index<len(pts),'light index bounds');pt=pts[index]
      points.append(tuple(sum(M[i+4*k]*(*pt,1)[k] for k in range(4)) for i in range(3)))
     materials.add(p['material'])
   for j in a.get('children',[]):rec(j,M)
  rec(i,I);check(tris==1392 and prims==3 and len(materials)==3 and points,'three exact light material batches')
  for q in materials:
   m=self.j['materials'][q];check(not any(m.get('emissiveFactor',[0,0,0])) and 'emissiveTexture' not in m and 'KHR_materials_emissive_strength' not in m.get('extensions',{}),'OFF material must not emit')
  mn=[min(p[k] for p in points) for k in range(3)];mx=[max(p[k] for p in points) for k in range(3)]
  check(max(abs(a-b) for a,b in zip(mn+mx,[x-4.5,2.69,1.51-5.75,x+1.25-4.5,2.74,1.74-5.75]))<=1e-6,'exact raw XFX bbox float1e-6m')
  return {'id':sid,'triangles':tris,'draws':prims,'materials':len(materials),'worldMinM':mn,'worldMaxM':mx,'emission':0,'normalizedSubtreeSha':self.branch_hash(i,set(),True)}
 def ceiling(self):
  n=[(i,x) for i,x in enumerate(self.j['nodes']) if x.get('extras',{}).get('selectableType')=='ceiling']
  check(len(n)==1 and n[0][1]['extras'].get('selectableId')==CID,'sole exact ceiling ID');i,x=n[0]
  p=self.j['meshes'][x['mesh']]['primitives'];check(len(p)==1 and p[0].get('mode',4)==4,'one triangle primitive');p=p[0]
  m=p['material'];check(sum(q['material']==m for y in self.j['meshes'] for q in y['primitives'])==1,'exclusive ceiling material')
  a=self.j['accessors'][p['indices']];check(a['count']==36 and a['type']=='SCALAR','12 triangles')
  iv,ib=self.view(a['bufferView']);fmt={5121:'B',5123:'H',5125:'I'}[a['componentType']];step=struct.calcsize('<'+fmt)
  inds=[struct.unpack_from('<'+fmt,ib,(a.get('byteOffset',0)+k*step))[0] for k in range(a['count'])]
  v=self.j['accessors'][p['attributes']['POSITION']];check(v['componentType']==5126 and v['type']=='VEC3','ceiling position type')
  vv,vb=self.view(v['bufferView']);stride=vv.get('byteStride',12)
  pts=[struct.unpack_from('<3f',vb,v.get('byteOffset',0)+k*stride) for k in range(v['count'])]
  I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
  def mul(a,b):return [sum(a[i+4*k]*b[k+4*j] for k in range(4)) for j in range(4) for i in range(4)]
  def search(k,parent):
   q=self.j['nodes'][k];check(not any(t in q for t in ['translation','rotation','scale']),'unsupported TRS for exact ceiling path')
   matrix=mul(parent,q.get('matrix',I))
   if k==i:return matrix
   for c in q.get('children',[]):
    res=search(c,matrix)
    if res is not None:return res
   return None
  matrix=search(0,I);check(matrix is not None and len(matrix)==16,'ceiling hierarchy')
  world=[tuple(sum(matrix[j+4*k]*(*pt,1)[k] for k in range(4)) for j in range(3)) for pt in pts]
  check(all(0<=k<len(world) for k in inds),'ceiling index bound')
  used=[world[k] for k in inds];mn=[min(q[k] for q in used) for k in range(3)];mx=[max(q[k] for q in used) for k in range(3)]
  check(max(abs(a-b) for a,b in zip(mn+mx,[-4.5,2.74,-5.75,4.5,2.8,5.75]))<=1e-6,'exact mm bbox within raw float1e-6m')
  # Twelve nondegenerate triangles and exactly six box faces, two triangles per face.
  face={}
  for j in range(0,36,3):
   t=used[j:j+3];u=[t[1][k]-t[0][k] for k in range(3)];v=[t[2][k]-t[0][k] for k in range(3)];cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   check(sum(a*a for a in cross)>1e-12,'degenerate ceiling triangle')
   keys=[(k,side) for k in range(3) for side,b in [('min',mn[k]),('max',mx[k])] if all(abs(q[k]-b)<=1e-6 for q in t)]
   check(len(keys)==1,'non-box shell triangle');face[keys[0]]=face.get(keys[0],0)+1
  check(len(face)==6 and set(face.values())=={2},'six face two triangle shell')
  material=self.j['materials'][m];check(material.get('extras',{}).get('materialDefinitionId')=='mat_ceiling_white','source material')
  return {'node':i,'mesh':x['mesh'],'material':m,'triangles':12,'worldMinM':mn,'worldMaxM':mx,'faceTriangles':{str(k):v for k,v in face.items()}}
def main():
 check(len(sys.argv)==2,'usage: compare exact xfx3 passive output dir')
 a=file(OLD,32*1024*1024);check(sha(a)==OLD_SHA,'old CEIL1 passive raw')
 ctrl=file(CONTROL,32*1024*1024);check(sha(ctrl)==CONTROL_SHA,'prior same-backend exact XFX control raw')
 b,s,r=arm(sys.argv[1]);A,B,H=GLB(a),GLB(b),GLB(ctrl)
 for k in ['asset','extensionsUsed','scene','scenes']:check(A.j[k]==B.j[k],'non-target top metadata '+k)
 check('KHR_lights_punctual' not in B.j['extensionsUsed'],'OFF must not create a light emitter')
 check(A.root()['extras']['cgExport']==B.root()['extras']['cgExport'],'same passive source-owned ceiling evidence')
 ca=A.ceiling();cb=B.ceiling();check(ca['triangles']==cb['triangles']==12 and ca['worldMinM']==cb['worldMinM'] and ca['worldMaxM']==cb['worldMaxM'],'old exact ceiling bbox')
 aHash,oldRemoved=A.tree_without_xfx(False);bHash,newRemoved=B.tree_without_xfx(True);check(aHash==bHash,'all original1224 nodes incl ceiling/old materials/encoded pixels exact')
 check(len(B.j['nodes'])==len(A.j['nodes'])+sum(v['nodes'] for v in newRemoved.values()),'only exact new branches')
 control=[i for i,n in enumerate(H.j['nodes']) if n.get('extras',{}).get('importedAssetVerifiedPresetId')=='panasonic-xfx450denle9' and n['extras'].get('importedAssetLightState')=='off' and n['extras'].get('importedAssetRotationMilliDegrees')==0];check(control,'prior XFX native control')
 ctrlHashes={H.branch_hash(i,set(),True) for i in control};check(len(ctrlHashes)==1,'prior same asset all normalized OFF branches exact')
 rows=[B.inspect_light(i,x) for i,x in zip(IDS,[.875,3.875,6.875])]
 check(all(q['normalizedSubtreeSha'] in ctrlHashes and q['normalizedSubtreeSha']==newRemoved[q['id']]['normalizedSubtreeSha'] for q in rows),'exact prior authenticated XFX material/geometry subtree per role')
 print(json.dumps({'terminal':'CEIL1_XFX3_OFF_RAW_REFERENCE_PASS_ONLY','oldRawSha':OLD_SHA,'newRawSha':sha(b),'xfxControlRawSha':CONTROL_SHA,'nativeSha':NATIVE,'canonicalSha':CANON,'oldResolvedTreeSha':aHash,'oldNodesExact':len(A.j['nodes']),'newNodes':len(B.j['nodes']),'oldCeiling':ca,'newCeiling':cb,'newLights':rows,'newTriangleTotal':sum(q['triangles'] for q in rows),'sourceAdmission':False,'electricalAdmission':False,'physicalAdmission':False,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'scope':'raw geometry/material and OFF metadata only; no lighting/radiance/camera/installation'},indent=2,ensure_ascii=False))
try:main()
except Exception as e:
 print(json.dumps({'terminal':'HOLD_XFX3_RAW_COMPARE','error':str(e),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False},indent=2));sys.exit(2)
