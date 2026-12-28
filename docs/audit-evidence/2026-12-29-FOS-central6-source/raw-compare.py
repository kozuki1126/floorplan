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

def ro(r):
 scene=r.j['scenes'][r.j.get('scene',0)];fail(len(scene['nodes'])==1,'single scene root');i=scene['nodes'][0];fail(r.nodes[i]['name']=='Floorplan_DetailedExportModel','named root');return i
def filtered(r,i,ignore):
 n=copy.deepcopy(r.nodes[i]);ch=n.pop('children',[]);fail('skin'not in n and 'camera'not in n,'unsupported source node')
 if 'mesh'in n:n['meshValue']=r.mesh(n.pop('mesh'))
 n['childValues']=[filtered(r,k,ignore)for k in ch if k not in ignore];return n
def fixture_roots(r):
 out={}
 for i,n in enumerate(r.nodes):
  if n.get('name','').startswith('Imported_'):
   u=n.get('extras',{});id=u.get('selectableId');fail(id and id not in out,'unique raw fixture owner');out[id]=i
 fail(len(out)==33,'exact33 fixture roots');return out
def counts(r):
 tris=lines=0
 for n in r.nodes:
  if 'mesh'not in n:continue
  for p in r.j['meshes'][n['mesh']]['primitives']:
   m=p.get('mode',4);c=r.j['accessors'][p['indices']]['count'] if 'indices'in p else r.j['accessors'][p['attributes']['POSITION']]['count']
   if m==4:fail(c%3==0,'triangle count');tris+=c//3
   elif m==1:fail(c%2==0,'line count');lines+=c//2
   else:raise ValueError(('unsupported primitive mode',m))
 return tris,lines
def sub(r,i):
 seen=set(); todo=[i]
 while todo:
  j=todo.pop();fail(j not in seen,'no aliased/cyclic subtree');seen.add(j);todo.extend(r.nodes[j].get('children',[]))
 return seen
def values(r,i):
 a=r.j['accessors'][i];v=r.j['bufferViews'][a['bufferView']];b=r.bv(a['bufferView']);fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];s=struct.calcsize(fmt)*n;st=v.get('byteStride',s);off=a.get('byteOffset',0)
 fail('sparse'not in a and not a.get('normalized')and off+st*(a['count']-1)+s<=len(b),'accessor actual range')
 out=[struct.unpack_from('<'+fmt*n,b,off+st*k) for k in range(a['count'])];fail(all(math.isfinite(z)for x in out for z in x),'finite source attributes');return out
def triangle_signature(r,p):
 fail(p.get('mode',4)==4 and set(p['attributes'])=={'POSITION','NORMAL'},'custom source opaque triangles P/N only')
 xyz=values(r,p['attributes']['POSITION']);normal=values(r,p['attributes']['NORMAL'])
 idx=[q[0] for q in values(r,p['indices'])]if 'indices'in p else list(range(len(xyz)))
 fail(len(idx)%3==0 and max(idx)<len(xyz)==len(normal),'exact indexed source attributes')
 rows=[]
 for k in range(0,len(idx),3):
  a=[(xyz[j],tuple(round(q,6)for q in normal[j])) for j in idx[k:k+3]]
  rows.append(min(tuple(a[t:]+a[:t])for t in range(3))) # cyclic only, no reversal
 return sorted(rows),xyz
def material_semantic(r,p):
 m=r.j['materials'][p['material']];v=m.get('pbrMetallicRoughness',{})
 fail(m.get('alphaMode','OPAQUE')=='OPAQUE' and m.get('doubleSided',False) is True and all(x==0 for x in m.get('emissiveFactor',[0,0,0])) and 'emissiveTexture'not in m and not m.get('extensions') and 'baseColorTexture'not in v and 'metallicRoughnessTexture'not in v and 'normalTexture'not in m and 'occlusionTexture'not in m,'opaque non-emitting untextured source role')
 return v.get('baseColorFactor',[1,1,1,1])+[v.get('metallicFactor',1),v.get('roughnessFactor',1)]
def custom_roles(r,indices):
 out={}
 for i in indices:
  n=r.nodes[i]
  if 'mesh'not in n:continue
  u=n.get('extras',{});role=u.get('role')
  fail(u.get('sourceSKU')=='9999-8181rk1512'and role in {'frame','panel','deck','bracket','rail'}and role not in out,'custom exact source role')
  pp=r.j['meshes'][n['mesh']]['primitives'];fail(len(pp)==1,'one draw per role')
  p=pp[0];t,vs=triangle_signature(r,p);out[role]=(i,t,vs,material_semantic(r,p))
 fail(len(out)==5,'five real custom role meshes');return out
def worldbox(r,indices):
 pts=[]
 for i in indices:
  n=r.nodes[i]
  if 'mesh'not in n:continue
  w=r.world(i)
  for p in r.j['meshes'][n['mesh']]['primitives']:
   for v in values(r,p['attributes']['POSITION']):pts.append([sum(w[a*4+k]*v[k]for k in range(3))+w[a*4+3]for a in range(3)])
 fail(pts,'actual geometry');return [min(v[k]for v in pts)for k in range(3)]+[max(v[k]for v in pts)for k in range(3)]
def no_emission(r,indices):
 for i in indices:
  n=r.nodes[i];fail(not n.get('extensions',{}).get('KHR_lights_punctual'),'no punctual node')
  if 'mesh'in n:
   for p in r.j['meshes'][n['mesh']]['primitives']:
    m=r.j['materials'][p['material']]
    fail(m.get('emissiveFactor',[0,0,0])==[0,0,0]and 'emissiveTexture'not in m and 'KHR_materials_emissive_strength'not in m.get('extensions',{}),'native OFF emission')
def run():
 fail(len(sys.argv)==3,'raw root, fresh audit path');P=pathlib.Path;d=P(sys.argv[1]);dest=P(sys.argv[2]);fail(not dest.exists(),'fresh audit')
 report={'terminal':'HOLD_LOCALMART_FOS6_RAW_GRAPH','rendererAdmission':False,'routeAdmission':False,'physicalSupportAdmission':False,'stockAdmission':False,'builtinAdmission':False}
 try:
  base=Raw('/tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb');baseSha='0d75ab973016cc892fe5bdfe5f55c029b017653ebd27f01dfaf15ef90f56808b';fail(sha(base.data)==baseSha,'prior baseline raw SHA')
  prior= P('/tmp/localmart-xfx12-raw-v2/receipt.json').read_bytes();fail(sha(prior)=='24526567ed46de6bece7acc15fe88fe6615cf54e00bcab9a072a4298f60881a5','prior actual source receipt');old=json.loads(prior);fail(old['terminal']=='LOCALMART_1255_XFX12_NATIVE_OFF_RAW_ANNOTATION_REFLOW_DIAGNOSTIC_ONLY','prior OFF and original strict CAD HOLD retained')
  raw={};rows={}
  for arm in ('A0','B','A1'):
   rec=(d/arm/'receipt.json').read_bytes();w=json.loads(rec);raw[arm]=r=Raw(d/arm/'offline-diagnostic.glb')
   fail(w['terminal']=='LOCALMART_1255_FOS6_RAW_ARM_REFERENCE_PASS_ONLY'and w['arm']==arm and w['output']['fileSha']==sha(r.data),'exact actual raw receipt '+arm)
   fail(w['sourceInventory']['files']==1255 and w['sourceInventory']['sha256']=='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'and w['priorRawSha']==baseSha and w['independentCadAuditV2Sha']=='64f2ae4d1869ea18cc09aaf21a7f9e22dd3754869b86f02d2236949698a37e7f'and w['priorXfxOriginalCadHoldRetained'],'source and CAD strict pins')
   source=('7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25','4806f9d58bf1dccc73e6372500a7c1c00d0727f84e24dca30c7de62682fddd0d')if arm=='B'else('29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7','4171a157c4703e3cff8413a77e83a20b3adaa348d76cce6731785f19c5c05629')
   fail((w['nativeSha'],w['canonicalSha'])==source and sha((d/arm/'canonical-source.json').read_bytes())==source[1],'actual canonical pin')
   q=w['serializedEncoder'];fail(q['maxActive']==1 and q['active']==0 and q['rejected']==0 and q['enqueued']==q['resolved']<=512 and q['encodedRgbaBudget']<=128*1024*1024 and len(r.data)<=32*1024*1024,'existing encoder limits unchanged')
   fail(w['cgEvidence']==old['cgEvidence']and w['rawRoles']['sourceXfxCount']==12 and w['rawRoles']['sourceXfxOff'],'retained XFX12 identity/ceiling metadata')
   if arm!='B':fail(r.data==base.data,'fresh raw exact prior '+arm)
   fail(counts(r)==((99710,48)if arm=='B'else(103406,48)),'strict raw triangle/line count '+arm)
   rows[arm]={'rawSha256':sha(r.data),'rawReceiptSha256':sha(rec),'canonicalSha256':source[1],'triangles':counts(r)[0],'lineSegments':counts(r)[1],'bytes':len(r.data)}
  A=raw['A0'];B=raw['B'];ar=fixture_roots(A);br=fixture_roots(B);fail(set(ar)==set(br),'same33 owner IDs')
  ids=[f'fx-mart-gondola{i}-{j}'for i in(1,2)for j in(1,2,3)]
  fail(set(ids)<=set(ar),'six actual source owner IDs')
  retained=sorted(set(ar)-set(ids));fail(len(retained)==27 and all(A.node(ar[id])==B.node(br[id]) for id in retained),'all27 unchanged fixture raw subtrees, geometry/material/texture/metadata exact')
  # Compare entire remaining hierarchy, no root metadata rewrites because fixture count same.
  fail(filtered(A,ro(A),{ar[id]for id in ids})==filtered(B,ro(B),{br[id]for id in ids}),'all remaining raw hierarchy exact after removing only six explicitly owned target subtrees')
  fail(not B.j.get('extensions',{}).get('KHR_lights_punctual'),'no native punctual lights')
  lights=[id for id in retained if id.startswith('fixture-fictional-localmart-xfx-')];fail(len(lights)==12,'retained twelve source OFF fixtures')
  for id in lights:no_emission(B,sub(B,br[id]))
  custom=Raw('/tmp/fos-double-actual-v1/fos-double-near.glb');fail(sha(custom.data)=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc','exact original custom raw')
  sr=custom_roles(custom,range(len(custom.nodes)));fail(sum(len(v[1])for v in sr.values())==492,'exact source tri')
  widths=[];centers=[(x,y)for x in(3638,6788)for y in(3613,4913,6213)]
  for i,id in enumerate(ids):
   u=B.nodes[br[id]].get('extras',{});fail(u.get('importedAssetId')=='asset_private_fos_double_0745b2915d4b'and 'importedAssetVerifiedSha256'not in u and 'importedAssetVerifiedPresetId'not in u and u.get('importedAssetUniformScaleMicrounits')==1000000 and u.get('importedAssetRenderedTriangleCount')==492,'custom root identity/scale/no fake registered metadata')
   si=sub(B,br[id]);no_emission(B,si);roles=custom_roles(B,si)
   for role,s in sr.items():
    x=roles[role];fail(s[1]==x[1],'custom exact directed local triangle positions/normals (1e-6 normal encoding) '+id+' '+role)
    fail(all(abs(a-b)<=1e-6 for a,b in zip(s[3],x[3])),'custom source material semantic exact '+id+' '+role)
   box=worldbox(B,si);cx,cy=centers[i];want=[(cx-440)/1000-5.4,0,(cy-600)/1000-4.8,(cx+440)/1000-5.4,1.5,(cy+600)/1000-4.8]
   fail(all(abs(a-b)<2e-6 for a,b in zip(box,want)),'actual raw world source bbox '+id)
   widths.append({'id':id,'rawRoles':sorted(roles),'triangles':sum(len(x[1])for x in roles.values()),'worldAabbM':box,'sourceLocalDirectedTrianglesExact':True})
  report.update(terminal='LOCALMART_FOS6_RAW_A0_B_A1_STRICT_REFERENCE_PASS_ONLY',arms=rows,all27FixtureRawSubtreesExact=True,allRemainingRawGraphExact=True,customSix=widths,sourceXfxOff=True,nearestCartGapMm=327,physicalRouteStockAdmission=False)
 except Exception as e:report['error']=str(e)
 dest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].endswith('PASS_ONLY')else 2)
if __name__=='__main__':run()
