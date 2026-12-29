"""Root-only CG pouch effective material-slot variant; no mesh, object transform, source or stock changes."""
import hashlib,json
from pathlib import Path as P
import bpy
D=P('/tmp/fos6-pouch-family-v1');H=lambda b:hashlib.sha256(b).hexdigest();A=json.loads((D/'source-audit.json').read_bytes());assert H((D/'source-audit.json').read_bytes())=='5fe2f2b19214aadc442beed6b1804bba570da974e07afad144c25ca7db1ba921';T={x['id']:x for x in A['targets']};assert len(T)==28 and A['targetCount']==28
palette={'slate':(.19,.29,.40),'ochre':(.45,.25,.095)}
def roster(scene):
 out={}
 for o in scene.objects:
  if o.type=='MESH':out[o.name]=[[s.link,s.material.name if s.material else None]for s in o.material_slots]
 return out
def install(scene,arm):
 assert arm in ('A0','B','A1');old=roster(scene);expected=json.loads(json.dumps(old));variants={};dataBefore={}
 for k,v in T.items():
  o=scene.objects[k];assert o.name==o['cgPropId']==k and o['cgSourceOwner']==v['owner']and o.data.name==v['mesh']and len(o.material_slots)==1 and old[k]==[['DATA',v['originalDataSlot']]];m=o.data.materials[0];assert m.name==v['originalDataSlot']and m.use_nodes and m.node_tree is not None;bs=m.node_tree.nodes.get('Principled BSDF');assert bs and not bs.inputs['Base Color'].is_linked and not bs.inputs['Roughness'].is_linked and not bs.inputs['Metallic'].is_linked and abs(bs.inputs['Roughness'].default_value-.65)<1e-6 and bs.inputs['Metallic'].default_value==0 and max(abs(x-y)for x,y in zip(bs.inputs['Base Color'].default_value,(*palette[v['base']],1.)))<1e-6
  dataBefore[o.data.name]=m.name
  if arm!='B':continue
  if v['variant']not in variants:
   assert bpy.data.materials.get(v['variant']) is None;new=m.copy();new.name=v['variant'];assert new.node_tree!=m.node_tree;nt=new.node_tree;bs=nt.nodes.get('Principled BSDF');lo,hi=v['band'];col=palette[v['base']];factor=v['factor'];assert all(0<=z*factor<=1 for z in col)
   tex=nt.nodes.new('ShaderNodeTexCoord');tex.name='Pouch local generated coordinates';sep=nt.nodes.new('ShaderNodeSeparateXYZ');sep.name='Pouch local height';nt.links.new(tex.outputs['Generated'],sep.inputs[0]);a=nt.nodes.new('ShaderNodeMath');a.name='Family lower threshold';a.operation='GREATER_THAN';a.inputs[1].default_value=lo;nt.links.new(sep.outputs['Z'],a.inputs[0]);b=nt.nodes.new('ShaderNodeMath');b.name='Family upper threshold';b.operation='LESS_THAN';b.inputs[1].default_value=hi;nt.links.new(sep.outputs['Z'],b.inputs[0]);mul=nt.nodes.new('ShaderNodeMath');mul.name='Family bounded film pigment';mul.operation='MULTIPLY';nt.links.new(a.outputs[0],mul.inputs[0]);nt.links.new(b.outputs[0],mul.inputs[1]);mix=nt.nodes.new('ShaderNodeMixRGB');mix.name='Unbranded family band';mix.inputs[1].default_value=(*col,1.);mix.inputs[2].default_value=tuple(z*factor for z in col)+(1.,);nt.links.new(mul.outputs[0],mix.inputs[0]);nt.links.new(mix.outputs[0],bs.inputs['Base Color']);assert not any(getattr(n,'image',None)for n in nt.nodes);variants[v['variant']]=new
  slot=o.material_slots[0];slot.link='OBJECT';slot.material=variants[v['variant']];expected[k]=[['OBJECT',v['variant']]];assert o.data.materials[0]==m
 assert len(variants)==(4 if arm=='B'else 0);bpy.context.view_layer.update()
 def matfp(v):
  nodes=[]
  for n in sorted(v.node_tree.nodes,key=lambda x:x.name):
   sockets=[]
   for x in n.inputs:
    if hasattr(x,'default_value'):
     q=x.default_value;sockets.append([x.name,str(tuple(q)if hasattr(q,'__len__')and not isinstance(q,str)else q)])
   nodes.append([n.name,n.bl_idname,sockets,str(getattr(n,'operation','')),str(getattr(n,'blend_type',''))])
  links=sorted([x.from_node.name,x.from_socket.name,x.to_node.name,x.to_socket.name]for x in v.node_tree.links)
  return H(json.dumps([nodes,links],sort_keys=True,separators=(',',':')).encode())
 variantFP={k:matfp(v)for k,v in variants.items()}
 def guard():
  assert roster(scene)==expected and all(bpy.data.meshes[k].materials[0].name==v for k,v in dataBefore.items())
  assert all(bpy.data.materials[n]==v and not any(getattr(nd,'image',None)for nd in v.node_tree.nodes)for n,v in variants.items())
  assert sum(old[k]!=expected[k]for k in old)==(28 if arm=='B'else 0) and {k:matfp(v)for k,v in variants.items()}==variantFP
 guard();return guard,dict(effectiveOriginal=old,effectiveExpected=expected,changed28ObjectSlotsOnly=arm=='B',dataSlotsUnchanged=dataBefore,newMaterialNames=sorted(variants),newMaterialFingerprints=variantFP,newImages=0)
