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

SOURCE_SHA='90cf01fae55280367dec556425183478cda26e2c31b29480014e2116b6127bf6'
A_NATIVE='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
B_NATIVE='ae5564a9bbc851220c07d8283f5c2d4a3c373b31be3bf3296df51cfe1d61228b'
A_CANON='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068'
B_CANON='67751bb41609b5eb9cbfdc49073a02ec4ee058652303b477b7885fb84701655f'
OLD_RAW='5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b'
CEIL='ceiling-mart-fitout-reference-ceil1'
def read_arm(p,arm):
 p=pathlib.Path(p);s=json.loads((p/'supervisor.json').read_bytes());raw=(p/'worker'/'receipt.json').read_bytes();w=json.loads(raw);g=Raw(p/'worker'/'offline-diagnostic.glb');b=arm=='B'
 manifest=(p/'manifest.json').read_bytes();man=json.loads(manifest);fail(s['manifestSha']==sha(manifest)and w['manifestSha']==sha(manifest),'exact manifest witness '+arm)
 if arm=='A0':fail(sha((p/'supervisor.json').read_bytes())=='2d1fd2270279b19c90fc37489086e60fe6e0c9700272caffd74499a5d6750c16' and sha(raw)=='47043777c1da37f8676ea7de8b2746bbca59fbb7da8fc862495f48e0a3566992' and sha(manifest)=='3abafd6f8e97d277956376cd31d17b1eaff27b85de33954667386bf886fb8c55','reuse actual current V2 A0 exact')
 else:fail(man['workerSha']=='06ede6001f54ec20d54452faccc6952440eea7b481aa87061590beb0ce0823ee'and man['configSha']=='4d956d8c54ab1238f55ef6a46671651fa8768333d592953e3549826f56c0b917'and w['originalEmissionHoldSha']=='e0ce4202a9c515e596f7758f3c159b0e205f83df61a3a05bec20ddc4d44f7ab2','fresh V3 B/A1 and original B HOLD pinned')
 fail(s['terminal']=='LOCALMART_CEIL1_SUPERVISOR_RAW_ARM_ONLY' and s['arm']==arm and s['workerReceiptSha']==sha(raw) and s['rawObserved']['sha256']==sha(g.data) and s['rawObserved']['bytes']==len(g.data),'supervisor/worker raw lineage '+arm)
 fail(w['terminal']=='LOCALMART_CEIL1_RAW_ARM_REFERENCE_ONLY_NOT_ADMITTED'and w['arm']==arm and w['nativeSha']==(B_NATIVE if b else A_NATIVE)and w['canonicalSha']==(B_CANON if b else A_CANON)and w['nativeInverseExact'] and w['sourceInventory']['sha256']==SOURCE_SHA and w['sourceInventory']['files']==1227 and w['prepSha']=='cf709c7ff451030f234c3fa53a44012d9c3cdfd076ae1743bca640d0fc411732' and w['phase0ReceiptSha']=='217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34','exact source/parsed inverse/old phase0 pin '+arm)
 fail(all(s[k] is False and w[k] is False for k in ('rendererAdmission','videoAdmission','packageAdmission'))and len(w['fixtureRows'])==21 and len(w['assetRoster'])==10 and sum(x['triangleCount']for x in w['fixtureRows'])==46066 and len(w['rawRoles']['openingGroups'])==5 and not w['rawRoles']['proxyNodes'] and w['output']['fileSha']==sha(g.data),'exact source roles and no admission '+arm)
 enc=w['serializedEncoder'];fail(enc['maxActive']==1 and enc['active']==0 and enc['rejected']==0 and enc['resolved']==enc['enqueued']==w['output']['imageCount'],'exact actual encoder '+arm)
 return g,w,s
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
def facade_identity_lineage(ra,rb):
 # exact direct derivative native identities and one unchanged level; source stableId algorithm (UTF16 JS chars)
 def b36(n):
  chars='0123456789abcdefghijklmnopqrstuvwxyz';out=''
  while n:out=chars[n%36]+out;n//=36
  return out.rjust(7,'0')
 def design(pid):
  value=pid+'|level_ground';first=0x811c9dc5;second=0x9e3779b9
  for i,c in enumerate(value):
   first=((first^ord(c))*0x01000193)&0xffffffff
   second=((second^(ord(c)+i))*0x85ebca6b)&0xffffffff
  return 'facade-design-'+b36(first)+b36(second)
 old,new=design('fiction-localmart'),design('fiction-localmart-ceil1-reference-v1')
 fail((old,new)==('facade-design-10ewbrv12ceots','facade-design-05wh6ve1yxfa34'),'source exact stableId')
 rows=[]
 def walk(a,b,p):
  fail(type(a)==type(b),'exact type '+p)
  if isinstance(a,dict):
   fail(a.keys()==b.keys(),'exact keys '+p)
   for k in a:
    if a[k]==b[k]:continue
    if k in ('facadeDesignId','facadeAssemblyId','facadeElementId') and p.endswith('/extras'):
     x,y=a[k],b[k]
     if k=='facadeDesignId':fail((x,y)==(old,new),'exact design id '+p)
     elif k=='facadeAssemblyId':fail((x,y)==('facade-assembly:'+old+':base','facade-assembly:'+new+':base'),'exact assembly id '+p)
     else:
      suffixes=[':entrance-portal:opening-mart-entry:left-vertical-frame',':entrance-portal:opening-mart-entry:right-vertical-frame',':entrance-portal:opening-mart-entry:header']
      fail(any((x,y)==(old+s,new+s) for s in suffixes),'exact authored portal element semantic suffix '+p+' '+str((x,y)))
     rows.append(dict(path=p+'/'+k,old=x,new=y));b[k]=x
    else:walk(a[k],b[k],p+'/'+k)
  elif isinstance(a,list):
   fail(len(a)==len(b),'exact list length '+p)
   for i,(x,y) in enumerate(zip(a,b)):
    if x!=y:walk(x,y,p+'/'+str(i))
  else:fail(a==b,'unexpected nonidentity difference '+p)
 walk(ra,rb,'')
 fail(len(rows)==1169 and {k:sum(r['path'].endswith('/'+k)for r in rows)for k in ('facadeDesignId','facadeAssemblyId','facadeElementId')}=={'facadeDesignId':587,'facadeAssemblyId':579,'facadeElementId':3} and len(set(r['path']for r in rows))==1169,'all 1169 exact identity witnesses')
 fail(ra==rb,'exact normalized full graph')
 return rows
def run():
 fail(len(sys.argv)==7,'A0 B-passive A1 and original B-active-HOLD output directories');a,aw,aa=read_arm(sys.argv[1],'A0');b,bw,bb=read_arm(sys.argv[2],'B');z,zw,zz=read_arm(sys.argv[3],'A1')
 nativeA=pathlib.Path(sys.argv[5]).read_bytes();nativeB=pathlib.Path(sys.argv[6]).read_bytes();fail(sha(nativeA)==A_NATIVE and sha(nativeB)==B_NATIVE,'exact native identity files');na,nb=json.loads(nativeA),json.loads(nativeB);fail(na['project']['id']=='fiction-localmart' and nb['project']['id']=='fiction-localmart-ceil1-reference-v1' and [l['id'] for l in na['levels']]==[l['id'] for l in nb['levels']]==['level_ground'],'exact source project/level identities');
 holdp=pathlib.Path(sys.argv[4]);holdw=(holdp/'worker'/'receipt.json').read_bytes();hold=json.loads(holdw);holds=(holdp/'supervisor.json').read_bytes();active=Raw(holdp/'worker'/'offline-diagnostic.glb');fail(sha(holdw)=='e0ce4202a9c515e596f7758f3c159b0e205f83df61a3a05bec20ddc4d44f7ab2' and sha(holds)=='bb97e71f333514aabe0b4698e5e2bbc281a1a0f5be1b614ce1817e4a92253ffe' and sha(active.data)=='8d7e2e1789d2fd2a9f4b352ba21bd4c09f1db88b25bd15248addc02d9ea15d46' and hold['terminal']=='HOLD'and hold['error']=='Error: passive white no emission'and hold['nativeSha']==B_NATIVE,'exact initial true emitted-ceiling HOLD retained')
 fail(a.data==z.data and sha(a.data)==OLD_RAW,'fresh current A0/A1 same historical raw exact bytes')
 fail(aw['fixtureRows']==bw['fixtureRows']==zw['fixtureRows'] and aw['assetRoster']==bw['assetRoster']==zw['assetRoster'],'exact pre-staging actual fixture roster and geometry')
 fail(fixture_roots(a)==fixture_roots(b),'all21 raw fixture geometry/material/meta exact');fail(opening_roots(a)==opening_roots(b),'all five raw opening subtrees exact')
 def walls(r):
  return {i:n for i,n in enumerate(r.nodes) if n.get('extras',{}).get('selectableType')=='wall'}
 fail(len(walls(a))==len(walls(b))==10 and sorted(n['extras']['selectableId'] for n in walls(a).values())==sorted(n['extras']['selectableId'] for n in walls(b).values())==['wall-mart-back']+['wall-mart-front']*3+['wall-mart-stock-front']*4+['wall-mart-stock-side']*2,'exact authored wall IDs and multiplicity')
 entry=opening_roots(b)['opening-mart-entry'];leaf=[q.get('extras',{})for q in entry['childValues'] if q.get('extras',{}).get('openingDoorLeaf') is True];fail(sorted(x['leafIndex']for x in leaf)==[0,1]and all(x['sliding'] is True for x in leaf),'source closed static sliding leaves unchanged')
 fail(not ceiling(a)and not ceiling(z),'original no authored ceiling')
 cc=ceiling(b);fail(len(cc)==1,'single new physical source ceiling node');ci,cn=cc[0];fail(cn['extras']['selectableId']==CEIL and 'mesh'in cn and not cn.get('children'),'ceiling source leaf')
 fail(len(b.nodes)==len(a.nodes)+1 and len(b.j['meshes'])==len(a.j['meshes'])+1 and triangles(b)==triangles(a)+12,'exact 1 node/mesh and12 triangles added')
 fail(b.j.get('asset')==a.j.get('asset') and set(b.j.get('extensionsUsed',[]))==set(a.j.get('extensionsUsed',[])),'raw asset metadata/extension families exact')
 fail(len(b.parent)==len(b.nodes)-1 and len(a.parent)==len(a.nodes)-1 and root(b)not in b.parent and root(a)not in a.parent,'all source nodes one rooted scene')
 ra=node_filtered(a,root(a),set());rb=node_filtered(b,root(b),{ci})
 am=ra['extras'];bm=rb['extras'];fail(am['projectName']=='LOCAL MART 10.8 ／ 架空路面コンビニ' and bm['projectName']=='LOCAL MART 10.8 ／ 架空路面コンビニ・CEIL1天井参考','declared independent project display identity')
 fail(am['cgExport']['registeredCeilingIds']==[] and am['cgExport']['includedCeilingIds']==[] and bm['cgExport']['registeredCeilingIds']==[CEIL]and bm['cgExport']['includedCeilingIds']==[CEIL],'exact declared passive ceiling policy delta')
 passive={'policy':'passive-registered-white','changedCeilingIds':[CEIL],'untouchedCeilingIds':[]};fail('passiveCeiling' not in am['cgExport'] and bm['cgExport'].pop('passiveCeiling')==passive,'exact B-only passive CG source metadata delta');bm['projectName']=am['projectName'];bm['cgExport']['registeredCeilingIds']=[];bm['cgExport']['includedCeilingIds']=[]
 witnesses=facade_identity_lineage(ra,rb)
 fail(ra==rb,'strict entire non-ceiling source root graph after source-derived identity bijection')
 ps=b.j['meshes'][cn['mesh']]['primitives'];fail(len(ps)==1 and ps[0].get('mode',4)==4 and b.j['accessors'][ps[0]['indices']]['count']==36,'ceiling only12 indexed tris');m=b.j['materials'][ps[0]['material']];fail(m.get('extras',{}).get('materialDefinitionId')=='mat_ceiling_white' and m.get('emissiveFactor',[0,0,0])==[0,0,0]and 'emissiveTexture'not in m,'source passive no emission')
 act=ceiling(active);fail(len(act)==1 and act[0][1]['extras']['selectableId']==CEIL,'initial active ceiling identity');ai,an=act[0];ap=active.j['meshes'][an['mesh']]['primitives'];fail(len(ap)==1,'initial active one material');oldmat=active.j['materials'][ap[0]['material']];oldem=oldmat.get('emissiveFactor');fail(oldem==[0.6583748172725346,0.5972017883558645,0.4969329950515914]and 'emissiveTexture' not in oldmat,'exact observed nonzero prior auxiliary emission, no waiver')
 ar=node_filtered(active,root(active),set());pr=node_filtered(b,root(b),set());fail('passiveCeiling' not in ar['extras']['cgExport']and pr['extras']['cgExport'].pop('passiveCeiling')==passive,'active/passive only expected root evidence');
 def target(n):
  if n.get('extras',{}).get('selectableId')==CEIL and 'meshValue'in n:return [n]
  return [v for ch in n.get('childValues',[])for v in target(ch)]
 av,pv=target(ar),target(pr);fail(len(av)==len(pv)==1,'exact target material owners');am0=av[0]['meshValue']['primitives'][0]['material'];pm0=pv[0]['meshValue']['primitives'][0]['material'];fail(am0.pop('emissiveFactor')==oldem and pm0.pop('emissiveFactor',[0,0,0])==[0,0,0],'only expected material emission removed');fail(ar==pr,'entire initial active B to passive B graph exact apart from explicit root policy and target auxiliary emission')
 T=b.world(ci);vv=[]
 for p in ps:
  for q in b.local_positions(p['attributes']['POSITION']):vv.append([sum(T[row*4+k]*q[k] for k in range(3))+T[row*4+3]for row in range(3)])
 lo=[min(q[k]for q in vv)for k in range(3)];hi=[max(q[k]for q in vv)for k in range(3)];vmm=[(lo[0]+5.4)*1000,lo[1]*1000,(lo[2]+4.8)*1000,(hi[0]+5.4)*1000,hi[1]*1000,(hi[2]+4.8)*1000]
 fail(all(abs(x-y)<=.01 for x,y in zip(vmm,[0,2640,0,10800,2700,9600])),'ceiling exact world geometry to 0.01mm')
 print(json.dumps(dict(terminal='LOCALMART_CEIL1_RAW_A0_B_A1_SOURCE_REFERENCE_PASS_ONLY',scope='Independent fictional registered ceiling raw CG-only, no renderer/design adoption/installation/stock/site admission',rendererAdmission=False,designAdmission=False,videoAdmission=False,packageAdmission=False,priorRawExact=True,A0A1ByteExact=True,originalActiveEmissionHOLDRetained=True,activeToPassiveOnlyMaterialEmissionAndRootEvidenceExact=True,sourceInventory=SOURCE_SHA,arms={k:{'rawSha':sha(r.data),'nativeSha':w['nativeSha'],'canonicalSha':w['canonicalSha']}for k,r,w in [('A0',a,aw),('B',b,bw),('A1',z,zw)]},nonCeilingRootGraphExactAfterSourceDerivedFacadeIdentityBijection=True,facadeIdentityWitnesses=witnesses,fixtureSubtreesExact21=True,openingSubtreesExact5=True,closedEntryLeavesExact2=True,authoredWallNodeIdsExact10=True,originalV3GraphHOLDRetained=True,ceiling={'id':CEIL,'triangleDelta':12,'boundsMm':vmm,'areaM2':103.68,'passiveEmission':0},totalTriangles={'A0':triangles(a),'B':triangles(b),'A1':triangles(z)},ordinaryAbsentOptionActual='not run in this scope; native view layer off source preserved'),indent=2,ensure_ascii=False))
if __name__=='__main__':run()
