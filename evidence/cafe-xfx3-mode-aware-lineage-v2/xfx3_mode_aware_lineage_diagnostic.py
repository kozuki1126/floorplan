#!/usr/bin/env python3
"""Read-only XFX3 mode-aware instrumented import; preserve source lines separately, no geometry mutation/render/admission."""
import argparse,collections,hashlib,importlib.util,json,math,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Matrix
from io_scene_gltf2.blender.imp.node import BlenderNode
from io_scene_gltf2.blender.imp import mesh as importer_mesh
import io_scene_gltf2.blender.imp.node as importer_node
SCENE='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
NATIVE='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
RAW_COMPARE='467999b698feca3f0c68215030fbd0fa7181e2929053f79cccbc2411332dc4e8'
OLD_IMPORT='0f0fc47df9a4f3a6f46b17958f86da8d458cc859ea51f9f2877779baab130de0'
OLD_PREREG='2f88bd1bf242008cec912ec2e7acddefbf33de8a'  # Git object ID, preserved initial mistaken aggregate; not an actual count pin.
LINE_NODES={849:831,851:833,854:835}
XFX_IDS={'fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-'+str(i)for i in (1,2,3)}
CEILING_ID='ceiling-fictional-cafe-P0-service-reference-v1'
EXTRA_KEYS=['importedAssetVerifiedLod','importedAssetLightState','importedAssetDirectCeilingHostVerified','importedAssetDirectCeilingTopElevationMm','importedAssetWorldBaseElevationMm']
HELPER='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
PINS={'node':'1ae1b9339efc7f4137af9d7eaf31b2dc4ccd51da4e2324bc9d52871f3f815891','mesh':'809519d2b00ccc17646f9747d4d8de8f518ecedd4d7c4e4ab498fc2f93b69978'}
EXPECTED_NODES=[1087,1094,1101,1108,1122,1129,1136,1143,1157,1164,1171,1178,1192,1199,1206,1213]
EXPECTED_PAIRS=[[[59,[66,65,64]],[77,[64,65,66]]],[[1104,[1188,1187,1186]],[1422,[1186,1187,1188]]],[[1408,[1521,1519,1464]],[1726,[1464,1519,1521]]],[[2755,[2694,2965,2963]],[2773,[2963,2965,2694]]]]
KEYS=['selectableType','selectableId','facadeRole','sourceOpeningId','sourceWallId','openingDoorLeaf','leafIndex','zoneId','presentationSurface','importedAssetVerifiedSha256']
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}
def sha(raw):return hashlib.sha256(raw).hexdigest()
def need(ok,why):
 if not ok:raise ValueError(why)
def pin(path,h):
 raw=path.read_bytes();need(sha(raw)==h,'source-pin:'+path.name);return raw
def to_json(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def digest_counter(c):return sha(to_json(sorted(c.items())).encode())
def accessor(j,buf,i,typ):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];need(a['type']==typ and 'sparse'not in a and v['buffer']==0 and not a.get('normalized',False),'accessor-shape')
 f={5123:'H',5126:'f'}[a['componentType']];width={'SCALAR':1,'VEC3':3}[typ];size=struct.calcsize('<'+f*width);step=v.get('byteStride',size);off=v.get('byteOffset',0)+a.get('byteOffset',0)
 need(step>=size and off>=0 and off+(a['count']-1)*step+size<=len(buf),'accessor-bounds')
 return [struct.unpack_from('<'+f*width,buf,off+k*step)for k in range(a['count'])]
def vec(v):return tuple(0.0 if x==0 else float(x)for x in v)
def triangle(v):return tuple(sorted(vec(x)for x in v))
def oriented(v):
 v=tuple(vec(x)for x in v);return min(v,v[1:]+v[:1],v[2:]+v[:2])
def line_mesh(j,buf,m):
 p=j['meshes'][m]['primitives'];need(len(p)==1 and p[0].get('mode',4)==1,'line-mode');p=p[0];xyz=[(x,-z,y)for x,y,z in accessor(j,buf,p['attributes']['POSITION'],'VEC3')];ix=[a[0]for a in accessor(j,buf,p['indices'],'SCALAR')]if 'indices'in p else list(range(len(xyz)));need(len(ix)==24 and all(0<=i<len(xyz)for i in ix),'line-indices');return collections.Counter(triangle([xyz[a],xyz[b]])for a,b in zip(ix[::2],ix[1::2]))
def edge_counters(mesh):
 return collections.Counter(triangle([mesh.vertices[i].co for i in e.vertices])for e in mesh.edges)
def get_props(n,parents,nodes,keys):
 props={};cur=n
 while True:
  for k in keys:
   val=nodes[cur].get('extras',{}).get(k)
   if k not in props and isinstance(val,(str,int,float,bool)):props[k]=val
  if cur not in parents:break
  cur=parents[cur]
 return props
def get_actual_props(o,keys):
 d={};cur=o
 while cur is not None:
  for k in keys:
   if k in cur and k not in d and isinstance(cur[k],(str,int,float,bool)):d[k]=cur[k]
  cur=cur.parent
 return d
def raw_mesh(j,buf,m):
 ps=j['meshes'][m]['primitives'];need(len(ps)==1,'primitive-count');p=ps[0];need(p.get('mode',4)==4,'triangle-mode')
 xyz=[(x,-z,y)for x,y,z in accessor(j,buf,p['attributes']['POSITION'],'VEC3')];ix=[a[0]for a in accessor(j,buf,p['indices'],'SCALAR')]if 'indices'in p else list(range(len(xyz)))
 need(len(ix)%3==0 and all(0<=i<len(xyz)for i in ix),'index-bounds');groups=collections.defaultdict(list);raw=collections.Counter();orient=collections.Counter();unique=collections.Counter()
 for n,t in enumerate(zip(ix[::3],ix[1::3],ix[2::3])):
  need(len(set(t))==3,'repeated-index');k=tuple(sorted(t));vv=[xyz[i]for i in t];key=triangle(vv);raw[key]+=1;orient[oriented(vv)]+=1
  if k not in groups:unique[key]+=1
  groups[k].append([n,list(t)])
 dup=[v for v in groups.values()if len(v)>1];need((m==1009 and dup==EXPECTED_PAIRS)or(m!=1009 and not dup),'raw-duplicate-pair-drift')
 return len(ix)//3,unique,raw,orient,dup,p['material']
def mesh_counters(mesh):
 mesh.calc_loop_triangles();u=collections.Counter();o=collections.Counter()
 for t in mesh.loop_triangles:
  vv=[mesh.vertices[i].co for i in t.vertices];u[triangle(vv)]+=1;o[oriented(vv)]+=1
 return u,o
def main():
 p=argparse.ArgumentParser();p.add_argument('--scene',type=Path,required=True);p.add_argument('--native',type=Path,required=True);p.add_argument('--raw-compare',type=Path,required=True);p.add_argument('--historical-import',type=Path,required=True);p.add_argument('--helper',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh-output');report={**FLAGS,'terminal':'HOLD_XFX3_MODE_AWARE_LINEAGE','scope':'read-only XFX3 importer identity, exact static unoriented face and separate line endpoints; not renderer equivalence or static route admission','visualFidelity':'HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS','initialAggregatePreregGitBlob':OLD_PREREG}
 try:
  need(bpy.app.version_string=='4.3.2','blender-version');r=pin(a.scene,SCENE);native=json.loads(pin(a.native,NATIVE));raw_compare=json.loads(pin(a.raw_compare,RAW_COMPARE));historical=json.loads(pin(a.historical_import,OLD_IMPORT));need(raw_compare['terminal']=='CEIL1_XFX3_OFF_RAW_REFERENCE_PASS_ONLY'and raw_compare['newRawSha']==SCENE and raw_compare['nativeSha']==NATIVE and historical['terminal']=='PASS_XFX3_OFF_ACTUAL_IMPORT_CAMERA_REFERENCE_ONLY'and historical['source']['glb']==SCENE and historical['source']['native']==NATIVE,'prior-source-identity');pin(a.helper,HELPER);pin(Path(importer_node.__file__),PINS['node']);pin(Path(importer_mesh.__file__),PINS['mesh']);s=importlib.util.spec_from_file_location('old_bvh_helper',a.helper);base=importlib.util.module_from_spec(s);s.loader.exec_module(base)
  length,typ=struct.unpack_from('<II',r,12);need(typ==0x4e4f534a,'json-chunk');j=json.loads(r[20:20+length]);blen,btype=struct.unpack_from('<II',r,20+length);need(btype==0x004e4942 and len(r)==28+length+blen,'bin-chunk');buf=r[28+length:]
  meshes={m:raw_mesh(j,buf,m)for m in range(len(j['meshes']))if m not in LINE_NODES.values()};line_meshes={m:line_mesh(j,buf,m)for m in LINE_NODES.values()};nodes=j['nodes'];parents={}
  for i,n in enumerate(nodes):
   for ch in n.get('children',[]):need(ch not in parents,'multiple-parent');parents[ch]=i
  source_indices={i for i,n in enumerate(nodes)if 'mesh'in n};need(len(source_indices)==1086 and len(meshes)==1023 and len(nodes)==1245 and {i:nodes[i]['mesh']for i in source_indices if nodes[i]['mesh']in LINE_NODES.values()}==LINE_NODES and sorted(i for i in source_indices if nodes[i]['mesh']==1009)==EXPECTED_NODES,'raw-roster')
  bpy.ops.wm.read_factory_settings(use_empty=True);mapping={};settings=[];original=BlenderNode.create_object
  def observed(gltf,vnode_id):
   obj=original(gltf,vnode_id)
   if isinstance(vnode_id,int):need(vnode_id not in mapping,'duplicate-source-node');mapping[vnode_id]=obj
   if not settings:settings.append({'mergeVertices':gltf.import_settings.get('merge_vertices')})
   return obj
  BlenderNode.create_object=staticmethod(observed)
  try:result=bpy.ops.import_scene.gltf(filepath=str(a.scene))
  finally:BlenderNode.create_object=staticmethod(original)
  bpy.context.view_layer.update();actual=list(bpy.context.scene.objects);need(result=={'FINISHED'} and settings==[{'mergeVertices':False}],'import-settings');need(set(mapping)==set(range(len(nodes))) and {i for i,o in mapping.items()if o.type=='MESH'}==source_indices and set(actual)==set(mapping.values()),'import-object-mapping');need(not any(o.type in {'LIGHT','CAMERA'} or o.hide_render for o in actual),'scene-roster')
  deps=bpy.context.evaluated_depsgraph_get();start=base.digest(actual);C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));inv=C.inverted();world={};cache={};rows=[];issues=[];rawtotal=expectedtotal=importtotal=evaltotal=0;lines=[];rawline=importline=evalline=0;seen_fixture_ids=set();ceiling_rows=[];xfx_rows=[]
  def wm(i):
   if i not in world:
    n=nodes[i];need(not any(k in n for k in ('translation','rotation','scale')),'unexpected-trs');m=Matrix([n['matrix'][k::4]for k in range(4)])if 'matrix'in n else Matrix.Identity(4);world[i]=(wm(parents[i])@m)if i in parents else m
   return world[i]
  for i in sorted(source_indices):
   n=nodes[i];o=mapping[i];m=n['mesh'];e=o.evaluated_get(deps);role=base.object_role(o);raw_props=get_props(i,parents,nodes,KEYS);extra=get_props(i,parents,nodes,EXTRA_KEYS);actual_extra=get_actual_props(o,EXTRA_KEYS)
   transform=C@wm(i)@inv;delta=max(abs(transform[r][c]-o.matrix_world[r][c])for r in range(4)for c in range(4));edelta=max(abs(e.matrix_world[r][c]-o.matrix_world[r][c])for r in range(4)for c in range(4));role_exact=role['sourceProps']==raw_props and extra==actual_extra
   if role['sourceProps'].get('importedAssetVerifiedSha256'):seen_fixture_ids.add(role['sourceId'])
   common={'nodeIndex':i,'meshIndex':m,'object':o.name,'sourceRole':role,'sourcePropsExpected':raw_props,'extraPropsExpected':extra,'extraPropsImported':actual_extra,'roleExact':role_exact,'worldMatrixMaxAbsDeltaM':delta,'evaluatedWorldMatrixExact':edelta==0}
   if i in LINE_NODES:
    expected=line_meshes[m];got=edge_counters(o.data);egot=edge_counters(e.data);o.data.calc_loop_triangles();e.data.calc_loop_triangles();rawline+=sum(expected.values());importline+=sum(got.values());evalline+=sum(egot.values());lineok=got==expected==egot and not o.data.loop_triangles and not e.data.loop_triangles and role_exact and edelta==0 and delta<=1e-5
    lines.append({**common,'sourcePrimitiveMode':1,'rawSegments':sum(expected.values()),'importedEdges':sum(got.values()),'evaluatedEdges':sum(egot.values()),'actualFaces':len(o.data.loop_triangles),'evaluatedFaces':len(e.data.loop_triangles),'expectedEdgeEndpointSha256':digest_counter(expected),'importedEdgeEndpointSha256':digest_counter(got),'evaluatedEdgeEndpointSha256':digest_counter(egot),'exact':lineok})
    if not lineok:issues.append(i)
    continue
   raw,expected,rawfaces,raworient,dup,material=meshes[m];key=o.data.as_pointer()
   if key not in cache:cache[key]=mesh_counters(o.data)
   got,got_o=cache[key];egot,egot_o=mesh_counters(e.data)
   # Exact local float-coordinate multiset (unoriented), no tolerance or face count substitution. Transform comparison separately records float import drift, not admission.
   cnt=sum(got.values());ecnt=sum(egot.values());want=sum(expected.values());rawtotal+=raw;expectedtotal+=want;importtotal+=cnt;evaltotal+=ecnt
   row={**common,'sourcePrimitiveMode':4,'rawTriangles':raw,'uniqueIndexTriangles':want,'importTriangles':cnt,'evaluatedTriangles':ecnt,'rawUnorientedSha256':digest_counter(rawfaces),'expectedUnorientedSha256':digest_counter(expected),'actualUnorientedSha256':digest_counter(got),'evaluatedUnorientedSha256':digest_counter(egot),'rawOrientedSha256':digest_counter(raworient),'actualOrientedSha256':digest_counter(got_o),'orientedMissing':sum((raworient-got_o).values()),'orientedAdded':sum((got_o-raworient).values()),'duplicateIndexPairs':dup,'materialIndexSource':material,'materialNamesImported':[s.material.name if s.material else None for s in o.material_slots],'worldMatrixMaxAbsDeltaM':delta,'evaluatedWorldMatrixExact':edelta==0,'extraSourceTypes':{k:type(v).__name__ for k,v in role['sourceProps'].items()}}
   if got!=expected or egot!=got or egot_o!=got_o or not role_exact or cnt!=want or edelta!=0 or delta>1e-5:issues.append(i)
   if not dup and raworient!=got_o:issues.append(i)
   if dup and (sum((raworient-got_o).values())!=4 or got_o-raworient):issues.append(i)
   if role['sourceId']==CEILING_ID:ceiling_rows.append(row)
   if role['sourceId']in XFX_IDS:xfx_rows.append(row)
   rows.append(row)
  need(base.digest(actual)==start and sha(a.scene.read_bytes())==SCENE and sha(a.native.read_bytes())==NATIVE and sha(a.raw_compare.read_bytes())==RAW_COMPARE and sha(a.historical_import.read_bytes())==OLD_IMPORT,'source-mutated');need(seen_fixture_ids=={f['id']for f in native['fixtures']} and len(seen_fixture_ids)==34,'native-fixture-roster');need(len(ceiling_rows)==1 and ceiling_rows[0]['importTriangles']==12 and len(xfx_rows)==9 and {r['sourceRole']['sourceId']for r in xfx_rows}==XFX_IDS and all(r['extraPropsImported'].get('importedAssetLightState')=='off' and r['extraPropsImported'].get('importedAssetDirectCeilingHostVerified') in (True,1) and r['extraPropsImported'].get('importedAssetDirectCeilingTopElevationMm')==2740 and r['extraPropsImported'].get('importedAssetWorldBaseElevationMm')==2690 for r in xfx_rows),'ceiling-xfx-role')
  report.update({'sceneSha256':SCENE,'blenderVersion':bpy.app.version_string,'blenderBinarySha256':sha(Path(bpy.app.binary_path).read_bytes()),'importerPins':PINS,'importSettings':settings,'rawNodeCount':len(nodes),'meshNodeCount':len(source_indices),'rawMeshCount':len(meshes)+len(line_meshes),'sourceTriangleMeshNodes':len(rows),'sourceLineMeshNodes':len(lines),'rawLineSegments':rawline,'actualLineEdges':importline,'evaluatedLineEdges':evalline,'lineRows':lines,'sourceFixtureCount':len(seen_fixture_ids),'ceilingRoles':ceiling_rows,'xfxRoles':xfx_rows,'historicalImportTriangleCountReferenceOnly':historical['import']['triangles'],'historicalImportFingerprintMatches':start==historical['import']['fingerprint'],'initialErroneousMixedModeCount':191310,'rawLineIndexMiscountCorrection':24,'rawTriangleCount':rawtotal,'uniqueIndexTriangleCount':expectedtotal,'actualTriangleCount':importtotal,'evaluatedTriangleCount':evaltotal,'duplicateNodeIds':EXPECTED_NODES,'issues':sorted(set(issues)),'rows':rows,'importedFingerprint':start,'worldTransformDiagnosticBound':1e-5,'orientationCaveat':'64 inverse-winding source duplicates may be removed; 36 mode1 line segments are separate from triangle BVH and not equivalent to rendered surfaces. Equal unoriented faces do not prove material/render equivalence.'})
  if not issues and len(rows)==1083 and len(lines)==3 and rawline==importline==evalline==36 and rawtotal==191286 and expectedtotal==importtotal==evaltotal==rawtotal-4*len(EXPECTED_NODES):report['terminal']='XFX3_MODE_AWARE_UNORIENTED_SURFACE_AND_LINEAGE_PASS_ONLY'
 except Exception as e:report['issue']=str(e)
 with a.out.open('x',encoding='utf8')as f:json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False);f.write('\n')
 print(report['terminal']);return 0 if report['terminal'].endswith('PASS_ONLY')else 2
if __name__=='__main__':raise SystemExit(main())
