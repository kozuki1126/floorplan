"""Root-only native imported oak material/UV mapping probe, no render or mutation."""
import bpy,sys,json,struct,hashlib
from pathlib import Path
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(P/'prereg.json')=='0579ced70f1d704155ef1133115baf1fab09b6b921a62c5dea020fe9c773c69e'
R=json.loads((P/'prereg.json').read_text());g,out=map(Path,sys.argv[sys.argv.index('--')+1:]);assert not out.exists()and H(g)==R['sourceGLBSHA']and bpy.app.version_string=='4.3.2'
I=Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender');assert H(I/'com/conversion.py')=='32495c6fa5f5a32c3c9f63c8fc3124cb6909fae417ef654ade872da5fb6b446f' and H(I/'imp/texture.py')=='793910607f00db6ff939dc018133c16426276e104bf92727383ad219c3ad413b'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(g));bpy.context.view_layer.update()
o=bpy.data.objects.get('Shell_Floor');assert o is not None and o.type=='MESH'and len(o.material_slots)==1 and len(o.data.polygons)==12
m=o.material_slots[0].material;assert m and m.use_nodes and [x for x in bpy.context.scene.objects if x.type=='MESH'and any(s.material==m for s in x.material_slots)]==[o]
uv=o.data.uv_layers.get('UVMap');assert uv is not None
top=[v for v in o.data.polygons if v.normal.z>.99];uerr=[];worldZ=[]
for face in top:
 for i in face.loop_indices:
  x,y,z=o.data.vertices[o.data.loops[i].vertex_index].co;uerr.append(max(abs(uv.data[i].uv[0]-(x+4.5)/9),abs(uv.data[i].uv[1]-(5.75-y)/11.5)));worldZ.append(float((o.matrix_world@o.data.vertices[o.data.loops[i].vertex_index].co).z))
images=[x for x in m.node_tree.nodes if x.bl_idname=='ShaderNodeTexImage'];assert len(images)==3
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
maps={};allNodes=[]
for n in images:
 im=n.image;packed=im.packed_file if im else None;sha=hashlib.sha256(packed.data).hexdigest()if packed else None
 roles=[k for k,v in R['maps'].items()if v['pngSHA']==sha];mappingLinks=list(n.inputs['Vector'].links)
 record={'node':n.name,'image':im.name if im else None,'imageSHA':sha,'size':list(im.size)if im else None,'roleCandidates':roles,'colorSpace':im.colorspace_settings.name if im else None,'extension':n.extension,'interpolation':n.interpolation,'inputLinkCount':len(mappingLinks)}
 if len(mappingLinks)==1:
  mp=mappingLinks[0].from_node;record['mappingNode']=mp.name;record['mappingType']=mp.bl_idname
  if mp.bl_idname=='ShaderNodeMapping':
   record.update({'vectorType':mp.vector_type,'location':list(mp.inputs['Location'].default_value),'rotation':list(mp.inputs['Rotation'].default_value),'scale':list(mp.inputs['Scale'].default_value),'inputUVLinks':[[z.from_node.bl_idname,getattr(z.from_node,'uv_map',None),z.from_socket.name]for z in mp.inputs['Vector'].links]})
 allNodes.append(record)
 if len(roles)==1:maps[roles[0]]=record
expectedScale=[5.,f32(6.388888888888888),1.];expectedLoc=[0.,f32(1.-6.388888888888888),0.]
gates={'soleFloorMaterial':True,'topTwoTrianglesUV':len(top)==2 and max(uerr,default=1)<1e-6 and max(abs(x)for x in worldZ)<1e-6,'threePackedSourceImages':len(maps)==3 and set(maps)==set(R['maps']),'mappingExact':len(maps)==3 and all(x.get('mappingType')=='ShaderNodeMapping'and x.get('vectorType')=='POINT'and x.get('scale')==expectedScale and x.get('location')==expectedLoc and x.get('rotation')==[0.,0.,0.] and x.get('inputUVLinks')==[['ShaderNodeUVMap','UVMap','UV']] and x['extension']=='REPEAT' and x['interpolation']=='Linear'for x in maps.values()),'roleColorSpace':len(maps)==3 and maps['albedo']['colorSpace']=='sRGB' and maps['metalRough']['colorSpace']=='Non-Color' and maps['normal']['colorSpace']=='Non-Color'}
# Explicit source graph links only; no changed node/value, no source materials altered.
result={'terminal':'PASS_P0_OAK_ACTUAL_IMPORTED_MAPPING_ONLY'if all(gates.values())else'HOLD_P0_OAK_IMPORTED_MAPPING','sourceGLBSHA':R['sourceGLBSHA'],'object':o.name,'material':m.name,'topTriangleCount':len(top),'topUVMaxAbsError':max(uerr,default=1),'worldTopZRange':[min(worldZ),max(worldZ)]if worldZ else [],'maps':allNodes,'gates':gates,'links':sorted([[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links]),'scope':'exact native imported floor UV and packed images, not renderer visual result. No source mutation or render.'}
out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));assert all(gates.values())
