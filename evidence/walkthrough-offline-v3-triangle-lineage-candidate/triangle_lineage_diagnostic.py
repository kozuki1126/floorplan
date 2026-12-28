#!/usr/bin/env python3
"""Read-only instrumented glTF import, no geometry mutation, no render/admission."""
import argparse,collections,hashlib,importlib.util,json,math,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Matrix
from io_scene_gltf2.blender.imp.node import BlenderNode
from io_scene_gltf2.blender.imp import mesh as importer_mesh
import io_scene_gltf2.blender.imp.node as importer_node
SCENE='12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701'
HELPER='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
PINS={'node':'1ae1b9339efc7f4137af9d7eaf31b2dc4ccd51da4e2324bc9d52871f3f815891','mesh':'809519d2b00ccc17646f9747d4d8de8f518ecedd4d7c4e4ab498fc2f93b69978'}
EXPECTED_NODES=[1062,1069,1076,1083,1097,1104,1111,1118,1132,1139,1146,1153,1167,1174,1181,1188]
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
def raw_mesh(j,buf,m):
 ps=j['meshes'][m]['primitives'];need(len(ps)==1,'primitive-count');p=ps[0];need(p.get('mode',4)==4,'triangle-mode')
 xyz=[(x,-z,y)for x,y,z in accessor(j,buf,p['attributes']['POSITION'],'VEC3')];ix=[a[0]for a in accessor(j,buf,p['indices'],'SCALAR')]if 'indices'in p else list(range(len(xyz)))
 need(len(ix)%3==0 and all(0<=i<len(xyz)for i in ix),'index-bounds');groups=collections.defaultdict(list);raw=collections.Counter();orient=collections.Counter();unique=collections.Counter()
 for n,t in enumerate(zip(ix[::3],ix[1::3],ix[2::3])):
  need(len(set(t))==3,'repeated-index');k=tuple(sorted(t));vv=[xyz[i]for i in t];key=triangle(vv);raw[key]+=1;orient[oriented(vv)]+=1
  if k not in groups:unique[key]+=1
  groups[k].append([n,list(t)])
 dup=[v for v in groups.values()if len(v)>1];need((m==1004 and dup==EXPECTED_PAIRS)or(m!=1004 and not dup),'raw-duplicate-pair-drift')
 return len(ix)//3,unique,raw,orient,dup,p['material']
def mesh_counters(mesh):
 mesh.calc_loop_triangles();u=collections.Counter();o=collections.Counter()
 for t in mesh.loop_triangles:
  vv=[mesh.vertices[i].co for i in t.vertices];u[triangle(vv)]+=1;o[oriented(vv)]+=1
 return u,o
def main():
 p=argparse.ArgumentParser();p.add_argument('--scene',type=Path,required=True);p.add_argument('--helper',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh-output');report={**FLAGS,'terminal':'HOLD_TRIANGLE_LINEAGE','scope':'read-only importer identity and static unoriented face-set comparison; not renderer equivalence or static route admission'}
 try:
  need(bpy.app.version_string=='4.3.2','blender-version');r=pin(a.scene,SCENE);pin(a.helper,HELPER);pin(Path(importer_node.__file__),PINS['node']);pin(Path(importer_mesh.__file__),PINS['mesh']);s=importlib.util.spec_from_file_location('old_bvh_helper',a.helper);base=importlib.util.module_from_spec(s);s.loader.exec_module(base)
  length,typ=struct.unpack_from('<II',r,12);need(typ==0x4e4f534a,'json-chunk');j=json.loads(r[20:20+length]);blen,btype=struct.unpack_from('<II',r,20+length);need(btype==0x004e4942 and len(r)==28+length+blen,'bin-chunk');buf=r[28+length:]
  meshes={m:raw_mesh(j,buf,m)for m in range(len(j['meshes']))};nodes=j['nodes'];parents={}
  for i,n in enumerate(nodes):
   for ch in n.get('children',[]):need(ch not in parents,'multiple-parent');parents[ch]=i
  source_indices={i for i,n in enumerate(nodes)if 'mesh'in n};need(len(source_indices)==1070 and len(meshes)==1016 and sorted(i for i in source_indices if nodes[i]['mesh']==1004)==EXPECTED_NODES,'raw-roster')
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
  deps=bpy.context.evaluated_depsgraph_get();start=base.digest(actual);C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));inv=C.inverted();world={};cache={};rows=[];issues=[];rawtotal=expectedtotal=importtotal=evaltotal=0
  def wm(i):
   if i not in world:
    n=nodes[i];need(not any(k in n for k in ('translation','rotation','scale')),'unexpected-trs');m=Matrix([n['matrix'][k::4]for k in range(4)])if 'matrix'in n else Matrix.Identity(4);world[i]=(wm(parents[i])@m)if i in parents else m
   return world[i]
  for i in sorted(source_indices):
   n=nodes[i];o=mapping[i];m=n['mesh'];raw,expected,rawfaces,raworient,dup,material=meshes[m];key=o.data.as_pointer()
   if key not in cache:cache[key]=mesh_counters(o.data)
   got,got_o=cache[key];e=o.evaluated_get(deps);egot,egot_o=mesh_counters(e.data);role=base.object_role(o);props={};cur=i
   while True:
    for k in KEYS:
     val=nodes[cur].get('extras',{}).get(k)
     if k not in props and isinstance(val,(str,int,float,bool)):props[k]=val
    if cur not in parents:break
    cur=parents[cur]
   # Exact local float-coordinate multiset (unoriented), no tolerance or face count substitution. Transform comparison separately records float import drift, not admission.
   transform=C@wm(i)@inv;delta=max(abs(transform[r][c]-o.matrix_world[r][c])for r in range(4)for c in range(4));edelta=max(abs(e.matrix_world[r][c]-o.matrix_world[r][c])for r in range(4)for c in range(4));cnt=sum(got.values());ecnt=sum(egot.values());want=sum(expected.values());rawtotal+=raw;expectedtotal+=want;importtotal+=cnt;evaltotal+=ecnt
   row={'nodeIndex':i,'meshIndex':m,'object':o.name,'sourceRole':role,'sourcePropsExpected':props,'roleExact':role['sourceProps']==props,'rawTriangles':raw,'uniqueIndexTriangles':want,'importTriangles':cnt,'evaluatedTriangles':ecnt,'rawUnorientedSha256':digest_counter(rawfaces),'expectedUnorientedSha256':digest_counter(expected),'actualUnorientedSha256':digest_counter(got),'evaluatedUnorientedSha256':digest_counter(egot),'rawOrientedSha256':digest_counter(raworient),'actualOrientedSha256':digest_counter(got_o),'orientedMissing':sum((raworient-got_o).values()),'orientedAdded':sum((got_o-raworient).values()),'duplicateIndexPairs':dup,'materialIndexSource':material,'materialNamesImported':[s.material.name if s.material else None for s in o.material_slots],'worldMatrixMaxAbsDeltaM':delta,'evaluatedWorldMatrixExact':edelta==0,'extraSourceTypes':{k:type(v).__name__ for k,v in role['sourceProps'].items()}}
   if got!=expected or egot!=got or egot_o!=got_o or role['sourceProps']!=props or cnt!=want or edelta!=0 or delta>1e-5:issues.append(i)
   if not dup and raworient!=got_o:issues.append(i)
   if dup and (sum((raworient-got_o).values())!=4 or got_o-raworient):issues.append(i)
   rows.append(row)
  need(base.digest(actual)==start and sha(a.scene.read_bytes())==SCENE,'source-mutated')
  report.update({'sceneSha256':SCENE,'blenderVersion':bpy.app.version_string,'blenderBinarySha256':sha(Path(bpy.app.binary_path).read_bytes()),'importerPins':PINS,'importSettings':settings,'rawNodeCount':len(nodes),'meshNodeCount':len(source_indices),'rawMeshCount':len(meshes),'rawTriangleCount':rawtotal,'uniqueIndexTriangleCount':expectedtotal,'actualTriangleCount':importtotal,'evaluatedTriangleCount':evaltotal,'duplicateNodeIds':EXPECTED_NODES,'issues':sorted(set(issues)),'rows':rows,'importedFingerprint':start,'worldTransformDiagnosticBound':1e-5,'orientationCaveat':'64 inverse-winding source duplicates may be removed; equal unoriented faces do not prove material/render equivalence'})
  if not issues and rawtotal==187018 and expectedtotal==importtotal==evaltotal==rawtotal-4*len(EXPECTED_NODES):report['terminal']='OFFLINE_V3_UNORIENTED_TRIANGLE_LINEAGE_PASS_ONLY'
 except Exception as e:report['issue']=str(e)
 with a.out.open('x',encoding='utf8')as f:json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False);f.write('\n')
 print(report['terminal']);return 0 if report['terminal'].endswith('PASS_ONLY')else 2
if __name__=='__main__':raise SystemExit(main())
