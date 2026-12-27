#!/usr/bin/env python3
"""Exact frozen W1 ordinary vs W5 historical direct-CG RAW lineage. No renderer."""
import argparse,hashlib,json,math,struct,zipfile,io
from pathlib import Path
W1='b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a'
W5='6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87'
NATIVE='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
SIDECAR='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
RAW='ee4bc13ae9d6b50a60a7fb0672c6869b7431007a33883d04d02ada3246f6d975'
W5REPORT='35cd1fdce7f9d9287f0f662883019608368745c6351ae584f030296f98684700'
PACKAGE='e7b6de56cfe07299eb6b89aa2671060fa2fcc147e363bc48767b80e56d4979cb'
EMBEDDED='81b5c57220932f88cff7e5443f7ed85b1455da98652eeac1ce1b9560520f17c5'
DOOR='opening-fictional-cafe-morning-light-entry'
def H(b):return hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise ValueError(msg)
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'input SHA mismatch: '+p.name);return b
def glb(raw):
 need(len(raw)>=28 and struct.unpack_from('<3I',raw)==(0x46546c67,2,len(raw)),'GLB header')
 n,k=struct.unpack_from('<2I',raw,12);m,bk=struct.unpack_from('<2I',raw,20+n)
 need(n%4==0 and m%4==0 and (k,bk)==(0x4e4f534a,0x004e4942) and 28+n+m==len(raw),'GLB chunks')
 return json.loads(raw[20:20+n]),memoryview(raw)[28+n:],H(raw[20:20+n]),H(raw[28+n:])
def matmul(a,b):return [[sum(a[i][k]*b[k][j]for k in range(4))for j in range(4)]for i in range(4)]
I=[[int(i==j)for j in range(4)]for i in range(4)]
def local(n):
 if 'matrix'in n:
  need(not any(k in n for k in ('translation','rotation','scale'))and len(n['matrix'])==16,'matrix profile')
  return [[n['matrix'][j*4+i]for j in range(4)]for i in range(4)]
 x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0])
 need(abs(x*x+y*y+z*z+w*w-1)<1e-5,'rotation norm')
 return [[(1-2*(y*y+z*z))*sx,2*(x*y-z*w)*sy,2*(x*z+y*w)*sz,tx],[2*(x*y+z*w)*sx,(1-2*(x*x+z*z))*sy,2*(y*z-x*w)*sz,ty],[2*(x*z-y*w)*sx,2*(y*z+x*w)*sy,(1-2*(x*x+y*y))*sz,tz],[0,0,0,1]]
def world(m,p):return [sum(m[i][k]*v for k,v in enumerate([*p,1]))for i in range(3)]
class Model:
 def __init__(self,raw,doc,cg):
  self.j,self.bin,self.jsonsha,self.binsha=glb(raw);self.nodes=self.j['nodes'];self.meshes=self.j['meshes'];self.acc=self.j['accessors'];self.views=self.j['bufferViews'];self.cache={};self.meshcache={};self.seen=set();self.rows=[];self.removed=[];self.leaves=[];self.triangles=0;self.filteredTriangles=0
  scene=self.j['scenes'][self.j.get('scene',0)];need(len(scene['nodes'])==1,'scene root count');self.root=scene['nodes'][0]
  root=self.nodes[self.root];ex=root['extras'];need(root['name']=='Floorplan_DetailedExportModel'and ex['units']=='meters'and ex['exportQuality']=='detailed'and ex['viewportIndependent']is True and ex['projectName']==doc['project']['name']and ex['storeType']==doc['project']['storeType']and ex['importedFixtureCount']==30,'raw source root')
  need(('cgExport'in ex)==cg,'raw policy')
  self.walk(self.root,I,(),None,None)
  need(len(self.seen)==len(self.nodes),'unreachable nodes')
  self.openings=sorted({n['extras']['selectableId']for n in self.nodes if n.get('extras',{}).get('selectableType')=='opening'})
  self.fixtures=sorted({n['extras']['selectableId']for n in self.nodes if n.get('extras',{}).get('importedAssetVerifiedSha256')})
  self.levels=[n['extras']for n in self.nodes if n.get('name','').startswith('Level_Model_')]
  need(self.openings==sorted(o['id']for o in doc['openings'])and self.fixtures==sorted(f['id']for f in doc['fixtures'])and self.levels==[{'levelId':l['id'],'levelElevation':l['elevation']}for l in doc['levels']],'source roster')
  need(len(self.leaves)==2 and [x['leafIndex']for x in self.leaves]==[0,1]and all(x['openingId']==DOOR for x in self.leaves),'closed leaf roster')
 def accessor(self,i):
  if i in self.cache:return self.cache[i]
  a=self.acc[i];need('sparse'not in a and a['type']in ('SCALAR','VEC2','VEC3','VEC4')and a['componentType']in (5120,5121,5122,5123,5125,5126),'accessor profile')
  sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};dims={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
  v=self.views[a['bufferView']];need(v.get('buffer')==0,'buffer index');size=sizes[a['componentType']]*dims[a['type']];stride=v.get('byteStride',size)
  off=v.get('byteOffset',0)+a.get('byteOffset',0);count=a['count'];need(count>0 and off+(count-1)*stride+size<=v.get('byteOffset',0)+v['byteLength']<=len(self.bin)and stride>=size,'accessor bounds')
  if stride==size:payload=bytes(self.bin[off:off+count*size])
  else:payload=b''.join(bytes(self.bin[off+n*stride:off+n*stride+size])for n in range(count))
  sig={'meta':{k:v for k,v in a.items()if k not in ('bufferView','byteOffset')},'dataSHA':H(payload),'bytes':len(payload)}
  self.cache[i]=(sig,payload);return sig,payload
 def mesh(self,i):
  if i in self.meshcache:return self.meshcache[i]
  mesh=self.meshes[i];prims=[];n=0
  for p in mesh['primitives']:
   need(p.get('mode',4)==4 and 'POSITION'in p['attributes']and 'targets'not in p,'mesh primitive')
   count=self.acc[p['indices']]['count']if 'indices'in p else self.acc[p['attributes']['POSITION']]['count'];need(count%3==0,'triangle count')
   n+=count//3;prims.append({'mode':4,'attributes':{k:self.accessor(v)[0]for k,v in p['attributes'].items()},'indices':self.accessor(p['indices'])[0]if 'indices'in p else None})
  result={'name':mesh.get('name'),'primitives':prims,'triangles':n}
  self.meshcache[i]=result;return result
 def bbox(self,node,m):
  points=[]
  for p in self.meshes[node['mesh']]['primitives']:
   i=p['attributes']['POSITION'];a=self.acc[i];need(a['componentType']==5126 and a['type']=='VEC3','leaf position accessors')
   _,b=self.accessor(i);points.extend(world(m,v)for v in struct.iter_unpack('<3f',b))
  return [[min(p[i]for p in points)for i in range(3)],[max(p[i]for p in points)for i in range(3)]]
 def walk(self,i,parent,path,opening,fixture):
  need(i not in self.seen and 0<=i<len(self.nodes),'node graph');self.seen.add(i);n=self.nodes[i];ex=n.get('extras',{});m=matmul(parent,local(n))
  typ=ex.get('selectableType')
  if typ=='opening':opening=ex['selectableId']
  if typ=='fixture':fixture=ex['selectableId']
  mesh=self.mesh(n['mesh'])if 'mesh'in n else None
  if mesh:self.triangles+=mesh['triangles']
  if typ=='zone':
   need(mesh is not None and not n.get('children')and n.get('name','').startswith('Zone_'),'planning row profile')
   role='kind-surface'if ex.get('presentationSurface')is True else 'tint';self.removed.append({'zoneId':ex['zoneId'],'role':role,'name':n.get('name'),'triangles':mesh['triangles']});return
  if mesh:self.filteredTriangles+=mesh['triangles']
  if ex.get('openingDoorLeaf'):
   need(opening==DOOR and mesh is not None and ex.get('sliding')is True,'door leaf profile')
   self.leaves.append({'openingId':opening,'leafIndex':ex['leafIndex'],'name':n.get('name'),'gltfBBoxM':self.bbox(n,m),'localTransform':{k:n[k]for k in ('translation','rotation','scale','matrix')if k in n}})
  retained_children=[k for k in n.get('children',[])if self.nodes[k].get('extras',{}).get('selectableType')!='zone']
  # Root only owns additional explicit CG export metadata, not source geometry.
  attrs={k:v for k,v in n.items()if k not in ('children','mesh')}
  if i==self.root:attrs={**attrs,'extras':{k:v for k,v in ex.items()if k!='cgExport'}}
  self.rows.append({'path':path,'attrs':attrs,'mesh':mesh,'retainedChildCount':len(retained_children),'openingId':opening,'fixtureId':fixture})
  ordinal=0
  for k in n.get('children',[]):
   zone=self.nodes[k].get('extras',{}).get('selectableType')=='zone'
   self.walk(k,m,path+(ordinal,),opening,fixture)
   if not zone:ordinal+=1
def audit(a,w5,doc,oldraw,oldreceipt,report,package):
 r=json.loads(oldraw);h=json.loads(oldreceipt)['header'];r5=json.loads(report);b5=r5['arms']['B']
 need((r['projectSha256'],r['glbSha256'],r['fixtureCount'],r['allNativeNear'])==(NATIVE,W1,30,True),'W1 raw lineage')
 need((h['projectSHA'],h['glbSHA'],h['rawReceiptSHA'],h['pathRecipeSHA'])==(NATIVE,W1,RAW,'d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c'),'old W1 lineage')
 need(h['cameraBvh']['segments']==520 and h['cameraBvh']['nearFrustumProbes']==2610 and h['cameraBvh']['meshTriangles']==186976,'old W1 probes')
 need(r5['terminal']=='HOLD'and r5['sourceProjectSHA']==NATIVE and r5['sourceCanonicalSHA']==CANON and r5['sidecarSHA']==SIDECAR and b5['failure']=='ZIP actual CG raw exact same-policy direct package-include-registered.zip'and len(b5['checks'])==58,'old W5 actual lineage')
 with zipfile.ZipFile(io.BytesIO(package))as z:embedded=z.read('scene.cg.glb')
 need(H(embedded)==EMBEDDED and embedded!=w5,'original W5 strict raw mismatch')
 ma=Model(a,doc,False);mb=Model(w5,doc,True);b=r5['arms']['B']['directEvidence']['include-registered']
 need(b['sha256']==W5 and b['jsonChunkSha256']==mb.jsonsha and b['binChunkSha256']==mb.binsha and b['importedFixtureCount']==30,'W5 raw direct receipt')
 need(mb.nodes[mb.root]['extras']['cgExport']==b['cg'],'W5 CG metadata')
 expected=[{k:v for k,v in r.items()if k in ('zoneId','role')}for r in ma.removed]
 need(expected==b['cg']['removedPlanningRows'] and len(expected)==11 and not mb.removed,'planning removal roster')
 need(ma.triangles==187040 and ma.filteredTriangles==187018 and mb.triangles==187018,'independent exact raw triangle counts')
 # Historical Blender imported loop triangulation is a separate count, not the raw accessor count. Original attempted equality held; do not infer why until static import.
 # Raw exact retained transforms, hierarchy, source IDs and all primitive
 # attributes/indices; intentionally no material/pixel equivalence claim.
 equal=ma.rows==mb.rows;diff=[]
 for x,y in zip(ma.rows,mb.rows):
  if x!=y:diff.append({'pathA':x['path'],'pathB':y['path'],'nameA':x['attrs'].get('name'),'nameB':y['attrs'].get('name'),'differentFields':[k for k in x if x[k]!=y[k]]})
 if len(ma.rows)!=len(mb.rows):diff.append({'rowCountA':len(ma.rows),'rowCountB':len(mb.rows)})
 return {'terminal':'RAW_GEOMETRY_EXACT_EXCEPT_DISCLOSED_PLANNING_ROWS'if equal and ma.filteredTriangles==mb.triangles and ma.leaves==mb.leaves else 'RAW_LINEAGE_DISTINCT_HOLD_NO_EQUIVALENCE','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'scope':'historical distinct artifact lineages only; raw accessor count is not Blender imported loop count (first guard HOLD preserved); not current app export or material/visual validation; W5 actual sidecar acceptance edits differ from original camera plan, geometry against original source camera only','W1':{'sha256':W1,'nodes':len(ma.nodes),'triangles':ma.triangles,'retainedTriangles':ma.filteredTriangles,'retainedNodeSignatureSHA':H(canon(ma.rows)),'oldBvh':h['cameraBvh'],'rawMinusHistoricalImportedTriangles':ma.triangles-h['cameraBvh']['meshTriangles'],'sourceFingerprint':h['sourceFingerprint']},'W5':{'sha256':W5,'nodes':len(mb.nodes),'triangles':mb.triangles,'retainedNodeSignatureSHA':H(canon(mb.rows)),'historicalRawMismatch':True,'embeddedPackageSHA':EMBEDDED},'planningRowsRemoved':ma.removed,'exactRetainedRows':equal,'differentRows':diff,'doorLeavesW1':ma.leaves,'doorLeavesW5':mb.leaves,'doorRawExact':ma.leaves==mb.leaves,'sourceOpeningIds':ma.openings,'sourceFixtureIds':ma.fixtures,'levelRoots':ma.levels}
def main():
 p=argparse.ArgumentParser();p.add_argument('--lineage',type=Path,required=True);p.add_argument('--w5-directory',type=Path,required=True);a=p.parse_args()
 try:
  d=a.lineage;w=a.w5_directory
  report=audit(read(d/'W1-corrected.glb',W1),read(w/'direct-include-registered.glb',W5),json.loads(read(d/'cafe-native.floorplan.json',NATIVE)),read(d/'W1-raw-receipt.json',RAW),(d/'W1-walkthrough-receipt.json').read_bytes(),read(d/'W5-320-actual-report.json',W5REPORT),read(w/'package-include-registered.zip',PACKAGE))
  print(json.dumps(report,ensure_ascii=False,indent=2));return 0 if report['terminal'].startswith('RAW_GEOMETRY_EXACT')else 2
 except Exception as e:print(json.dumps({'terminal':'HOLD','issue':str(e),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}));return 1
if __name__=='__main__':raise SystemExit(main())
