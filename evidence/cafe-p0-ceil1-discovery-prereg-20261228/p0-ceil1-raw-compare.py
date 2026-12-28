#!/usr/bin/env python3
"""Private exact raw CEIL1 A/B/passive structural comparison, not renderer or native admission."""
import sys,json,hashlib,struct,copy,math
from pathlib import Path
OLD='/tmp/offline-cg-result-pack-1210-p0/worker/offline-diagnostic.glb'
OLD_SHA='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
CID='ceiling-fictional-cafe-P0-service-reference-v1'
NATIVE='4d0dd1d6a934772bc3e12a0e1ceab3adfb6924cdf2db97d2d3107f1dbe6d52cd'
CANON='09ae84f3a1dafbdd5b93b13b7fb0739754805385fa7f62d481d30615c2f8a24d'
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
def arm(path,mode):
 check(str(path).startswith('/tmp/offline-cg-result-ceil1-'+mode+'-'),'explicit private output route'); p=Path(path)
 s=json.loads(file(p/'supervisor.json',65536));rraw=file(p/'worker/receipt.json',16*1024*1024);r=json.loads(rraw)
 b=file(p/'worker/offline-diagnostic.glb',32*1024*1024)
 check(s['terminal']==r['terminal']=='CEIL1_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and s['mode']==r['discovery']['mode']==mode and s['workerExit']=={'code':0,'signal':None,'interrupted':None} and s['sourceInventory']==s['sourceAfter'] and s['sourceAfter']['sha256']==SRC and s['sourceAfter']['files']==1210,'source discovery receipt')
 check(s['nativeSha']==r['nativeSha']==NATIVE and s['canonicalSha']==r['canonicalSha']==CANON and s['workerReceiptSha']==sha(rraw) and s['outputSha']==r['output']['fileSha']==sha(b) and s['outputBytes']==r['output']['size']==len(b),'actual raw source/receipt hash')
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
 def tree(self,omit=False):
  self.root();seen=set()
  def rec(i):
   check(i not in seen,'node reuse/cycle');seen.add(i);a=copy.deepcopy(self.get('nodes',i));take(a,'node',['children','extras','matrix','mesh','name','translation','rotation','scale'])
   if omit and a.get('extras',{}).get('selectableType')=='ceiling':
    check(a['extras'].get('selectableId')==CID and not a.get('children'),'unexpected ceiling subtree')
    self.resolve('meshes',a['mesh']);return None
   if i==0:a['extras']['cgExport']['registeredCeilingIds']=[];a['extras']['cgExport']['includedCeilingIds']=[];a['extras']['cgExport'].pop('passiveCeiling',None)
   if 'mesh' in a:a['mesh']=self.resolve('meshes',a['mesh'])
   if 'children' in a:a['children']=[n for j in a['children'] if (n:=rec(j)) is not None]
   return sha(enc(a))
  h=rec(0);check(len(seen)==len(self.j['nodes']),'orphan node')
  for k,v in self.used.items():check(len(v)==len(self.j[k]),f'unreachable {k}: {len(v)} / {len(self.j[k])}')
  return h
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
 check(len(sys.argv)==3,'usage: compare active-dir passive-dir')
 rawA=file(OLD,32*1024*1024);check(sha(rawA)==OLD_SHA,'old P0 actual raw')
 b,sb,rb=arm(sys.argv[1],'active');c,sc,rc=arm(sys.argv[2],'passive')
 A,B,C=GLB(rawA),GLB(b),GLB(c)
 check(not any(x.get('extras',{}).get('selectableType')=='ceiling' for x in A.j['nodes']),'old contains ceiling')
 aa=A.root()['extras']['cgExport'];bb=B.root()['extras']['cgExport'];cc=C.root()['extras']['cgExport']
 expected=copy.deepcopy(aa);expected['registeredCeilingIds']=[CID];expected['includedCeilingIds']=[CID]
 check(expected==bb and {**expected,'passiveCeiling':{'policy':'passive-registered-white','changedCeilingIds':[CID],'untouchedCeilingIds':[]}}==cc,'only intended CG metadata')
 for k in ['asset','extensionsUsed','scene','scenes']:check(A.j[k]==B.j[k]==C.j[k],'non-target top metadata '+k)
 tb=B.ceiling();tc=C.ceiling();check(tb==tc,'active/passive exact ceiling geometry')
 hA=A.tree();hB=B.tree(True);hC=C.tree(True)
 check(hA==hB==hC,'old vs both resolved exact non-ceiling node/material/encoded images')
 check(len(B.j['nodes'])==len(A.j['nodes'])+1 and len(C.j['nodes'])==len(B.j['nodes']) and len(B.j['meshes'])==len(A.j['meshes'])+1,'sole ceiling node and mesh')
 expected=copy.deepcopy(B.j);mat=expected['materials'][tb['material']]
 check(mat.get('emissiveFactor')==[0.6583748172725346,0.5972017883558645,0.4969329950515914] and 'emissiveTexture' not in mat and 'KHR_materials_emissive_strength' not in mat.get('extensions',{}),'known active fill emission exact')
 del mat['emissiveFactor'];expected['nodes'][0]['extras']['cgExport']['passiveCeiling']=cc['passiveCeiling']
 check(expected==C.j and B.bin==C.bin,'passive exact JSON only expected emission+root metadata, full BIN byte exact')
 result={'terminal':'CEIL1_RAW_GEOMETRY_MATERIAL_REFERENCE_PASS_ONLY','oldSha':OLD_SHA,'activeSha':sha(b),'passiveSha':sha(c),'sourceSha':NATIVE,'canonicalSha':CANON,'nonCeilingResolvedTreeSha':hA,'nonCeilingNodes':len(A.j['nodes']),'ceiling':tb,'allActivePassiveBinExact':True,'activeEmission':[0.6583748172725346,0.5972017883558645,0.4969329950515914],'passiveEmission':0,'scope':'static raw bytes only; no camera, collision, light adequacy, physical/renderer/package/video admission','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 print(json.dumps(result,indent=2,ensure_ascii=False))
try:main()
except Exception as e:
 print(json.dumps({'terminal':'HOLD_CEIL1_RAW_COMPARE','error':str(e),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False},indent=2));sys.exit(2)
