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


def root(r):
 scene=r.j['scenes'][r.j.get('scene',0)];fail(len(scene['nodes'])==1,'sole scene root');i=scene['nodes'][0];fail(r.nodes[i]['name']=='Floorplan_DetailedExportModel','named detailed root');return i
def ceiling(r):
 return [(i,n)for i,n in enumerate(r.nodes)if n.get('extras',{}).get('selectableType')=='ceiling']
def triangles(r):
 out=0
 for n in r.nodes:
  if 'mesh'in n:
   for p in r.j['meshes'][n['mesh']]['primitives']:
    if p.get('mode',4)!=4:continue
    count=r.j['accessors'][p['indices']]['count'] if 'indices'in p else r.j['accessors'][p['attributes']['POSITION']]['count'];fail(count%3==0,'triangle count');out+=count//3
 return out
def node_filtered(r,i,ignored):
 n=copy.deepcopy(r.nodes[i]);ch=n.pop('children',[]);fail('skin'not in n and 'camera'not in n,'unsupported geometry')
 if 'mesh'in n:n['meshValue']=r.mesh(n.pop('mesh'))
 n['childValues']=[node_filtered(r,k,ignored)for k in ch if k not in ignored];return n
def fixture_roots(r):
 out={n.get('extras',{}).get('selectableId'):r.node(i)for i,n in enumerate(r.nodes)if n.get('name','').startswith('Imported_')}
 fail(len(out)==21 and None not in out,'exact21 fixture roots');return out
def opening_roots(r):
 out={n.get('extras',{}).get('selectableId'):r.node(i)for i,n in enumerate(r.nodes)if n.get('extras',{}).get('selectableType')=='opening' and 'mesh'not in n}
 fail(set(out)=={'opening-mart-entry','opening-mart-glass-left','opening-mart-glass-right','opening-mart-receiving','opening-mart-stock'},'exact five raw opening subtrees');return out


def run():
 fail(len(sys.argv)==2,'actual XFX raw folder');p=pathlib.Path(sys.argv[1]);r=(p/'receipt.json').read_bytes();w=json.loads(r);b=Raw(p/'offline-diagnostic.glb')
 a=Raw('/tmp/offline-cg-result-localmart-ceil1-1255-b/worker/offline-diagnostic.glb')
 fail(sha(a.data)=='f6bf8cddde747d8de7af071253bf454c702316c63cf562915e715fd5e7d97dbf' and w['terminal']=='LOCALMART_1255_XFX12_NATIVE_OFF_RAW_ANNOTATION_REFLOW_DIAGNOSTIC_ONLY'and w['output']['fileSha']==sha(b.data),'actual retained CEIL1 source plus XFX native OFF')
 fail(w['nativeSha']=='29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7'and w['canonicalSha']=='4171a157c4703e3cff8413a77e83a20b3adaa348d76cce6731785f19c5c05629'and w['sourceInventory']['files']==1255 and w['sourceInventory']['sha256']=='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','actual current source pin')
 fail(sha((p/'canonical-source.json').read_bytes())==w['canonicalSha'],'actual canonical bytes')
 scope=w['annotationRefLowDiagnostic'];fail(scope['sha']=='f72f7b91724b509a1302be55623d0a27d9eac82754c6371aa66b51a9a4f6e1c9'and scope['originalStrictCadHoldRetained'] and scope['physicalSourceEntitiesExact'] and scope['visualRasterLegibilityUnverified'] and scope['changedZoneLabelGroups']==[1,2,3,5],'separate explicit reflow diagnostic and permanent strict HOLD')
 baseR=pathlib.Path('/tmp/offline-cg-result-localmart-ceil1-1255-b/worker/receipt.json').read_bytes();fail(sha(baseR)=='266d46b6ccdaa2be3d9c978fda94efab0fce87d67520b9d973e498427f60de4e','prior actual receipt');q=json.loads(baseR)
 old={x['id']:x for x in q['fixtureRows']};cur={x['id']:x for x in w['fixtureRows']};new=set(cur)-set(old)
 fail(len(new)==12 and len(cur)==33 and all(x.startswith('fixture-fictional-localmart-xfx-') for x in new) and all(cur[k]==v for k,v in old.items()),'old21 exact +12 source fixture rows')
 fail(len(w['assetRoster'])==11 and all(a in w['assetRoster']for a in q['assetRoster']),'old10 exact assets +1')
 ar={n.get('extras',{}).get('selectableId'):a.node(i)for i,n in enumerate(a.nodes)if n.get('name','').startswith('Imported_')}
 br={n.get('extras',{}).get('selectableId'):b.node(i)for i,n in enumerate(b.nodes)if n.get('name','').startswith('Imported_')}
 fail(set(ar)==set(old)and set(br)==set(cur) and all(ar[k]==br[k]for k in ar),'all21 original raw fixture subtrees geometry/material/metadata exact')
 lamp={i for i,n in enumerate(b.nodes)if n.get('name','').startswith('Imported_')and n.get('extras',{}).get('selectableId')in new};fail(len(lamp)==12,'new12 source root identities')
 ar0=node_filtered(a,root(a),set());br0=node_filtered(b,root(b),lamp)
 fail(ar0['extras']['importedFixtureCount']==21 and br0['extras']['importedFixtureCount']==33,'root count exact +12');br0['extras']['importedFixtureCount']=21
 fail(ar0==br0,'entire remaining source root graph geometry/UV/material/texture/identities exact; no arbitrary remapping')
 fail(triangles(a)==86702 and triangles(b)==103406,'exact +16704 =12×1392 triangles')
 # Verify line count and OFF nature independent of source's reported counts; no native punctual lights.
 fail(not b.j.get('extensions',{}).get('KHR_lights_punctual'),'no native punctual lights')
 def sub(i):
  n=b.nodes[i];fail(not n.get('extensions',{}).get('KHR_lights_punctual'),'no punctual child')
  count=0
  if 'mesh'in n:
   for p in b.j['meshes'][n['mesh']]['primitives']:
    fail(p.get('mode',4)==4,'OFF source triangles only');m=b.j['materials'][p['material']]
    fail(m.get('emissiveFactor',[0,0,0])==[0,0,0]and 'emissiveTexture'not in m and 'KHR_materials_emissive_strength'not in m.get('extensions',{}),'OFF material no hidden emission')
    count+=b.j['accessors'][p['indices']]['count']//3
  return count+sum(sub(k)for k in n.get('children',[]))
 for i in lamp:fail(sub(i)==1392,'one actual source light triangle count')
 print(json.dumps({'terminal':'LOCALMART_1255_XFX12_OFF_RAW_GRAPH_EXACT_PASS_ONLY','sourceRawSha':sha(b.data),'sourceNativeSha':w['nativeSha'],'canonicalSha':w['canonicalSha'],'sourceRawReceiptSha':sha(r),'priorCEIL1RawSha':sha(a.data),'physicalTriangles':103406,'sourceFixtureCount':33,'oldFixtureSubtreesExact21':True,'oldNonLightGraphExact':True,'sourceXfxCount':12,'sourceXfxIds':sorted(new),'sourceXfxTriangles':16704,'sourceXfxOff':True,'originalStrictCADHoldRetained':True,'annotationReflowDiagnosticSHA':scope['sha'],'visualRasterLegibilityUnverified':True,'sourceFixtureRows':w['fixtureRows'],'rendererAdmission':False,'electricalLuxInstallationAdmission':False},ensure_ascii=False,indent=2))
if __name__=='__main__':run()
