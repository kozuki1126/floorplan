"""Source-only CG label-band shader recipe; no execution, geometry edit, or native asset/stock mutation."""
from __future__ import annotations
import hashlib,json,math,struct
from pathlib import Path
GLB='da3f85fc6e19c6a02cedc9e38991c180349c9e163393d9f7f5f27997d5eda60b';IMPORT='008fb3a5b02dd8f0e10b81170b97981e364265166c07ba86a1db7c67a86c180e';RENDER='5aeb233b9eaf5bb6639f5fbd3ae12695592a3cb4b52cde3845a4973153033cb6';MASK='19eee5d97e5efbb9ed3133040532890d0896e51fc3f1c1250a08e3778514f372';BODY='neutral_pet_clear_exterior_proxy';LOW=.035;HIGH=.095;LABEL_ROUGHNESS=.62;PALETTE=['#D29D53','#D29D53','#368E78','#368E78','#4C79B2','#4C79B2']
def need(v,m):
 if not v:raise ValueError(m)
def srgb_to_linear(v):
 x=v/255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def rgb_linear(hex_color):return [srgb_to_linear(int(hex_color[i:i+2],16))for i in (1,3,5)]
def geometry_signature(o):
 h=hashlib.sha256();d=o.data;h.update(d.name.encode());h.update(struct.pack('<16d',*(float(x)for row in o.matrix_world for x in row)))
 for v in d.vertices:h.update(struct.pack('<3d',*v.co))
 for p in d.polygons:h.update(struct.pack('<I',len(p.vertices)));h.update(struct.pack('<'+'I'*len(p.vertices),*p.vertices))
 for n in d.corner_normals:h.update(struct.pack('<3d',*n.vector))
 for l in d.uv_layers:
  h.update(l.name.encode())
  for q in l.data:h.update(struct.pack('<2d',*q.uv))
 return h.hexdigest()
def apply_label_material(body_objects,source_mask_path):
 """Called only inside separately permitted render driver after fresh V2 actual source proof.
 Returns restoration state. Original shared body mesh material remains untouched.
 """
 import bpy
 mask_raw=Path(source_mask_path).read_bytes();need(hashlib.sha256(mask_raw).hexdigest()==MASK,'exact source mask bytes');source_masks=json.loads(mask_raw)
 need(len(body_objects)==6 and len({o.data for o in body_objects})==1,'six shared body meshes');need(source_masks['terminal']=='SOURCE_ONLY_PET_LABEL_BAND_FIXED_ROI_READY_NO_RENDER' and source_masks['sourceAssetSha256']==GLB and source_masks['actualImportSha256']==IMPORT and source_masks['actualRenderSha256']==RENDER,'source mask provenance')
 ordered=sorted(body_objects,key=lambda o:o['cgReferenceId']);rows=source_masks['rows'];need([o['cgReferenceId']for o in ordered]==[r['actorId']for r in rows],'exact body owner order');state=[];original_data=ordered[0].data;original_data_material=original_data.materials[0]
 for o,row,hex_ in zip(ordered,rows,PALETTE):
  need(o['cgPetRole']==BODY and len(o.material_slots)==1 and o.material_slots[0].link=='DATA' and o.material_slots[0].material==original_data_material and row['labelSrgbHex']==hex_ and len(row['labelCorePixels'])>=30,'body source slot and ROI')
  m=original_data_material;need(m.use_nodes and m.surface_render_method=='BLENDED','source alpha mode');bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'source principled');bs=bs[0];old_color=tuple(bs.inputs['Base Color'].default_value);old_alpha=float(bs.inputs['Alpha'].default_value);old_rough=float(bs.inputs['Roughness'].default_value);need(not any(bs.inputs[k].is_linked for k in ('Base Color','Alpha','Roughness','Metallic','Emission Strength')) and all(abs(x-y)<1e-6 for x,y in zip(old_color[:3],(.85,.88,.88))) and abs(old_alpha-.3)<1e-6 and abs(old_rough-.22)<1e-6 and float(bs.inputs['Metallic'].default_value)==0 and float(bs.inputs['Emission Strength'].default_value)==0,'exact source material')
  before=geometry_signature(o);derived=m.copy();derived.name='CG_ONLY_unbranded_band_'+o['cgReferenceId'];nt=derived.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');nodes=nt.nodes;links=nt.links
  # Explicit world-point to actual object's local XYZ in metres; verified pure
  # translation source transform. No generated bounding-box normalization.
  geom=nodes.new('ShaderNodeNewGeometry');vt=nodes.new('ShaderNodeVectorTransform');vt.vector_type='POINT';vt.convert_from='WORLD';vt.convert_to='OBJECT';sep=nodes.new('ShaderNodeSeparateXYZ');links.new(geom.outputs['Position'],vt.inputs['Vector']);links.new(vt.outputs['Vector'],sep.inputs['Vector'])
  above=nodes.new('ShaderNodeMath');above.operation='GREATER_THAN';above.inputs[1].default_value=LOW;below=nodes.new('ShaderNodeMath');below.operation='LESS_THAN';below.inputs[1].default_value=HIGH;links.new(sep.outputs['Z'],above.inputs[0]);links.new(sep.outputs['Z'],below.inputs[0]);mask=nodes.new('ShaderNodeMath');mask.operation='MULTIPLY';links.new(above.outputs[0],mask.inputs[0]);links.new(below.outputs[0],mask.inputs[1])
  mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[1].default_value=old_color;mix.inputs[2].default_value=(*rgb_linear(hex_),1.0);links.new(mask.outputs[0],mix.inputs[0]);links.new(mix.outputs['Color'],bs.inputs['Base Color'])
  for socket,base,target in [('Alpha',old_alpha,1.0),('Roughness',old_rough,LABEL_ROUGHNESS)]:
   mul=nodes.new('ShaderNodeMath');mul.operation='MULTIPLY_ADD';mul.inputs[1].default_value=target-base;mul.inputs[2].default_value=base;links.new(mask.outputs[0],mul.inputs[0]);links.new(mul.outputs[0],bs.inputs[socket])
  # Per-object material slot only. Shared mesh data, source material and cap
  # remain identical. Material is a fictional visual sleeve, zero thickness.
  o.material_slots[0].link='OBJECT';o.material_slots[0].material=derived;need(o.data==original_data and original_data.materials[0]==original_data_material and geometry_signature(o)==before and derived.surface_render_method==m.surface_render_method,'source geometry/material data unchanged');state.append({'object':o,'originalMaterial':m,'derivedMaterial':derived,'geometrySignature':before,'actorId':row['actorId'],'bandHeightM':[LOW,HIGH],'labelSrgbHex':hex_,'labelLinearRgb':rgb_linear(hex_)})
 return state
def restore_label_material(state):
 import bpy
 for x in state:
  o=x['object'];need(o.material_slots[0].link=='OBJECT' and o.material_slots[0].material==x['derivedMaterial'] and geometry_signature(o)==x['geometrySignature'],'restore precondition');o.material_slots[0].link='DATA';need(o.material_slots[0].material==x['originalMaterial'] and geometry_signature(o)==x['geometrySignature'],'exact source restore');m=x['derivedMaterial'];need(m.users==0,'generated material no remaining assigned user');bpy.data.materials.remove(m)
