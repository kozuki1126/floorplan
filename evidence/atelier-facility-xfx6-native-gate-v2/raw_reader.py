#!/usr/bin/env python3
"""Independent exact raw arm comparison. No renderer admission."""
import sys,pathlib,json,struct,hashlib,math,copy
from functools import lru_cache
sha=lambda b:hashlib.sha256(b).hexdigest()
def canon(v):return json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False)
def fail(ok,msg):
 if not ok:raise ValueError(msg)
class Raw:
 def __init__(self,p):
  self.data=pathlib.Path(p).read_bytes();b=self.data; magic,ver,total=struct.unpack_from('<III',b,0)
  fail(magic==0x46546c67 and ver==2 and total==len(b),'GLB identity')
  n,kind=struct.unpack_from('<II',b,12);fail(kind==0x4e4f534a,'JSON chunk');self.j=json.loads(b[20:20+n]);size,k=struct.unpack_from('<II',b,20+n);fail(k==0x004e4942 and 28+n+size==len(b),'BIN chunk');self.bin=b[28+n:]
  self.nodes=self.j['nodes'];self.parent={ch:i for i,v in enumerate(self.nodes) for ch in v.get('children',[])}
 def bv(self,i):
  v=self.j['bufferViews'][i];start=v.get('byteOffset',0);end=start+v['byteLength'];fail(v.get('buffer')==0 and 0<=start<end<=len(self.bin),'buffer view bounds');return self.bin[start:end]
 @lru_cache(None)
 def accessor(self,i):
  a=copy.deepcopy(self.j['accessors'][i]);fail('sparse' not in a and 'bufferView'in a,'unsupported sparse/nonbuffer accessor');v=self.j['bufferViews'][a.pop('bufferView')];return {'meta':a,'bufferSHA':sha(self.bv(self.j['accessors'][i]['bufferView'])),'bufferStride':v.get('byteStride')}
 @lru_cache(None)
 def texture(self,i):
  t=copy.deepcopy(self.j['textures'][i]);source=t.pop('source');im=copy.deepcopy(self.j['images'][source]);fail('uri' not in im and 'bufferView'in im,'external texture');im['encodedSHA']=sha(self.bv(im.pop('bufferView'))); t['image']=im
  if 'sampler'in t:t['samplerValue']=self.j['samplers'][t.pop('sampler')]
  return t
 @lru_cache(None)
 def material(self,i):
  def walk(o):
   if isinstance(o,list):return [walk(x) for x in o]
   if not isinstance(o,dict):return o
   if 'index'in o and isinstance(o['index'],int):
    q={k:walk(v) for k,v in o.items() if k!='index'};q['texture']=self.texture(o['index']);return q
   return {k:walk(v) for k,v in o.items()}
  return walk(self.j['materials'][i])
 @lru_cache(None)
 def mesh(self,i):
  m=copy.deepcopy(self.j['meshes'][i]);out=[]
  for p in m.pop('primitives'):
   fail('targets'not in p and 'extensions'not in p,'unsupported mesh extension')
   q={k:v for k,v in p.items() if k not in ('indices','attributes','material')}
   q['attributes']={k:self.accessor(v) for k,v in p['attributes'].items()}
   if 'indices'in p:q['indices']=self.accessor(p['indices'])
   if 'material'in p:q['material']=self.material(p['material'])
   out.append(q)
  m['primitives']=out;return m
 @lru_cache(None)
 def node(self,i):
  n=copy.deepcopy(self.nodes[i]);ch=n.pop('children',[])
  fail('skin'not in n and 'camera' not in n,'unsupported source node')
  if 'mesh'in n:n['meshValue']=self.mesh(n.pop('mesh'))
  n['childValues']=[self.node(c) for c in ch];return n
 def fixtures(self):
  out={}
  for i,n in enumerate(self.nodes):
   if n.get('name','').startswith('Imported_'):
    u=n.get('extras',{});key=u.get('selectableId');fail(key and key not in out,'fixture identity')
    out[key]=sha(canon(self.node(i)).encode())
  fail(len(out)==13,'13 actual fixtures');return out
 def floor(self):
  rows=[sha(canon(self.node(i)).encode()) for i,n in enumerate(self.nodes) if n.get('name')=='Shell_Floor'];fail(len(rows)==1,'one physical floor');return rows
 def authored_wall_roots(self):
  return {u.get('selectableId'):self.node(i) for i,n in enumerate(self.nodes) if (u:=n.get('extras',{})).get('selectableType')=='wall' and 'mesh'not in n and u.get('selectableId') in ['wall-atelier-stock-front','wall-atelier-stock-side']}
 def local_positions(self,accessor):
  a=self.j['accessors'][accessor];fail(a['componentType']==5126 and a['type']=='VEC3' and 'sparse'not in a,'Float32 positions')
  view=self.j['bufferViews'][a['bufferView']];b=self.bv(a['bufferView']);stride=view.get('byteStride',12);off=a.get('byteOffset',0);return [struct.unpack_from('<fff',b,off+i*stride) for i in range(a['count'])]
 def matrix(self,i):
  n=self.nodes[i]
  if 'matrix' in n:return [n['matrix'][c*4+r] for r in range(4) for c in range(4)]
  x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0])
  return [(1-2*y*y-2*z*z)*sx,(2*x*y-2*z*w)*sy,(2*x*z+2*y*w)*sz,tx,(2*x*y+2*z*w)*sx,(1-2*x*x-2*z*z)*sy,(2*y*z-2*x*w)*sz,ty,(2*x*z-2*y*w)*sx,(2*y*z+2*x*w)*sy,(1-2*x*x-2*y*y)*sz,tz,0,0,0,1]
 @lru_cache(None)
 def world(self,i):
  b=self.matrix(i)
  if i not in self.parent:return b
  a=self.world(self.parent[i]);return [sum(a[r*4+k]*b[k*4+c] for k in range(4)) for r in range(4) for c in range(4)]
 def wall_front(self):
  rows=[]
  for i,n in enumerate(self.nodes):
   u=n.get('extras',{})
   if u.get('selectableType')!='wall' or u.get('selectableId')!='wall-atelier-front' or 'mesh'not in n:continue
   mm=self.world(i);vs=[]
   for p in self.j['meshes'][n['mesh']]['primitives']:
    fail(p.get('mode',4)==4,'physical wall triangles only')
    for q in self.local_positions(p['attributes']['POSITION']):vs.append([sum(mm[r*4+a]*q[a] for a in range(3))+mm[r*4+3] for r in range(3)])
   low=[min(x[k] for x in vs) for k in range(3)];high=[max(x[k] for x in vs) for k in range(3)]
   # Source world y=level4.2; plan coordinates x centered by4.2, z centered by5.4.
   rect=[low[0]+4.2,low[1]-4.2,high[0]+4.2,high[1]-4.2];fail(abs(low[2]-5.34)<=1e-5 and abs(high[2]-5.46)<=1e-5,'exact T120 source wall faces');rows.append(rect)
  fail(rows,'actual authored front wall meshes')
  openings=[[.3,.2,2.7,2.25],[3,0,5.4,2.25],[5.7,.2,8.1,2.25]]
  # Quantize only for exact integer-mm testing; each coordinate must be within .01mm of source grid.
  def grid(r):
   vals=[round(x*1000) for x in r];fail(all(abs(x*1000-v)<=.01 for x,v in zip(r,vals)),'raw world coordinate integer-mm witness');return vals
  cells=[grid(r) for r in rows];ops=[grid(r) for r in openings]
  area=lambda r:(r[2]-r[0])*(r[3]-r[1])
  overlap=lambda a,b:max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
  fail(all(0<=r[0]<r[2]<=8400 and 0<=r[1]<r[3]<=2800 for r in cells),'wall cells within source rect')
  fail(all(overlap(a,b)==0 for i,a in enumerate(cells) for b in cells[i+1:]),'no intersecting opaque cells')
  fail(all(overlap(a,b)==0 for a in cells for b in ops),'no opaque intrusion into source openings')
  fail(sum(area(r) for r in cells)==8280000,'exact complement area 8.28m²')
  groups={u.get('selectableId'):n for n in self.nodes if (u:=n.get('extras',{})).get('selectableType')=='opening' and 'mesh'not in n}
  fail(set(groups)=={'opening-atelier-entry','opening-atelier-left-glass','opening-atelier-right-glass','opening-atelier-stock'},'exact four authored opening groups')
  fail(len(groups['opening-atelier-entry'].get('children',[]))==0,'passage no serialized leaf')
  fail(all(len(groups[f'opening-atelier-{x}-glass'].get('children',[]))==5 for x in ['left','right']),'actual two windows geometry')
  return {'sourceWallCellsMm':cells,'frontAreaMm2':8280000,'thicknessMm':120,'sourceOpeningBoundsMm':ops,'openingGroupIds':sorted(groups),'passageLeafCount':0}

EXPECTED_WALL_BOXES={"wall-atelier-stock-front":[[1100,2100,2440,2200,2800,2560],[2200,0,2440,2860,2800,2560],[60,0,2440,1100,2800,2560]],"wall-atelier-stock-side":[[2740,0,60,2860,2800,2440]],"wall-atelier-front":[[2700,0,10740,3000,2800,10860],[300,0,10740,2700,200,10860],[300,2250,10740,2700,2800,10860],[3000,2250,10740,5400,2800,10860],[5400,0,10740,5700,2800,10860],[5700,0,10740,8100,200,10860],[5700,2250,10740,8100,2800,10860],[60,0,10740,300,2800,10860],[8100,0,10740,8340,2800,10860]],"wall-atelier-facility-rear-reference":[[-60,0,-60,8340,2800,60]],"wall-atelier-facility-east-reference":[[8340,0,-60,8460,2800,10860]],"wall-atelier-facility-west-reference":[[-60,0,60,60,2800,10860]]}
def actual_box(r,i):
 n=r.nodes[i];fail('mesh'in n,'mesh node required');m=r.world(i);v=[]
 for p in r.j['meshes'][n['mesh']]['primitives']:
  fail(p.get('mode',4)==4,'physical triangles only')
  for q in r.local_positions(p['attributes']['POSITION']):v.append([sum(m[row*4+k]*q[k] for k in range(3))+m[row*4+3] for row in range(3)])
 fail(v,'actual vertices')
 low=[min(x[k] for x in v) for k in range(3)];hi=[max(x[k] for x in v) for k in range(3)]
 coords=[low[0]+4.2,low[1]-4.2,low[2]+5.4,hi[0]+4.2,hi[1]-4.2,hi[2]+5.4]
 mm=[round(x*1000) for x in coords];fail(all(abs(x*1000-y)<=.01 for x,y in zip(coords,mm)),'raw measured integer-mm world witness');return mm
def walls(r):
 found={}
 for i,n in enumerate(r.nodes):
  u=n.get('extras',{})
  if 'mesh'in n and u.get('selectableType')=='wall':
   found.setdefault(u.get('selectableId'),[]).append(actual_box(r,i))
 fail(set(found)==set(EXPECTED_WALL_BOXES),'six exact authored walls')
 for id,rows in found.items():fail(sorted(rows)==sorted(EXPECTED_WALL_BOXES[id]),'source wall cell mismatch '+id)
 all_boxes=[(k,b) for k,v in found.items() for b in v]
 def inter(a,b):return math.prod(max(0,min(a[i+3],b[i+3])-max(a[i],b[i])) for i in range(3))
 fail(all(inter(a,b)==0 for i,(k,a) in enumerate(all_boxes) for _,b in all_boxes[i+1:]),'no positive wall volume overlap')
 return {k:sorted(v) for k,v in found.items()}
def fixture_nodes(r):
 out={}
 for i,n in enumerate(r.nodes):
  if n.get('name','').startswith('Imported_'):
   key=n.get('extras',{}).get('selectableId');fail(key and key not in out,'fixture id');out[key]=r.node(i)
 fail(len(out)==13,'fixture root count');return out
def opening_nodes(r):
 out={}
 for i,n in enumerate(r.nodes):
  u=n.get('extras',{})
  if u.get('selectableType')=='opening' and 'mesh'not in n:
   key=u.get('selectableId');fail(key and key not in out,'opening duplicate');out[key]=r.node(i)
 fail(set(out)=={'opening-atelier-entry','opening-atelier-stock','opening-atelier-left-glass','opening-atelier-right-glass'},'four exact opening groups');return out
def receipt_path(p,arm,sha_value=None):
 p=pathlib.Path(p);r=json.loads((p/'receipt.json').read_bytes());g=Raw(p/'offline-diagnostic.glb')
 if sha_value:fail(sha(g.data)==sha_value,'original B exact raw')
 fail(r['arm']==arm and r['output']['fileSha']==sha(g.data),'raw receipt linkage');return g,r
def run():
 fail(len(sys.argv)==4,'prior B, facility REF, facility ORD directories')
 a,ar=receipt_path(sys.argv[1],'B','c07742095ba1539a58b85712ef97e92606bb48203386c43e628712ff3eccc22b')
 fail(ar['terminal']=='OFFLINE_ATELIER_AUTHORED_REFERENCE_ARM_PASS_ONLY' and ar['nativeSha']=='c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17','prior B receipt')
 fail(sha(pathlib.Path(sys.argv[1],'receipt.json').read_bytes())=='c70960efd966a27e56f86a990a2e5f336d8105cad99349bdad400d7e1cd18a8c','exact prior receipt bytes')
 b,br=receipt_path(sys.argv[2],'REF');o,orr=receipt_path(sys.argv[3],'ORD')
 for r in (br,orr):
  fail(r['terminal']=='OFFLINE_ATELIER_FICTIONAL_FACILITY_RAW_ARM_PASS_ONLY' and r['nativeSha']=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0' and r['canonicalSha']=='e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','exact derivative source')
  fail(r['sourceInventory']['sha256']=='2cd36c503253f9c972d6848dde36e335e0e14e2eb15e246f3b52ebd73663dae0','exact1226 source')
 pa,pb,po=fixture_nodes(a),fixture_nodes(b),fixture_nodes(o);fail(pb==po,'ordinary and REF candidate all13 fixtures exact')
 key='fx-atelier-mirror';old=copy.deepcopy(pa.pop(key));new=copy.deepcopy(pb.pop(key));om=old['matrix'];nm=new['matrix']
 fail(len(om)==16 and len(nm)==16 and abs(om[12]-3.78)<1e-9 and abs(nm[12]-3.66)<1e-9 and abs(nm[12]-om[12]+.12)<1e-9,'mirror measured only requested X shift')
 om[12]=nm[12];fail(old==new,'mirror geometry, material, metadata, other transform exact');fail(pa==pb,'other12 native fixture subtrees exact')
 fail(a.floor()==b.floor(),'physical floor exact vs prior B')
 fail(opening_nodes(a)==opening_nodes(b),'all4 authored opening source subtrees unchanged including no passage leaf')
 box=walls(b)
 ceiling=[(i,n) for i,n in enumerate(b.nodes) if n.get('extras',{}).get('selectableType')=='ceiling' and 'mesh'in n]
 fail(len(ceiling)==1 and ceiling[0][1]['extras']['selectableId']=='ceiling-atelier-facility-fitout-reference','one physical registered ceiling identity')
 ci,cn=ceiling[0];cb=actual_box(b,ci);fail(cb==[0,2740,0,8400,2800,10800],'registered source ceiling exact FL and extent')
 mats=[b.j['materials'][p['material']] for p in b.j['meshes'][cn['mesh']]['primitives']]
 fail(len(mats)==1 and mats[0].get('extras',{}).get('materialDefinitionId')=='mat_ceiling_white' and mats[0].get('emissiveFactor',[0,0,0])==[0,0,0] and 'emissiveTexture' not in mats[0],'passive white material no auxiliary emission')
 fail(not any(k in n.get('extras',{}) for n in b.nodes for k in ['exteriorShellSolid','exteriorShellBaseboard','facadeShellCell','facadeShellCutIds','facadeAssemblyId','facadeDesign']),'REF no exterior shell generation')
 fail(not any(n.get('extras',{}).get('selectableType')=='ceiling' for n in o.nodes),'ordinary native existing ceiling-hidden setting preserved')
 fail(not orr.get('cgEvidence'),'ORD absent explicit option')
 report={'terminal':'ATELIER_FICTIONAL_FACILITY_RAW_COMPARISON_PASS_ONLY','priorRawSha':sha(a.data),'referenceRawSha':sha(b.data),'ordinaryRawSha':sha(o.data),'wallCellsMm':box,'registeredCeilingBoxMm':cb,'registeredCeilingPassiveEmission':0,'fixturesOther12Exact':True,'mirrorOnlyXDeltaMm':-120,'candidateReferenceOrdinaryFixtureSubtreesExact':True,'all4OpeningSubtreesExact':True,'physicalFloorExact':True,'explicitReferenceNoExteriorGeneration':True,'ordinaryLegacySeparate':True,'facilityUnknownsRetained':br['cgEvidence']['tenantAuthoredReference'],'scope':'fictional source and raw geometry reference only; no renderer, radiance, installation, ownership, actual corridor or walkthrough admission'}
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':run()
