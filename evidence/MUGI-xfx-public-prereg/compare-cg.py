"""Independent CG GLB canonical raw comparator. Exact ordinary bytes and only frozen semantic leaves removed."""
import argparse,collections,hashlib,json,struct
from pathlib import Path
import numpy as np
TARGETS=json.loads('[{"name":"Zone_Surface_厨房_production","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-production","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-production","kind":"kitchen","presentationSurface":true},"alpha":0.94,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"kind-surface"},{"name":"Zone_厨房_production","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-production","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-production","kind":"kitchen","areaSqm":45.99999999999999},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"},{"name":"Zone_ディスプレイ_display","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-display","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-display","kind":"display","areaSqm":17.754999999999995},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"},{"name":"Zone_売場_customer","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-customer","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-customer","kind":"sales","areaSqm":19.174999999999997},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"},{"name":"Zone_レジ_checkout","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-checkout","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-checkout","kind":"checkout","areaSqm":3.75},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"},{"name":"Zone_レジ待ち_queuing","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-queuing","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-queuing","kind":"queue","areaSqm":1.0449999999999946},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"},{"name":"Zone_出入口_entrance","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-entrance","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-entrance","kind":"entrance","areaSqm":3.960000000000008},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"},{"name":"Zone_Surface_サービスカウンター_refill","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-refill","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-refill","kind":"service","presentationSurface":true},"alpha":0.56,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"kind-surface"},{"name":"Zone_サービスカウンター_refill","extra":{"zoneId":"zone-fictional-bakery-mugi-20261227-refill","selectableType":"zone","selectableId":"zone-fictional-bakery-mugi-20261227-refill","kind":"service","areaSqm":11.25},"alpha":0.045,"parentPath":["Floorplan_DetailedExportModel","Level_Model_1階_level_ground"],"positionCount":6,"role":"tint"}]')
CEILING_ID='ceiling-fictional-bakery-mugi-reference-v1'
CEILING_NAME='Ceiling_主天井_架空意匠参考_FL2940_'
EXPECTED_PREVIOUS={'original':'b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a','ceil1':'b80289026718843ce8af8ad536030b8a55ff84f223612379ed5e290dd35bc394'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dig(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def read(p):
 b=p.read_bytes();magic,version,total=struct.unpack_from('<4sII',b,0);assert(magic,version,total)==(b'glTF',2,len(b))
 off=12;chunks={}
 while off<len(b):
  n,k=struct.unpack_from('<I4s',b,off);off+=8;assert n%4==0 and off+n<=len(b) and k not in chunks;chunks[k]=b[off:off+n];off+=n
 j=json.loads(chunks[b'JSON']);data=chunks[b'BIN\0'];assert len(j['buffers'])==1 and 'uri'not in j['buffers'][0] and j['buffers'][0]['byteLength']<=len(data)
 assert set(j)<=set('asset accessors buffers bufferViews extensionsUsed extensionsRequired images materials meshes nodes samplers scene scenes textures extras'.split()),'unexpected GLB top-level structure'
 return j,data
LIGHT_IDS={f'fixture-fictional-bakery-mugi-xfx-{r:02d}-{c:02d}' for r in range(1,5) for c in range(1,4)}
LIGHT_SHA='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
def graph(path,remove_targets=False,remove_ceiling=False,cg_policy=None,case='ceil1',candidate=False,remove_lights=False):
 j,b=read(path);nodes=j['nodes'];seen=set();rows=[];dropped=[];ceilings=[];imports=[];floors=[];cg_seen=[];light_roots=[];acache={};mcache={};tcache={};meshcache={};targets={x['name']:x for x in TARGETS}
 def ac(i):
  if i in acache:return acache[i]
  a=j['accessors'][i];assert 'sparse'not in a
  v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0
  dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}[a['type']]
  start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*n)
  assert stride>=dt.itemsize*n and start+max(0,a['count']-1)*stride+dt.itemsize*n<=v.get('byteOffset',0)+v['byteLength']<=len(b)
  data=np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=start,strides=(stride,dt.itemsize)).tobytes()
  rec={k:q for k,q in a.items()if k not in ('bufferView','byteOffset')};rec['rawSHA']=hashlib.sha256(data).hexdigest();acache[i]=dig(rec);return acache[i]
 def tex(i):
  if i in tcache:return tcache[i]
  q=dict(j['textures'][i]);img=j['images'][q.pop('source')];assert 'uri'not in img
  v=j['bufferViews'][img['bufferView']];off=v.get('byteOffset',0);n=v['byteLength'];assert off+n<=len(b)
  q['image']={k:x for k,x in img.items()if k!='bufferView'};q['image']['rawSHA']=hashlib.sha256(b[off:off+n]).hexdigest()
  if'sampler'in q:q['sampler']=j['samplers'][q['sampler']]
  tcache[i]=dig(q);return tcache[i]
 def normtex(v,key=None):
  if isinstance(v,dict):
   q={k:normtex(x,k)for k,x in v.items()}
   if key and key.lower().endswith('texture')and'index'in v:q['index']=tex(v['index'])
   return q
  if isinstance(v,list):return[normtex(x,key)for x in v]
  return v
 def material(i):
  if i not in mcache:mcache[i]=dig(normtex(j['materials'][i]))
  return mcache[i]
 def mesh(i):
  if i in meshcache:return meshcache[i]
  m=j['meshes'][i];q={k:v for k,v in m.items()if k!='primitives'};ps=[]
  for p0 in m['primitives']:
   p=dict(p0);p['attributes']={k:ac(i)for k,i in p['attributes'].items()}
   if'indices'in p:p['indices']=ac(p['indices'])
   if'material'in p:p['material']=material(p['material'])
   assert'targets'not in p
   ps.append(p)
  q['primitives']=ps;meshcache[i]=dig(q);return meshcache[i]
 def visit(ids,parent='',lineage=()):
  counts=collections.Counter()
  for i in ids:
   assert i not in seen;seen.add(i);n=nodes[i];name=n.get('name','<unnamed>');e=n.get('extras',{})
   t=targets.get(name)
   # Frozen exact source zone metadata, name, alpha and hierarchy; never generic name prefix.
   if t and e==t['extra']:
    assert tuple(t['parentPath'])==lineage and not n.get('children')and'mesh'in n
    ps=j['meshes'][n['mesh']]['primitives'];assert len(ps)==1 and j['accessors'][ps[0]['attributes']['POSITION']]['count']==t['positionCount']
    mat=j['materials'][ps[0]['material']];assert mat['pbrMetallicRoughness']['baseColorFactor'][3]==t['alpha']and mat.get('alphaMode')=='BLEND'
    dropped.append(t['name'])
    if remove_targets:continue
   elif e.get('selectableType')=='zone' and (e.get('presentationSurface') is True or 'areaSqm'in e):
    raise AssertionError(('unregistered planning semantic row',name,e))
   if e.get('selectableType')=='ceiling':
    assert e.get('selectableId')==CEILING_ID and name==CEILING_NAME and e.get('ceilingCutaway') is True and'mesh'in n and not n.get('children')
    ceilings.append(name)
    if remove_ceiling:continue
   if e.get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1':
    is_light=e['selectableId'] in LIGHT_IDS
    if is_light:
     assert candidate and e['importedAssetVerifiedSha256']==LIGHT_SHA and e['importedAssetDirectCeilingHostVerified'] is True and e['importedAssetDirectCeilingTopElevationMm']==2940 and e['importedAssetWorldBaseElevationMm']==2890 and e['importedAssetLightState']=='off'
     def all_subtree(k):
      return [k]+[v for i0 in nodes[k].get('children',[]) for v in all_subtree(i0)]
     sub=all_subtree(i);assert len(sub)==7 and len(set(sub))==7 and sum('mesh'in nodes[k]for k in sub)==3
     assert [nodes[k]['name'] for k in sub[1:]]==['VerifiedNativeFrontAlignment','Scene','panasonic-xfx450denle9','Material_batch_Milky_polycarbonate_inactive_diffuser','Material_batch_Neutral_gray_end_seam_and_mounting_detail','Material_batch_White_powder-coated_steel_housing']
     for k in sub:
      if 'mesh' not in nodes[k]:continue
      for q0 in j['meshes'][nodes[k]['mesh']]['primitives']:
       mat0=j['materials'][q0['material']];assert mat0.get('emissiveFactor',[0,0,0])==[0,0,0] and 'emissiveTexture'not in mat0 and 'KHR_materials_emissive_strength'not in mat0.get('extensions',{})
     light_roots.append(e['selectableId'])
     if remove_lights:
      assert not set(sub[1:])&seen;seen.update(sub[1:]);continue
    assert e.get('importedAssetVerifiedLod')=='near' and e.get('importedAssetUniformScaleMicrounits')==1000000 and e.get('importedAssetScalePolicy')=='manufacturer-envelope-native'
    imports.append((e['selectableId'],e['importedAssetVerifiedSha256']))
   if name=='Shell_Floor':
    assert'mesh'in n;floors.append(name)
   idx=counts[name];counts[name]+=1;key=parent+'/'+name+'#'+str(idx)
   q={k:v for k,v in n.items()if k not in ('children','mesh')}
   if name=='Floorplan_DetailedExportModel':
    assert e['importedFixtureCount']==(29 if candidate else 17)
    if remove_lights:q['extras']=dict(e);q['extras']['importedFixtureCount']=17
   if 'cgExport'in e:
    assert name=='Floorplan_DetailedExportModel' and cg_policy
    cg_seen.append(e['cgExport']);q['extras']={k:v for k,v in q.get('extras',e).items()if k!='cgExport'}
   if'mesh'in n:q['mesh']=mesh(n['mesh'])
   rows.append((key,dig(q)));visit(n.get('children',[]),key,lineage+(name,))
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(j['scenes'])==1
 visit(roots)
 assert len(seen)==len(nodes),'unreachable node'
 assert set(light_roots)==(LIGHT_IDS if candidate else set()) and len(light_roots)==(12 if candidate else 0)
 assert floors==['Shell_Floor']and len(imports)==(29 if candidate and not remove_lights else 17) and len({x[0]for x in imports})==len(imports) and len({x[1]for x in imports})==(15 if candidate and not remove_lights else 14),'physical floor/native roster'
 source_ceiling_ids=[CEILING_ID]if case=='ceil1'else[]
 if cg_policy:
  expected={'version':1,'ceilingPolicy':cg_policy,'registeredCeilingIds':source_ceiling_ids,'includedCeilingIds':source_ceiling_ids if cg_policy=='include-registered'else[],'removedPlanningRows':[{'zoneId':x['extra']['zoneId'],'role':x['role']}for x in TARGETS]}
  assert cg_seen==[expected],('CG explicit metadata',cg_seen)
  assert not dropped,'CG still contains trusted planning leaves'
  assert ceilings==([CEILING_NAME]if case=='ceil1'and cg_policy=='include-registered'else[])
 else:
  assert not cg_seen and dropped==[x['name']for x in TARGETS],('ordinary exact 11 planning nodes',dropped)
 meta={k:v for k,v in j.items()if k not in 'accessors buffers bufferViews images materials meshes nodes samplers scenes textures'.split()}
 meta['scenes']=[{k:v for k,v in s.items()if k!='nodes'}for s in j['scenes']]
 return {'rows':rows,'top':meta,'imports':imports,'ceilings':ceilings,'targets':dropped,'cg':cg_seen}
def equal_graph(a,b,msg):
 if a['rows']!=b['rows']:
  x=dict(a['rows']);y=dict(b['rows']);raise AssertionError((msg,'paths',sorted(set(x)^set(y))[:30],'content',[(k,x[k],y[k])for k in x.keys()&y.keys()if x[k]!=y[k]][:20],'order',len(x),len(y)))
 assert a['top']==b['top']and a['imports']==b['imports'],msg+' top/import source difference'
def main():
 p=argparse.ArgumentParser();p.add_argument('--case',choices=['original','ceil1'],required=True)
 for k in ['a0','b','a1','out']:p.add_argument('--'+k,type=Path,required=True)
 a=p.parse_args();assert not a.out.exists()
 rs=[json.loads((r/'report.json').read_text())for r in [a.a0,a.b,a.a1]]
 for arm,report in zip(['A0','B','A1'],rs):
  assert report['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING' and report['arm']==arm and report['case']==a.case and all(x['pass']for x in report['checks'])
 roots=[a.a0,a.b,a.a1]
 def file(r,name):
  p=r/name;report=rs[roots.index(r)];assert sha(p)==report['downloads'][name]['sha256'];return p
 def normal(suffix):
  paths=[file(r,'ordinary-'+suffix+'.glb')for r in roots];assert len({sha(p)for p in paths})==1,'ordinary GLB raw bytes A0/B/A1 mismatch'
  after=file(a.b,'ordinary-'+suffix+'-after.glb');assert sha(after)==sha(paths[1]),'ordinary GLB changed after CG'
  g=[graph(p,case=a.case)for p in paths];equal_graph(g[0],g[1],'ordinary A0/B');equal_graph(g[0],g[2],'ordinary A0/A1');assert all(x['ceilings']==([CEILING_NAME]if a.case=='ceil1'and suffix=='visible'else[])for x in g)
  return paths[1],g[1]
 ordinary,original_graph=normal('visible')
 include=file(a.b,'cg-visible-include.glb');omit=file(a.b,'cg-visible-omit.glb')
 expected_inc=graph(ordinary,True,False,case=a.case);expected_omit=graph(ordinary,True,a.case=='ceil1',case=a.case)
 inc=graph(include,cg_policy='include-registered',case=a.case);om=graph(omit,cg_policy='omit-cutaway',case=a.case)
 equal_graph(expected_inc,inc,'CG include exact non-target graph');equal_graph(expected_omit,om,'CG omit exact non-target graph')
 assert len(original_graph['rows'])-len(inc['rows'])==11 and len(original_graph['rows'])-len(om['rows'])==11+(a.case=='ceil1')
 hidden_result=None
 if a.case=='ceil1':
  h,hg=normal('hidden');equal_graph(graph(ordinary,False,True,case=a.case),hg,'ordinary editor ceiling off removes exact ceiling')
  hinc=file(a.b,'cg-hidden-include.glb');hcg=graph(hinc,cg_policy='include-registered',case=a.case);equal_graph(inc,hcg,'editor hidden CG keeps ceiling fixture raw')
  assert len(inc['rows'])==len(hcg['rows']);hidden_result={'ordinarySHA':sha(h),'includeSHA':sha(hinc),'visibleHiddenCgRawEqual':sha(include)==sha(hinc)}
 # Cross-arm ordinary exports raw bytes fixed. Same-session before/after checks also in arm report.
 for key in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']:
  fs=[file(r,prefix+'.'+key)for r in roots for prefix in ['before','after']]
  assert len({sha(x)for x in fs})==1,'ordinary export A0/B/A1 byte mismatch '+key
 r={'terminal':'PASS_RAW_EXACT_ORDINARY_AND_CG_SEMANTIC_ONLY','case':a.case,'ordinarySHA':sha(ordinary),'sameAsPriorRaw':sha(ordinary)==EXPECTED_PREVIOUS[a.case],'ordinaryNodes':len(original_graph['rows']),'cgIncludeSHA':sha(include),'cgIncludeNodes':len(inc['rows']),'cgOmitSHA':sha(omit),'cgOmitNodes':len(om['rows']),'nativeRoster30':inc['imports'],'removedPlanningTargets':original_graph['targets'],'ceilingIncluded':inc['ceilings'],'ceilingOmitted':om['ceilings'],'hidden':hidden_result,'scope':'all reachable non-target raw position/normal/uv/index/accessor bytes; hierarchy/extras/local transforms; resolved material factors/extensions and image bytes; no camera/video/legal/site certification'}
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],a.case,r['ordinaryNodes'],r['cgIncludeNodes'],r['cgOmitNodes'])
if __name__=='__main__':main()
