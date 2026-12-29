"""Root-authorized Blender actual one-module diagnostic. No native scene/registration/export.
Same original FOS source module, camera51, studio rig fixed; A0 (empty) or B (34 CG-only props).
"""
import bpy,sys,json,hashlib,math,time,collections,argparse
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
import numpy as np
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D))
from geometry import build,stats
A=argparse.ArgumentParser();A.add_argument('--arm',choices=('A0','B','A1'),required=True);A.add_argument('--out',required=True);A.add_argument('--root-authorized-render',action='store_true');A.add_argument('--preflight-only',action='store_true')
a=A.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.root_authorized_render
O=Path(a.out);assert not O.exists();O.mkdir()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=json.loads((D/'module-static.json').read_bytes());q=json.loads((D/'visibility-v2.json').read_bytes());old=json.loads((D/'static-props-receipt.json').read_bytes())
assert sha(D/'source-near.glb')==p['sourceGLBSHA']=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc'
assert sha(D/'static-props-receipt.json')==p['sourceStaticReceiptSHA']=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'
assert p['terminal'].startswith('PASS_') and q['terminal'].startswith('PASS_') and q['visibleProps']==34 and q['newFirstHitGridSamples']==519
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(D/'source-near.glb'))
src=[o for o in s.objects if o.type=='MESH']
assert len(src)==5 and {o.name for o in src}==set(p['sourceRoleTriangles'])
def mesh_sig(objs):
 h=hashlib.sha256()
 for o in sorted(objs,key=lambda o:o.name):
  m=o.data;m.calc_loop_triangles()
  h.update(json.dumps([o.name,[list(x)for x in o.matrix_world],o.hide_render,[x.name for x in m.materials],list(len(f.vertices) for f in m.polygons)],sort_keys=True).encode())
  for v in m.vertices:h.update(np.asarray(v.co,dtype='<f4').tobytes())
  for f in m.polygons:h.update(np.asarray(list(f.vertices)+[f.material_index],dtype='<i4').tobytes())
  for m0 in m.materials:
   if m0.use_nodes:
    n=m0.node_tree.nodes.get('Principled BSDF')
    h.update(json.dumps([m0.name,list(n.inputs['Base Color'].default_value),n.inputs['Metallic'].default_value,n.inputs['Roughness'].default_value],sort_keys=True).encode())
 return h.hexdigest()
def bt(objs,labels):
 verts=[];faces=[];names=[]
 for o in objs:
  m=o.data;m.calc_loop_triangles();base=len(verts)
  verts.extend([o.matrix_world@v.co for v in m.vertices])
  for f in m.loop_triangles:faces.append(tuple(i+base for i in f.vertices));names.append(labels[o])
 return BVHTree.FromPolygons(verts,faces,all_triangles=True,epsilon=0.0),names,len(faces)
def bb(o):
 v=np.asarray([o.matrix_world@q.co for q in o.data.vertices],float);return [v.min(0).tolist(),v.max(0).tolist()]
def hit(tree,o,d,maxd):
 pt,no,ix,di=tree[0].ray_cast(o,d.normalized(),maxd)
 return None if ix is None else (tree[1][ix],pt,di)
bpy.context.view_layer.update()
source_frozen=mesh_sig(src)
labels={o:'SOURCE:'+o.name for o in src};source=bt(src,labels);assert source[2]==492
raw_roles={o.name:len(o.data.loop_triangles)for o in src};assert raw_roles==p['sourceRoleTriangles']
source_bounds=np.array([bb(o)for o in src]);assert np.allclose(source_bounds[:,0].min(0),[-.6,-.44,0],atol=2e-6) and np.allclose(source_bounds[:,1].max(0),[.6,.44,1.5],atol=2e-6)
# Material budget: shared 9 color/type bodies and 3 reusable seam/cap materials.
palette=old['paletteLinearCGEstimates'];material_cache={};mesh_cache={}
def math_node(nodes,links,op,a0,b0):
 n=nodes.new('ShaderNodeMath');n.operation=op
 for i,x in enumerate((a0,b0)):
  if hasattr(x,'node'):links.new(x,n.inputs[i])
  else:n.inputs[i].default_value=x
 return n.outputs[0]
def make_mat(name,color,rough,kind=None,band=False):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough
 if kind:
  tc=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Generated'],sep.inputs[0]);x,y,z=[sep.outputs[k] for k in ('X','Y','Z')]
  gt=lambda a,b:math_node(n,l,'GREATER_THAN',a,b)
  lt=lambda a,b:math_node(n,l,'LESS_THAN',a,b)
  mul=lambda a,b:math_node(n,l,'MULTIPLY',a,b)
  def inside(v,lo,hi):return mul(gt(v,lo),lt(v,hi))
  front=lt(y,.18);panel=mul(front,mul(inside(x,.13,.87),inside(z,.16,.83)))
  if kind=='bottle':panel=mul(inside(z,.18,.62),front) # on band shader generated Z stays full geometry
  def mix(f,A,B):
   x=n.new('ShaderNodeMixRGB');x.blend_type='MIX';l.new(f,x.inputs[0])
   for i,v in enumerate((A,B),1):
    if hasattr(v,'node'):l.new(v,x.inputs[i])
    else:x.inputs[i].default_value=(*v,1)
   return x.outputs[0]
  light=(.82,.78,.65) if kind!='bottle' else (.73,.79,.72)
  if kind=='case':light=(.66,.59,.41)
  c=mix(panel,color,light)
  bar=mul(panel,inside(z,.64 if kind!='bottle' else .49,.78 if kind!='bottle'else .58))
  c=mix(bar,c,tuple(float(v*.72)for v in color))
  l1=mul(panel,mul(lt(x,.68),inside(z,.42,.445)))
  l2=mul(panel,mul(lt(x,.59),inside(z,.33,.355)))
  stripes=math_node(n,l,'MAXIMUM',l1,l2);c=mix(stripes,c,(.13,.16,.13));l.new(c,bs.inputs['Base Color'])
  # tiny procedural micro-roughness, no image textures nor copied artwork.
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=165;noise.inputs['Detail'].default_value=2;l.new(tc.outputs['Generated'],noise.inputs['Vector'])
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.10 if kind!='bottle'else .045;bump.inputs['Distance'].default_value=.00018;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],bs.inputs['Normal'])
 return m
def mat(kind,tone,slot):
 if slot==0:
  key=kind,tone,'body'
  if key not in material_cache:
   material_cache[key]=make_mat('CG_ONLY_'+kind+'_'+tone,palette[tone],{'case':.63,'carton':.5,'pouch':.32,'bottle':.29,'lowbox':.52}[kind],kind)
 elif slot==2:
  key='bottle','label'
  if key not in material_cache:material_cache[key]=make_mat('CG_ONLY_abstract_bottle_band',(.67,.72,.62),.43,'bottle',True)
 else:
  key='seam',('kraft' if kind=='case' else 'cap'if kind=='bottle'else 'paper')
  if key not in material_cache:
   material_cache[key]=make_mat('CG_ONLY_'+key[1],{'kraft':(.43,.31,.18),'cap':(.08,.12,.10),'paper':(.78,.74,.63)}[key[1]],.58)
 return material_cache[key]
props=[];prop_rows=[]
layer=bpy.data.collections.new('CG_ONLY_OUTER_ONE_MODULE_NOT_STOCK');s.collection.children.link(layer)
# B only; A0/A1 same source and no generated appearance datablocks.
if a.arm=='B':
 for q0 in p['matchedPriorStaticTemplateIDs']:
  t=q0['template'];key=(t['archetype'],t['material']);k,mc=key
  if key not in mesh_cache:
   vv,ff,mm=build(k,old['geometryTypes'][k]['sizeMm']);m=bpy.data.meshes.new('CG_ONLY_'+k+'_'+mc);m.from_pydata(vv,[],ff);m.update();m.calc_loop_triangles();assert not m.validate(verbose=True)
   for slot in range(max(mm)+1):m.materials.append(mat(k,mc,slot))
   for f0,idx in zip(m.polygons,mm):
    f0.material_index=idx
    if k=='bottle' and len(f0.vertices)==4:f0.use_smooth=True
   mesh_cache[key]=m
  o=bpy.data.objects.new(q0['id'],mesh_cache[key]);layer.objects.link(o);o.location=tuple(v*.001 for v in t['centerLocalMm'])
  o['cgOnly']=True;o['sourceReferenceOwner']='fx-mart-gondola1-1'
  assert not any(v in o for v in ('sku','stock','assetPresetId','selectableId','price'))
  props.append(o)
 bpy.context.view_layer.update()
 for o,q0 in zip(props,p['matchedPriorStaticTemplateIDs']):
  assert np.allclose(bb(o),q0['boxM'],atol=2e-6);assert len(o.data.loop_triangles)==q0['actualNewMeshMath']['triangles']
  prop_rows.append({'id':o.name,'triangles':len(o.data.loop_triangles),'boundsM':bb(o)})
 assert len(props)==34 and len(mesh_cache)==9 and len(material_cache)<=14
else:assert not props
# Exact original source contacts checked in each arm; in B independently check actual
# generated package bottoms at the same coordinates, before optional output.
support=[]
for q0 in p['matchedPriorStaticTemplateIDs']:
 prop=next((x for x in props if x.name==q0['id']),None)
 bvt=bt([prop],{prop:prop.name}) if prop else None
 for w in q0['support']:
  pt=Vector(w['contactM']);rr=hit(source,pt+Vector((0,0,.001)),Vector((0,0,-1)),.003)
  assert rr and rr[0]=='SOURCE:deck' and (rr[1]-pt).length<=2e-6
  if bvt:
   vv=hit(bvt,pt-Vector((0,0,.001)),Vector((0,0,1)),.003)
   assert vv and vv[0]==prop.name and (vv[1]-pt).length<=2e-6
  support.append({'propId':q0['id'],'sourceRole':rr[0],'pointM':list(pt),'sourceDistanceM':rr[2],'newBottomDistanceM':vv[2]if bvt else None})
assert len(support)==170 and mesh_sig(src)==source_frozen
combined=bt(src+props,{**labels,**{o:o.name for o in props}});assert combined[2]==492+(4968 if a.arm=='B'else 0)
if props:
 bvt=bt(props,{o:o.name for o in props});pairs=source[0].overlap(bvt[0]);bad=[(source[1][i],bvt[1][k])for i,k in pairs if source[1][i]!='SOURCE:deck']
 assert not bad,bad
else:pairs=[]
# Fixed 64x64 source ownership, independent pure geometry result exact owners
# and distances on B before studio geometry added.
eye=Vector(q['camera']['eyeM']);aim=Vector(q['camera']['aimM']);F=(aim-eye).normalized();R=F.cross(Vector((0,0,1))).normalized();U=R.cross(F)
owners=[];owner_mismatch=[];max_dist=0.;counts=collections.Counter()
for x,y,expected,d0 in q['rows']:
 tx=(x+.5)*2/64-1;ty=1-(y+.5)*2/64;h=hit(combined,eye,F+R*tx*(18/51)+U*ty*(18/51),10)
 if h and h[0].startswith('CG_ONLY'):counts[h[0]]+=1
 if a.arm=='B':
  got=h[0]if h else None
  if got!=expected:owner_mismatch.append([x,y,expected,got])
  elif h and d0 is not None:max_dist=max(max_dist,abs(h[2]-d0))
 owners.append([x,y,h[0]if h else None,h[2]if h else None])
assert len(owners)==4096
if a.arm=='B':assert not owner_mismatch and max_dist<=2e-5 and len(counts)==34 and sum(counts.values())==519,(owner_mismatch[:8],max_dist,counts)
else:assert not counts
# Studio only, intentional neutral floor/backdrop, not scene architecture.
def area(name,pos,watts,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=watts;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0008));floor=bpy.context.object;floor.name='STUDIO_GROUND_NOT_PROJECT'
fm=make_mat('STUDIO_neutral',(.33,.36,.34),.64);floor.data.materials.append(fm)
area('STUDIO_key',(0,-3,4),350,3.4,(0,0,.65));area('STUDIO_fill',(3,.2,2.4),240,2.5,(0,0,.8));area('STUDIO_rim',(-2,2.5,3),300,2.6,(0,0,1))
s.world=bpy.data.worlds.new('STUDIO_world');s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.31,.34,.34,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
cd=bpy.data.cameras.new('STUDIO_camera_51mm');cam=bpy.data.objects.new('STUDIO_camera_51mm',cd);s.collection.objects.link(cam);cam.location=eye;cam.rotation_euler=(aim-eye).to_track_quat('-Z','Y').to_euler();cd.lens=51;cd.sensor_width=36;s.camera=cam
s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.seed=17;s.cycles.device='CPU';s.render.threads_mode='FIXED';s.render.threads=1
s.render.resolution_x=768;s.render.resolution_y=768;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.view_settings.view_transform='AgX';s.render.film_transparent=False
bpy.context.view_layer.update()
for o in src+props:
 for v in o.data.vertices:
  uv=world_to_camera_view(s,cam,o.matrix_world@v.co);assert 0.035<uv.x<.965 and 0.035<uv.y<.965 and uv.z>0
result={'terminal':'PREFLIGHT_FOS6_OUTER_MODULE_ACTUAL_BLENDER_GEOMETRY_ONLY','arm':a.arm,'sourceOriginalSHA':sha(D/'source-near.glb'),'sourceRoleTriangles':raw_roles,'sourceMeshSignature':source_frozen,'sourceMeshSignatureAfter':mesh_sig(src),
 'sourceOriginalTriangles':source[2],'actualCombinedTriangles':combined[2],'sourceContactWitnesses':support,'actualSourcePropBvhOverlapPairs':len(pairs),'unexpectedSourceOverlap':0,'propRows':prop_rows,
 'ownerMask64':owners,'visiblePropCount':len(counts),'newPropFirstHits':sum(counts.values()),'independentSourceOwnerMaskExact':not owner_mismatch if a.arm=='B'else None,'ownerDistanceMaxErrorM':max_dist,
 'sharedPropMeshDatablocks':len(mesh_cache),'sharedPropMaterials':len(material_cache),'textureImages':len(bpy.data.images),'camera':q['camera'],'lighting':'isolated studio, 3 area lights; not design illumination',
 'renderProfile':{'samples':48,'width':768,'height':768,'CPU1':True,'seed':17,'denoise':False,'rendered':False},'nativeMutation':False,'physicalSupportAdmission':False,'stockPriceAdmission':False,'visualAdmission':False}
assert mesh_sig(src)==source_frozen and len(bpy.data.images)==0
def save(): (O/'receipt.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
save()
if not a.preflight_only:
 dest=O/'module.png';s.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);assert dest.exists() and mesh_sig(src)==source_frozen
 result['terminal']='CAPTURED_FOS6_OUTER_MODULE_STUDIO_ONLY_HUMAN_REVIEW_PENDING';result['renderProfile']['rendered']=True
 result['renderSeconds']=time.monotonic()-t;result['imageSHA']=sha(dest)
 save()
print(result['terminal'],a.arm,result['visiblePropCount'],result['newPropFirstHits'],flush=True)
