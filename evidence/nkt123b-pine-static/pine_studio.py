"""NKT-123B isolated pine-cover diagnostic; run only after coordinator grant.
No write/import change to actual GLB or ordinary application. Blender CPU1.
"""
import argparse, hashlib, json, sys
from pathlib import Path
import bpy
P=argparse.ArgumentParser();P.add_argument('--studio-script',type=Path,required=True);P.add_argument('--raw',type=Path,required=True);P.add_argument('--verified-audit',type=Path,required=True);P.add_argument('--out',type=Path,required=True)
a=P.parse_args(sys.argv[sys.argv.index('--')+1:])
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert h(a.studio_script)=='a53f9cf4fa057aad99829afc9dd55dd11cd5eed7036f94797a035057d57682c3'
source=a.raw/'nkt123b-near.glb'; assert h(source)=='bcbd052c3663b7f15846d05a243ddbd2953221a588452e7fc7f4d27283629e78'
assert h(a.verified_audit)=='3e49fd22432616879f7a21f14c2196efdb14d2adb77d106d0cea816055e3da87'
assert h(a.raw/'source-receipt.json')=='1da8e6123f795d7276a8dbd15098b5ed90bd1cdb7f219270d7274af55f6ef57d'
assert not a.out.exists(); a.out.mkdir(); studio=a.studio_script.read_text(); marker="views={'front':(0,-5,1.15)"
assert studio.count(marker)==1
setup,tail=studio.split(marker); tail=marker+tail
# Shader only. All original imported mesh attributes and non-target material slots untouched.
def signature(meshes):
 return hashlib.sha256(repr([(o.name,tuple(tuple(v.co) for v in o.data.vertices),tuple(tuple(p.vertices) for p in o.data.polygons),tuple(tuple(r) for r in o.matrix_world),tuple(m.name for m in o.data.materials)) for o in sorted(meshes,key=lambda o:o.name)]).encode()).hexdigest()
def apply():
 m=bpy.data.materials['pine-cover']; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); c=tuple(p.inputs['Base Color'].default_value); assert not p.inputs['Base Color'].is_linked
 g=n.new('ShaderNodeNewGeometry')
 # World-space 2D+3D noise; dimensions in meters. Broad cover faces run X on horizontal stage/shelves and Z on upright back/sides. Narrow fascia follows surface-facing rule only; original edge construction unknown.
 def noise(scale,detail):
  v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=scale;l.new(g.outputs['Position'],v.inputs[0])
  t=n.new('ShaderNodeTexNoise');t.noise_dimensions='3D';t.inputs['Scale'].default_value=1;t.inputs['Detail'].default_value=detail;t.inputs['Roughness'].default_value=.58;l.new(v.outputs['Vector'],t.inputs['Vector']);return t.outputs['Fac']
 def mix(x,y,f):
  v=n.new('ShaderNodeMixRGB');v.blend_type='MIX';v.inputs[0].default_value=f;l.new(x,v.inputs[1]);l.new(y,v.inputs[2]);return v.outputs['Color']
 hor=mix(noise((3,72,72),2),noise((10,210,210),1),.28)
 vert=mix(noise((72,72,3),2),noise((210,210,10),1),.28)
 s=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Normal'],s.inputs[0]); ab=n.new('ShaderNodeMath');ab.operation='ABSOLUTE';l.new(s.outputs['Z'],ab.inputs[0]);factor=n.new('ShaderNodeMath');factor.operation='GREATER_THAN';factor.inputs[1].default_value=.5;l.new(ab.outputs[0],factor.inputs[0])
 choose=n.new('ShaderNodeMixRGB');l.new(factor.outputs[0],choose.inputs[0]);l.new(vert,choose.inputs[1]);l.new(hor,choose.inputs[2])
 # Centered reflectance around original base, limited ±9%; no roughness, normals, exposure, finish or lighting edits.
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.interpolation='LINEAR'
 for el,fac in zip(ramp.color_ramp.elements,(.91,1.09)):el.color=tuple(min(1,max(0,z*fac)) for z in c[:3])+(1,)
 l.new(choose.outputs[0],ramp.inputs['Fac']);l.new(ramp.outputs['Color'],p.inputs['Base Color'])
 return {'material':'pine-cover','originalRGBA':list(c),'colorMultiplier':[.91,1.09],'roughnessUnchanged':True,'normalUnchanged':True,'bumpUnchanged':True,'allOtherRolesUnchanged':True,'imageTextures':0}
def material_signature(meshes):
 out=[]
 for m in sorted({m.name:m for o in meshes for m in o.data.materials}.values(),key=lambda x:x.name):
  if m.name=='pine-cover':continue
  nodes=m.node_tree.nodes
  vals=[(n.name,n.type,[(s.name,repr(s.default_value[:] if hasattr(s.default_value,'__len__') else s.default_value)) for s in n.inputs if hasattr(s,'default_value')]) for n in nodes]
  out.append((m.name,vals,[(k.from_node.name,k.from_socket.name,k.to_node.name,k.to_socket.name) for k in m.node_tree.links]))
 return hashlib.sha256(repr(out).encode()).hexdigest()
orig_argv=sys.argv[:]; all_receipts={}
for arm in ('A0','B','A1'):
 sys.argv=[orig_argv[0],'--','--raw',str(a.raw),'--near-sha256',h(source),'--verified-audit',str(a.verified_audit),'--out',str(a.out/arm)]
 env={};exec(compile(setup,str(a.studio_script),'exec'),env)
 before=signature(env['meshes']); materials=material_signature(env['meshes']); shader=apply() if arm=='B' else None;assert signature(env['meshes'])==before and material_signature(env['meshes'])==materials
 actual_tail=tail.replace("'geometryMaterialChanged':False","'geometryMaterialChanged':True") if arm=='B' else tail
 exec(compile(actual_tail,str(a.studio_script),'exec'),env)
 assert signature(env['meshes'])==before and h(source)=='bcbd052c3663b7f15846d05a243ddbd2953221a588452e7fc7f4d27283629e78'
 # Original receipt geometryMaterialChanged=False applies to source import; B local node change recorded separately.
 all_receipts[arm]={'meshSignature':before,'nonTargetMaterialSignature':materials,'shader':shader,'studioReceiptSHA256':h(a.out/arm/'receipt.json')}
sys.argv=orig_argv
assert len({r['meshSignature'] for r in all_receipts.values()})==len({r['nonTargetMaterialSignature'] for r in all_receipts.values()})==1
(a.out/'pine-diagnostic.json').write_text(json.dumps({'scope':'fictional procedural pine-cover local CG reference, not SKU finish or catalog model','originalGLBUnchanged':True,'arms':all_receipts,'originalStudioSHA256':h(a.studio_script)},indent=2)+'\n')
