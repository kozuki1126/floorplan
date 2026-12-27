"""Source-only strict native GLB A0/Blegacy/Bopaque/Bglazed/A1 audit plan. Not renderer proof.
All reachable non-target canonical raw arrays/material/texture bytes and node transforms/extras strict.
Only precisely identified authored E01 two leaf meshes may become two 5-child groups.
"""
import argparse,collections,hashlib,json,struct
from pathlib import Path
import numpy as np
OID='opening-fictional-cafe-morning-light-entry'
PORTAL='Exterior_Opening_E01_'+OID
HOST='wall-fictional-cafe-morning-light-front'
LEAF_NAMES=['Opening_DoorSlidingLeaf_0','Opening_DoorSlidingLeaf_1']
ROLES=['stile-left','stile-right','rail-top','rail-bottom','pane']
EXPECTED_PORTAL={'exteriorOpeningPlan':True,'exteriorOpeningElementId':'exterior-opening:'+OID,'exteriorOpeningRole':'entrance','exteriorOpeningMark':'E01','exteriorOpeningSource':'authored','sourceOpeningId':OID,'sourceWallId':HOST,'sourceZoneId':'zone-fictional-cafe-morning-light-entrance','openingKind':'door','openingOperation':'sliding','openingLeafCount':2,'openingWidthMm':1600,'openingHeightMm':2100,'sourceGeometryUnit':'mm','shellEdgeIndex':2,'gapStart':{'x':4.25,'y':11.5},'gapEnd':{'x':5.85,'y':11.5}}
W,H,D=.79272,2.0175,.038
ST,TOP,BOTTOM=.045,.045,.070
IW,IH=W-2*ST,H-TOP-BOTTOM
PANE_D=.008
BOXES={
 'stile-left':([ST,H,D],[-W/2+ST/2,0,0]),'stile-right':([ST,H,D],[W/2-ST/2,0,0]),
 'rail-top':([IW,TOP,D],[0,H/2-TOP/2,0]),'rail-bottom':([IW,BOTTOM,D],[0,-H/2+BOTTOM/2,0]),
 'pane':([IW,IH,PANE_D],[0,(BOTTOM-TOP)/2,0]),
}
# 0.002mm on target Float32 min/max and transform, predeclared prior to candidate run.
EPS=2e-6
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dig(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def read(p):
 b=p.read_bytes();magic,version,total=struct.unpack_from('<4sII',b,0);assert(magic,version,total)==(b'glTF',2,len(b))
 off=12;chunks={}
 while off<len(b):
  n,k=struct.unpack_from('<I4s',b,off);off+=8;assert n%4==0 and off+n<=len(b)and k not in chunks;chunks[k]=b[off:off+n];off+=n
 j=json.loads(chunks[b'JSON']);data=chunks[b'BIN\0'];assert len(j['buffers'])==1 and 'uri'not in j['buffers'][0]and j['buffers'][0]['byteLength']<=len(data)
 assert set(j)<=set('asset accessors buffers bufferViews extensionsUsed extensionsRequired images materials meshes nodes samplers scene scenes textures extras'.split())
 return j,data
def assert_close(a,b,why):
 assert np.allclose(a,b,rtol=0,atol=EPS),(why,a,b)
def audit(p,glazed=False,cg=False):
 j,bin=read(p);nodes=j['nodes'];seen=set();rows=[];leaves=[];portal_count=0;acache={};tcache={};mcache={};meshcache={};imports=[];frame_mat=[];pane_mat=[]
 def array(i):
  a=j['accessors'][i];assert 'sparse'not in a;v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0
  dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}[a['type']]
  start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*k);assert stride>=dt.itemsize*k and start+max(0,a['count']-1)*stride+dt.itemsize*k<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
  return np.ndarray((a['count'],k),dtype=dt,buffer=bin,offset=start,strides=(stride,dt.itemsize))
 def ac(i):
  if i not in acache:
   a=j['accessors'][i];rec={k:v for k,v in a.items()if k not in ('bufferView','byteOffset')};rec['rawSHA']=hashlib.sha256(array(i).tobytes()).hexdigest();acache[i]=dig(rec)
  return acache[i]
 def tex(i):
  if i not in tcache:
   q=dict(j['textures'][i]);img=j['images'][q.pop('source')];assert 'uri'not in img
   v=j['bufferViews'][img['bufferView']];off=v.get('byteOffset',0);n=v['byteLength'];assert off+n<=len(bin)
   q['image']={k:x for k,x in img.items()if k!='bufferView'};q['image']['rawSHA']=hashlib.sha256(bin[off:off+n]).hexdigest()
   if'sampler'in q:q['sampler']=j['samplers'][q['sampler']]
   tcache[i]=dig(q)
  return tcache[i]
 def normtex(v,key=None):
  if isinstance(v,dict):
   q={k:normtex(x,k)for k,x in v.items()}
   if key and key.lower().endswith('texture')and'index'in v:q['index']=tex(v['index'])
   return q
  if isinstance(v,list):return[normtex(x,key)for x in v]
  return v
 def mat(i):
  if i not in mcache:mcache[i]=dig(normtex(j['materials'][i]))
  return mcache[i]
 def mesh(i):
  if i in meshcache:return meshcache[i]
  m=j['meshes'][i];q={k:v for k,v in m.items()if k!='primitives'};ps=[]
  for p0 in m['primitives']:
   p=dict(p0);p['attributes']={k:ac(i)for k,i in p['attributes'].items()}
   if'indices'in p:p['indices']=ac(p['indices'])
   if'material'in p:p['material']=mat(p['material'])
   assert'targets'not in p;ps.append(p)
  q['primitives']=ps;meshcache[i]=dig(q);return meshcache[i]
 def prim(n):
  ps=j['meshes'][n['mesh']]['primitives'];assert len(ps)==1 and ps[0].get('mode',4)==4;return ps[0]
 def transform(node):
  # Native GLTFExporter currently serializes local matrix. Identity absent only for child at origin.
  if'matrix'in node:
   assert not any(k in node for k in ('translation','rotation','scale'));return np.asarray(node['matrix'],dtype=float).reshape(4,4).T
  assert not any(k in node for k in ('translation','rotation','scale')),('unexpected TRS encoding',node.get('name'))
  return np.eye(4)
 def bounds(n):
  p=prim(n);pos=array(p['attributes']['POSITION']);assert np.isfinite(pos).all()
  return pos.min(axis=0),pos.max(axis=0)
 def leaf(i,n,idx,key):
  exact_extra={'openingDoorLeaf':True,'leafIndex':idx,'sliding':True}
  assert n.get('extras')==exact_extra and n.get('name')==LEAF_NAMES[idx]
  m=transform(n);assert_close(m[:3,:3],np.eye(3),'leaf rotation/scale');assert_close(m[:3,3],[-.33764 if idx==0 else .33764,1.05,.0352 if idx==0 else -.0352],'leaf center')
  if glazed:
   assert 'mesh'not in n and len(n.get('children',[]))==5,('glazed leaf exact group',n)
   all_bounds=[];records=[]
   for c,role in zip(n['children'],ROLES):
    assert c not in seen;seen.add(c);x=nodes[c];assert x.get('name')=='Opening_DoorGlazed_'+role and x.get('extras')=={'doorLeafGlazedReferenceRole':role} and 'mesh'in x and not x.get('children'),(role,x)
    p0=prim(x);pos=array(p0['attributes']['POSITION']);ind=array(p0['indices']);assert pos.shape==(24,3) and ind.size==36 and np.min(ind)>=0 and np.max(ind)<24
    lo,hi=bounds(x);dims,center=BOXES[role];assert_close(hi-lo,dims,role+' box');assert_close((lo+hi)/2,[0,0,0],role+' local centered')
    tr=transform(x);assert_close(tr[:3,:3],np.eye(3),role+' axes');assert_close(tr[:3,3],center,role+' center')
    all_bounds.append((lo+tr[:3,3],hi+tr[:3,3]))
    material=j['materials'][p0['material']];material_sha=mat(p0['material'])
    if role=='pane':
     assert material.get('alphaMode')=='BLEND' and material.get('extras')=={'materialDefinitionId':'mat_glass_clear'}
     f=material['pbrMetallicRoughness'];assert f['baseColorFactor']==[0.5209955731953768,0.8069522576650873,0.85499260812105,0.28]and f['metallicFactor']==0 and f['roughnessFactor']==.12
     ex=material['extensions'];assert ex['KHR_materials_transmission']['transmissionFactor']==.9047999999999999 and ex['KHR_materials_volume']=={'thicknessFactor':.025,'attenuationDistance':3.2,'attenuationColor':[0.48514994004665124,0.7304607400847158,0.6938717612856897]}
     assert material_sha=='a89422fce9bfe02bef7c4f2df93f5ac8deca45f4540cfbaf17f6f1f2551a4b78','exact existing clear-glass raw material'
     pane_mat.append(material_sha)
    else:
     assert material.get('alphaMode','OPAQUE')=='OPAQUE';f=material['pbrMetallicRoughness'];assert f['baseColorFactor']==[0.0722718506743852,0.10461648408208657,0.09530746662221588,1] and f['metallicFactor']==.32 and f['roughnessFactor']==.48
     assert material_sha=='6f9b4ec7e676bed2d88451fcbe8ae952ba1aba3683de01921dc8600863d4c777','exact existing jamb trim raw material'
     frame_mat.append(material_sha)
    records.append({'role':role,'localBBoxM':[lo.tolist(),hi.tolist()],'centerM':tr[:3,3].tolist(),'materialSHA':material_sha,'triangles':int(ind.size/3)})
   lo=np.min([v[0]for v in all_bounds],axis=0);hi=np.max([v[1]for v in all_bounds],axis=0)
  else:
   assert 'mesh'in n and not n.get('children');lo,hi=bounds(n);p0=prim(n);f=j['materials'][p0['material']]['pbrMetallicRoughness']
   assert f=={'baseColorFactor':[0.3231432091022285,0.16826940017946088,0.07421356837213867,1],'metallicFactor':.02,'roughnessFactor':.62}
   records=[{'role':'legacy-solid','materialSHA':mat(p0['material'])}]
  assert_close(lo,[-W/2,-H/2,-D/2],'leaf min');assert_close(hi,[W/2,H/2,D/2],'leaf max')
  leaves.append({'name':n['name'],'centerM':m[:3,3].tolist(),'bboxM':[lo.tolist(),hi.tolist()],'records':records})
  q={k:v for k,v in n.items()if k not in ('children','mesh')};rows.append((key,dig(q)))
 def visit(ids,parent='',lineage=(),in_portal=False):
  nonlocal portal_count
  counts=collections.Counter()
  for i in ids:
   assert i not in seen;seen.add(i);n=nodes[i];name=n.get('name','<unnamed>');e=n.get('extras',{})
   idx=counts[name];counts[name]+=1;key=parent+'/'+name+'#'+str(idx)
   here=in_portal
   if e.get('exteriorOpeningPlan') is True and e.get('sourceOpeningId')==OID:
    assert name==PORTAL and e==EXPECTED_PORTAL and lineage==('Floorplan_DetailedExportModel','Level_Model_1階_level_ground'),(lineage,e);portal_count+=1;here=True
   if here and e.get('openingDoorLeaf') is True:
    assert lineage[-3:]==(PORTAL,'Wall_南側_仮定ファサード壁','<unnamed>');k=LEAF_NAMES.index(name);assert k==len(leaves);leaf(i,n,k,key);continue
   if e.get('doorLeafGlazedReferenceRole') is not None:raise AssertionError(('unexpected glazed node outside target',name,e))
   if e.get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1':
    assert e.get('importedAssetVerifiedLod')=='near'and e.get('importedAssetUniformScaleMicrounits')==1000000 and e.get('importedAssetScalePolicy')=='manufacturer-envelope-native'
    imports.append((e['selectableId'],e['importedAssetVerifiedSha256']))
   q={k:v for k,v in n.items()if k not in ('children','mesh')}
   if'mesh'in n:q['mesh']=mesh(n['mesh'])
   rows.append((key,dig(q)));visit(n.get('children',[]),key,lineage+(name,),here)
 assert len(j['scenes'])==1;visit(j['scenes'][j.get('scene',0)]['nodes'])
 assert len(seen)==len(nodes)and portal_count==1 and len(leaves)==2 and len(imports)==30 and len({x[0]for x in imports})==30
 top={k:v for k,v in j.items()if k not in 'accessors buffers bufferViews images materials meshes nodes samplers scenes textures'.split()};top['scenes']=[{k:v for k,v in s.items()if k!='nodes'}for s in j['scenes']]
 # Extension declarations are sets by glTF semantics. Sort only these two lists;
 # all material extension values and every non-target resolved row remain exact.
 for k in ['extensionsUsed','extensionsRequired']:
  if k in top:assert len(top[k])==len(set(top[k]));top[k]=sorted(top[k])
 rootmeta=nodes[j['scenes'][j.get('scene',0)]['nodes'][0]].get('extras',{});assert bool(rootmeta.get('cgExport'))==cg
 if glazed:
  assert len(frame_mat)==8 and len(set(frame_mat))==1 and len(pane_mat)==2 and len(set(pane_mat))==1
 return {'rows':rows,'top':top,'imports':imports,'nodeCount':len(nodes),'meshCount':len(j['meshes']),'leaves':leaves,'frameMaterialSHA':frame_mat[0]if frame_mat else None,'paneMaterialSHA':pane_mat[0]if pane_mat else None}
def main():
 p=argparse.ArgumentParser()
 for k in ['a0','b-legacy','b-opaque','b-glazed','a1','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--cg',action='store_true');a=p.parse_args();assert not a.out.exists()
 files=[a.a0,a.b_legacy,a.b_opaque,a.a1];assert len({sha(x)for x in files})==1,'legacy/opaque raw bytes exact'
 old=audit(a.a0,cg=a.cg);new=audit(a.b_glazed,True,cg=a.cg)
 assert old['rows']==new['rows'],'all non-target resolved node graph strict'
 assert old['top']==new['top']and old['imports']==new['imports'],'top/import roster exact'
 assert new['nodeCount']==old['nodeCount']+10,'two exact additional 5-child leaf groups'
 # The target subtree must reuse already present trim and registered glass material semantics.
 # Their exact material values are asserted above; non-target materials are exact in graph.
 receipt={'terminal':'PASS_RAW_GLAZED_E01_ONLY','scope':'non-target reachable raw accessors/materials/textures and local transforms exact; visual/optical/physical proof separate','legacySHA':sha(a.a0),'opaqueSHA':sha(a.b_opaque),'glazedSHA':sha(a.b_glazed),'nodes':[old['nodeCount'],new['nodeCount']],'meshes':[old['meshCount'],new['meshCount']],'rawNonTargetRows':len(old['rows']),'leafTargetBefore':old['leaves'],'leafTargetAfter':new['leaves'],'paneAreaM2':IW*IH,'paneAreaRatio':IW*IH/(W*H),'frameMaterialSHA':new['frameMaterialSHA'],'paneMaterialSHA':new['paneMaterialSHA'],'nativeRoster30':new['imports'],'cgPolicy':a.cg}
 a.out.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(receipt['terminal'])
if __name__=='__main__':main()
