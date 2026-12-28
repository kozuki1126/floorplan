#!/usr/bin/env python3
"""Exact historical MUGI 64/512/64 source crop, capture only actual true float guides; no filtering."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=P('/tmp/mugi-xfx-crop-convergence-v2-prereg/studio.py')
assert H(old)=='bfc92d0a33c1496ad1207b36fd1988cbe947dcb6e2b466116801eb73b51cd723'
s=old.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
# Preserve original file path semantics for pinned camera and source-ray probes.
rep("scene.render.use_border=True;scene.render.use_crop_to_border=True",r"""# Exact original crop graph, add only three identity-output capture sockets in ALL arms.
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-v2-actual/comparison.json'))=='4e5152bd7676ab8ad03084a4d2c97134c5524802811571c556a559dceb742178'
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-v2-actual/source-ray-pixels.json'))=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687'
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-v2-actual/receipt.json'))=='ac9ef05102ac9a710b559ff37b0452f655c9151d7fca9c3298c88554c5405647'
guide_nodes={}
for socket,name in [('Image','beauty'),('Denoising Albedo','albedo'),('Denoising Normal','normal')]:
 assert socket in rl.outputs and rl.outputs[socket].enabled
 n=tree.nodes.new('CompositorNodeOutputFile');n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=name+'-';tree.links.new(rl.outputs[socket],n.inputs[0]);guide_nodes[name]=n
assert len(tree.links)==4 and not scene.cycles.use_denoising
scene.render.use_border=True;scene.render.use_crop_to_border=True""")
rep("for name,(x0,y0,x1,y1) in regions.items():\n scene.render.border_min_x", "for name,(x0,y0,x1,y1) in regions.items():\n if name!='glass':continue # source ray proof for both original regions stays exact; only glass capture\n scene.render.border_min_x")
rep("  f=out/(name+'-'+arm+'.png');scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)",r"""  gdir=out/(name+'-'+arm+'-guides');assert not gdir.exists();gdir.mkdir()
  for n in guide_nodes.values():n.base_path=str(gdir)
  f=out/(name+'-'+arm+'.png');scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
  guide_rows=[]
  for kind in ('beauty','albedo','normal'):
   gp=gdir/f'{kind}-{scene.frame_current:04d}.exr';assert gp.is_file() and gp.stat().st_size>100
   with gp.open('rb')as gf:assert gf.read(4)==b'\x76\x2f\x31\x01'
   guide_rows.append({'kind':kind,'file':str(gp.relative_to(out)),'sha256':H(gp),'bytes':gp.stat().st_size})
  assert len(list(gdir.iterdir()))==3""")
rep("'actualCropDimensions':[x1-x0,y1-y0],'renderBorderReadback':values,'sourceUnchanged':True}","'actualCropDimensions':[x1-x0,y1-y0],'renderBorderReadback':values,'sourceUnchanged':True,'trueFloatGuideFiles':guide_rows}")
rep("proof.update(terminal='MUGI_XFX_RAW_CROP_CONVERGENCE_ACTUAL_COMPARE_PENDING',sourceSupplementaryFinal=supplementary(imported));save();print(proof['terminal'],flush=True)","proof.update(terminal='MUGI_GLASS_TRUE_GUIDE_CROP_CAPTURE_RANGE_PENDING',sourceSupplementaryFinal=supplementary(imported),scope='historical glass-only crop source exact, 64/512/64 spp across all arms, 3 true compositor guide sockets, no denoise/filter; prior full guide/whole crop HOLD retained');save();print(proof['terminal'],flush=True)")
# New local closure-only diagnostic on exact prior captured driver composition.
rep("def supplementary(objects,normalize_target=False):","def supplementary(objects,normalize_target=False,normalize_roughness=False):")
rep("else stable(q.default_value)))","else stable(closure_original if normalize_roughness and q.as_pointer()==closure_socket.as_pointer() else q.default_value)))")
rep("def digest():","def digest(normalize_roughness=False):")
rep("v=s.default_value;h.update(","v=closure_original if normalize_roughness and s.as_pointer()==closure_socket.as_pointer() else s.default_value;h.update(")
# Actual source ownership and exact single socket before any A0/B. No change to original material.
rep("# Integer-safe border locations:",r"""# Closure preflight: actual raw and Blender owner/slot identity, one unlinked Roughness socket, no shared unrelated users.
priorGuide=pathlib.Path('/tmp/mugi-glass-true-guide-crop-actual-v1');priorAudit=pathlib.Path('/tmp/mugi-glass-true-guide-crop-audit-v1.json')
assert H(priorGuide/'receipt.json')=='ce011ad283d88893cc6262581790b55b576846ee0d4c2c5807abac650550a1ef'
assert H(priorAudit)=='ac7d7ce00ecbf6d244eaa90ffbf4cf4153911dc8ab5e8ad5a753115ce3517760'
priorGuideRec=json.loads((priorGuide/'receipt.json').read_text());priorGuideAudit=json.loads(priorAudit.read_text())
assert priorGuideAudit['terminal']=='HOLD_GLASS_CROP_ALBEDO_RANGE_PERSISTS_AT_512SPP' and priorGuideAudit['allFloatGuideA0A1Exact']
assert priorGuideAudit['arms']['A0']['albedo']['outOfRangePixels']==233 and priorGuideAudit['arms']['B']['albedo']['outOfRangePixels']==296
rawd=glb.read_bytes();assert hashlib.sha256(rawd).hexdigest()=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
jn=struct.unpack_from('<I',rawd,12)[0];gj=json.loads(rawd[20:20+jn]);del rawd
assert [i for i,m0 in enumerate(gj['meshes'])if any(q.get('material')==200 for q in m0['primitives'])]==[815]
assert [i for i,n0 in enumerate(gj['nodes'])if n0.get('mesh')==815]==[837]
assert gj['nodes'][837]['mesh']==815 and 837 in gj['nodes'][836]['children'] and gj['nodes'][836]['extras']['selectableId']==window_id
m0=gj['materials'][200];assert m0['name']=='透明ガラス' and m0['extras']['materialDefinitionId']=='mat_glass_clear' and m0['pbrMetallicRoughness']['roughnessFactor']==.12
assert m0['alphaMode']=='BLEND' and m0['extensions']['KHR_materials_transmission']['transmissionFactor']==.9047999999999999
target=bpy.data.objects.get('Mesh_815');assert target is not None and target in imported and target.type=='MESH'and ancestor_value(target,'selectableId')==window_id
assert len(target.material_slots)==1 and target.material_slots[0].material is not None
mat=target.material_slots[0].material;assert mat.name=='透明ガラス' and mat.use_nodes and mat.node_tree is not None
users=[(o.name,i)for o in bpy.data.objects if o.type=='MESH'for i,sl in enumerate(o.material_slots)if sl.material==mat]
assert users==[('Mesh_815',0)],('unrelated/shared owner HOLD',users)
mesh_users=[(me.name,i)for me in bpy.data.meshes for i,mm in enumerate(me.materials)if mm==mat]
assert mesh_users==[(target.data.name,0)] and target.data.users==1,('unrelated/shared mesh data HOLD',mesh_users)
principled=[n for n in mat.node_tree.nodes if n.bl_idname=='ShaderNodeBsdfPrincipled'];assert len(principled)==1
node=principled[0];sockets=[q for q in node.inputs if q.name=='Roughness'];assert len(sockets)==1
closure_socket=sockets[0];assert not closure_socket.is_linked and not any(l.to_socket==closure_socket for l in mat.node_tree.links)
closure_original=float(closure_socket.default_value);assert struct.pack('<f',closure_original)==struct.pack('<f',.12),'actual imported Roughness .12 only'
assert digest(True)==initial and supplementary(imported,normalize_roughness=True)==supp_initial
assert H(glb)==priorGuideRec['sourceGLBSHA']
# Keep actual graph/sockets audit descriptive and strict all other original graph fingerprints.
def closure_graph():
 return {'material':mat.name,'materialUsers':users,'meshUsers':mesh_users,'node':node.name,'nodeType':node.bl_idname,'socket':closure_socket.name,'isLinked':bool(closure_socket.is_linked),'roughness':float(closure_socket.default_value),'roughnessF32Hex':struct.pack('<f',float(closure_socket.default_value)).hex(),'targetOwner':window_id,'targetObject':target.name,'targetMesh':target.data.name}
proof['closurePreflight']={'rawNode':837,'rawMesh':815,'rawMaterial':200,'rawMaterialSource':m0,'actual':closure_graph(),'rawMaterialOnlyOneMesh':True,'actualUniqueObjectAndMeshUsers':True,'normalization':'existing digest and supplementary substitute original value for exact pointer-identified target socket only; every other field exact','priorTrueGuideAuditSHA':H(priorAudit),'priorTrueGuideCaptureReceiptSHA':H(priorGuide/'receipt.json')}
save()
# Stdlib tiny independent decoder verifies current controls against prior actual before B.
import importlib.util
dp=pathlib.Path('/tmp/mugi-closure-crop-control-decoder-v1.py');assert H(dp)=='aff4da8298d24955102a59a1ef757b434e615f161f51c959d44fbe7413dbfe6e'
ds=importlib.util.spec_from_file_location('closure_control_decoder',dp);decoder=importlib.util.module_from_spec(ds);ds.loader.exec_module(decoder)
def prior_control_exact(arm,f,guide_rows):
 prev=next(a for a in priorGuideRec['arms']if a['arm']==arm)
 pp=priorGuide/prev['file'];assert H(pp)==prev['sha256']
 decoded=decoder.png_rgb(f);assert decoder.H(decoded)=='e3f7ebb0c012941a6b0c1256d40721efe6ad85c93f618951c9daf5585dde64c9' and decoded==decoder.png_rgb(pp),'prior actual decoded control crop exact'
 checks={}
 for g in guide_rows:
  k=g['kind'];pg=next(x for x in prev['trueFloatGuideFiles']if x['kind']==k);gp=priorGuide/pg['file'];assert H(gp)==pg['sha256']
  v=decoder.exr_float(out/g['file'],k);assert v==decoder.exr_float(gp,k)and decoder.H(v)==priorGuideAudit['arms'][arm][k]['floatSHA'],'prior actual float guide exact '+k
  checks[k]=decoder.H(v)
 return {'decodedRGBSHA':decoder.H(decoded),'floatSHAs':checks,'allHistoricalControlBytesExact':True}
def closure_guard(arm):
 assert target in imported and target.material_slots[0].material==mat and not closure_socket.is_linked and not any(l.to_socket==closure_socket for l in mat.node_tree.links)
 assert [(o.name,i)for o in bpy.data.objects if o.type=='MESH'for i,sl in enumerate(o.material_slots)if sl.material==mat]==users
 assert [(me.name,i)for me in bpy.data.meshes for i,mm in enumerate(me.materials)if mm==mat]==mesh_users and target.data.users==1
 assert struct.pack('<f',float(closure_socket.default_value))==struct.pack('<f',.30 if arm=='B'else closure_original)
 assert digest(True)==initial and supplementary(imported,normalize_roughness=True)==supp_initial and scene_lights()==actual_rig and H(glb)==priorGuideRec['sourceGLBSHA']
 ordinary=digest();extra=supplementary(imported)
 assert (ordinary!=initial and extra!=supp_initial)if arm=='B'else(ordinary==initial and extra==supp_initial)
 return {'actual':closure_graph(),'unnormalizedDigest':ordinary,'unnormalizedSupplementary':extra,'normalizedDigest':initial,'normalizedSupplementary':supp_initial,'rawSourceUnchanged':True,'otherSourceGraphExact':True}
# Integer-safe border locations:""")
rep("for arm,sp in [('A0',64),('B',512),('A1',64)]:","for arm,sp in [('A0',64),('B',64),('A1',64)]:")
rep("  bpy.context.view_layer.update();assert digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig\n  gdir=",r"""  if arm=='B':assert proof['arms'][0]['historicalControl']['allHistoricalControlBytesExact']
  closure_socket.default_value=.30 if arm=='B'else closure_original
  bpy.context.view_layer.update();beforeClosure=closure_guard(arm)
  gdir=""")
rep("  assert f.stat().st_size>100 and digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig",r"""  assert f.stat().st_size>100
  afterClosure=closure_guard(arm);assert beforeClosure==afterClosure
  historicalControl=None if arm=='B'else prior_control_exact(arm,f,guide_rows)
  # Restore immediately after B; no altered material ever saved or reused for source beauty.
  closure_socket.default_value=closure_original;bpy.context.view_layer.update()
  restored=closure_guard('A0')
  assert restored['unnormalizedDigest']==initial and restored['unnormalizedSupplementary']==supp_initial""")
rep("'sourceUnchanged':True,'trueFloatGuideFiles':guide_rows}","'sourceRawUnchanged':True,'nonTargetSourceGraphExact':True,'trueFloatGuideFiles':guide_rows,'closureBefore':beforeClosure,'closureAfter':afterClosure,'restoredOriginalAfterCapture':True,'historicalControl':historicalControl}")
rep("terminal='MUGI_GLASS_TRUE_GUIDE_CROP_CAPTURE_RANGE_PENDING'","terminal='MUGI_GLASS_CLOSURE_ROUGHNESS_CROP_CAPTURE_PENDING'")
rep("scope='historical glass-only crop source exact, 64/512/64 spp across all arms, 3 true compositor guide sockets, no denoise/filter; prior full guide/whole crop HOLD retained'","scope='private glass Roughness .12/.30/.12 socket only, all64spp, exact source/rig/camera; actual true guides only; rougher B appearance allowed, never B guides for original beauty; prior guide HOLD retained'")
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})
