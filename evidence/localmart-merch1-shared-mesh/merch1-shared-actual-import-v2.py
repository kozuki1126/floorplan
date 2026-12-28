"""Pure standalone CG shared-mesh reference import verification. CPU1, no render, no native/ordinary export."""
import argparse,hashlib,json,pathlib,sys,importlib.util,struct
import bpy
from mathutils import Matrix,Vector
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
CAN='cc1ea9141213673228d0636e0e58c61ab5529e474e48eee49d149b40b98d7009'
B='e2067c28893c686e1fb3f47b12b59c9a63e54e058a1be972b9d52846be4e753a'
MAN='e16998322b214f3a14c8e63551b14c91407275703af260ebc1ed980a503ca4d3'
PREV='9fe0f6df5f67903e18e6d7145638b3d24f70313f1c05907ee0a4f1f38046bd9e'
BASE='c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b'
GEN='f988168cbc5f15bff85bd1297970c065a870c691'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'exact sha '+str(p));return b
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def mod(n,p,h,git=False):
 b=p.read_bytes();need((gitsha(b)if git else H(b))==h,'exact source '+str(p));s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def vec(z):return list(map(float,z))
def mtx(o):return [float(x)for row in o.matrix_world for x in row]
def bounds(o):
 p=[o.matrix_world@q.co for q in o.data.vertices];return [min(x[i]for x in p)for i in range(3)]+[max(x[i]for x in p)for i in range(3)]
def local_mesh_snapshot(o):
 d=o.data;d.calc_loop_triangles();h=hashlib.sha256()
 for v in d.vertices:h.update(struct.pack('<3d',*v.co))
 for p in d.polygons:h.update(struct.pack('<I',len(p.vertices)));h.update(struct.pack('<'+'I'*len(p.vertices),*p.vertices));h.update(struct.pack('<II',p.material_index,int(p.use_smooth)))
 for n in d.corner_normals:h.update(struct.pack('<3d',*n.vector))
 for l in d.uv_layers:
  h.update(l.name.encode())
  for q in l.data:h.update(struct.pack('<2d',*q.uv))
 return dict(sha256=h.hexdigest(),vertices=len(d.vertices),polygons=len(d.polygons),triangles=len(d.loop_triangles),cornerNormalCount=len(d.corner_normals),uvLayers=[l.name for l in d.uv_layers])
def world_mesh_snapshot(o):
 d=o.data;h=hashlib.sha256()
 for v in d.vertices:h.update(struct.pack('<3d',*(o.matrix_world@v.co)))
 nmat=o.matrix_world.to_3x3().inverted().transposed()
 for n in d.corner_normals:h.update(struct.pack('<3d',*(nmat@n.vector)))
 return h.hexdigest()
def pbr(o):
 need(len(o.material_slots)==1,'one material slot')
 mat=o.material_slots[0].material;bs=[n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1 and mat.name=='neutral_aluminum_satin_reference','neutral material')
 b=bs[0]
 vals=dict(role=mat.name,baseColor=vec(b.inputs['Base Color'].default_value),metallic=float(b.inputs['Metallic'].default_value),roughness=float(b.inputs['Roughness'].default_value),emission=float(b.inputs['Emission Strength'].default_value),alpha=float(b.inputs['Alpha'].default_value))
 need(not any(b.inputs[k].is_linked for k in ('Base Color','Metallic','Roughness','Emission Strength','Alpha')) and max(abs(x-y)for x,y in zip(vals['baseColor'],[.48,.49,.50,1]))<=1e-6 and abs(vals['metallic']-.85)<1e-6 and abs(vals['roughness']-.38)<1e-6 and vals['emission']==0 and vals['alpha']==1,'exact source PBR')
 return vals
def snapshot(objects,manifest,prev,base):
 need(len(objects)==8 and len({o.name for o in objects})==8 and all(o.type=='MESH' and o.parent is None and not o.hide_render for o in objects),'eight independent visible mesh object nodes')
 need(len({o.data for o in objects})==len({o.material_slots[0].material for o in objects})==1,'one actual imported shared mesh/material')
 rows=[]
 for z,old in zip(manifest['actors'],prev['actors']):
  o=next(q for q in objects if q.name==z['actorId']);need(old['id']==z['actorId'],'exact historical ID')
  expected=mtx(o);bb=bounds(o);need(expected==old['matrix'] and bb==old['boundsM'],'exact prior actual transform/bounds '+o.name)
  loc=vec(o.matrix_world.translation);want=[struct.unpack('<f',struct.pack('<f',x))[0]for x in z['blenderTranslationMeters']];need(loc==want,'exact IEEE754 Blender float32 manifest translation')
  local=local_mesh_snapshot(o);need(local['triangles']==860,'source 860 tris')
  rows.append(dict(id=o.name,matrix=expected,boundsM=bb,local=local,worldMeshNormalSha=world_mesh_snapshot(o),pbr=pbr(o)))
 need(len({q['local']['sha256']for q in rows})==1 and len({q['worldMeshNormalSha']for q in rows})==8,'same local mesh; different world instances')
 need(all(q['pbr']==rows[0]['pbr']for q in rows),'shared source material identical')
 return dict(rows=rows,meshDataCount=1,materialCount=1,trianglesOneMesh=860,instances=8,baseDigest=base.digest(objects))
def main():
 p=argparse.ArgumentParser()
 for k in ('can','shared','manifest','previous','pureDriver','base','out'):p.add_argument('--'+k,type=P,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');r=dict(terminal='HOLD',scope='Standalone actual shared-mesh CG reference import only, no room integration/render/native/registry/stock/product/price/support/cooling or performance certification.')
 try:
  need(bpy.app.version_string=='4.3.2','exact Blender')
  raw=read(a.can,CAN);shared=read(a.shared,B);mb=read(a.manifest,MAN);manifest=json.loads(mb);prev=json.loads(read(a.previous,PREV))
  pure=mod('pure',a.pureDriver,GEN,True);base=mod('base',a.base,BASE)
  want,proof=pure.generate(raw,mb);need(want==shared and proof['terminal']=='PASS_PURE_STANDALONE_CG_REFERENCE_GLB_SHARED_MESH_ONLY_NOT_NATIVE_OR_RENDERED','exact pure candidate bytes and source BIN/accessors')
  need(prev['terminal']=='PASS_LOCALMART_MERCH1_ACTOR_IMPORT_AND_REFRIGERATION_CAMERA_REFERENCE_ONLY'and prev['actorManifestSha']==MAN and prev['canSha']==CAN and len(prev['actors'])==8,'exact existing scene actor proof')
  # A: independent reproduce the exact prior actor import/clone method, isolated.
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.can));scene=bpy.context.scene
  need(len(scene.objects)==1,'isolated source can import');can=scene.objects[0];need(can.get('referenceId')=='neutral-can-dia66-h122-art-only-v1','source ID')
  actors=[]
  for i,z in enumerate(manifest['actors']):
   o=can if i==0 else can.copy()
   if i:scene.collection.objects.link(o)
   o.name=z['actorId'];o['cgReferenceId']=z['actorId'];o['cgOnly']=True;o.matrix_world=Matrix.Translation(Vector(z['blenderTranslationMeters']));actors.append(o)
  bpy.context.view_layer.update();A=snapshot(actors,manifest,prev,base);r['A']=A
  need(A['baseDigest']==prev['actorFingerprint'],'old actual actor digest exact isolated reproduction')
  # B: one import, no object-copy repair.
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.shared));scene=bpy.context.scene;bpy.context.view_layer.update()
  actors=list(scene.objects);need(len(actors)==8 and not any(o.type in ('CAMERA','LIGHT')for o in actors),'actual candidate object roster')
  need(all(o.get('cgReferenceActorId')==o.name and o.get('cgOnly') in (True,1) and o.get('sourceNearSha256')==CAN and o.get('referenceId')=='neutral-can-dia66-h122-art-only-v1' for o in actors),'actual candidate semantic actor IDs')
  BB=snapshot(actors,manifest,prev,base);r['B']=BB;need(BB==A,'actual A/B mesh normals material transforms and source actor digest exact')
  r.update(dict(terminal='PASS_ACTUAL_STANDALONE_CG_SHARED_MESH_IMPORT_ONLY_NOT_RENDERED',pureProof=proof,priorSceneReceiptSha=PREV,sourceCanSha=CAN,sharedSha=B,manifestSha=MAN,actualActorDigest=A['baseDigest'],sourceAndCandidateBytesUnchanged=H(a.can.read_bytes())==CAN and H(a.shared.read_bytes())==B,rendered=False))
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
