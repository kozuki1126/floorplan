#!/usr/bin/env python3
"""Private CG-only clear-pine grain; no geometry, LOD, registry or actual material certification."""
import bpy,collections,hashlib,importlib.util,json,math,struct,sys
from pathlib import Path
import numpy as np
from mathutils import Vector
P=Path;SHA=lambda b:hashlib.sha256(b).hexdigest();VER='ac40f961e60b04becfbdd16c9739e559d954579c7639be1b7ebbcc63adb8f650'
COORD='woodrack_CG_boardcoord_v1';JOINT='woodrack_CG_fingerjoint_mask_v1'
def need(v,m):
 if not v:raise ValueError(str(m))
def load_verifier(path):
 need(SHA(P(path).read_bytes())==VER,'exact independent raw role verifier source')
 sys.dont_write_bytecode=True;sp=importlib.util.spec_from_file_location('rack_raw_oracle',path);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
def role_maps(meshes,v):
 exp=v.expected('near');counts=collections.Counter();out={}
 for o in meshes:
  k=o.get('materialBatch')
  if k is None:
   k={'Pine frame, clear reference':'frame','Pine shelf, clear reference':'shelf','Metal X brace reference':'steel','Black adjuster proxy':'foot'}[o.data.materials[0].name]
  roles=[]
  for p in o.data.polygons:
   need(len(p.vertices)==3,'exact triangulated import polygons')
   t=np.array([list(o.matrix_world@o.data.vertices[i].co)for i in p.vertices])*1000
   c=[id for id,q in exp.items()if q['k']==k and v.shape(q,t)]
   need(len(c)==1,('actual native analytic role',o.name,p.index,c));roles.append(c[0]);counts[c[0]]+=1
  out[o.as_pointer()]=roles
 need(counts==collections.Counter({id:q['tri']for id,q in exp.items()}),'all actual exact source role counts')
 return out,dict(counts)
def axis_role(id):
 if id.startswith('post:'):return (2,0,1,1.)
 if id.startswith('rung:'):return (1,0,2,0.)
 if ':slat:'in id:return (0,1,2,1.)
 if ':under:'in id:return (1,0,2,0.)
 raise ValueError(('nonwood role',id))
def material_signature(m):
 h=hashlib.sha256();h.update(m.name.encode())
 for n in sorted(m.node_tree.nodes,key=lambda n:n.name):
  h.update((n.name+'|'+n.bl_idname).encode())
  for s in n.inputs:
   if hasattr(s,'default_value'):
    v=s.default_value;h.update(repr(tuple(v)if hasattr(v,'__len__')and not isinstance(v,str)else v).encode())
 for l in sorted(m.node_tree.links,key=lambda l:(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)):
  h.update(repr((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)).encode())
 return h.hexdigest()
def geometry_signature(meshes):
 h=hashlib.sha256()
 for o in sorted(meshes,key=lambda x:x.name):
  m=o.data;h.update(o.name.encode());h.update(struct.pack('<16d',*(x for row in o.matrix_world for x in row)))
  for v in m.vertices:h.update(struct.pack('<3d',*v.co))
  for p in m.polygons:h.update(struct.pack('<I'+'I'*len(p.vertices),p.material_index,*p.vertices))
  for n in m.corner_normals:h.update(struct.pack('<3d',*n.vector))
  for u in m.uv_layers:
   h.update(u.name.encode())
   for x in u.uv:h.update(struct.pack('<2d',*x.vector))
  for a in sorted(m.attributes,key=lambda a:a.name):
   if a.name in (COORD,JOINT):continue
   h.update(repr((a.name,a.domain,a.data_type,len(a.data))).encode())
   # All non-added source attributes remain untouched; common glTF numeric
   # attributes get explicit per-value readback, unsupported types HOLD.
   for x in a.data:
    found=False
    for k in ('value','vector','color','uv'):
     if hasattr(x,k):
      q=getattr(x,k);h.update(repr(tuple(q)if hasattr(q,'__len__')and not isinstance(q,str)else q).encode());found=True;break
    need(found,'unsupported source attribute fingerprint '+a.name)
 return h.hexdigest()
def candidate_material(original):
 m=original.copy();m.name=original.name+' — CG procedural board-space reference'
 nt=m.node_tree;n=nt.nodes;l=nt.links;p=n.get('Principled BSDF');base=tuple(p.inputs['Base Color'].default_value)
 need(not p.inputs['Base Color'].is_linked,'original plain source color')
 a=n.new('ShaderNodeAttribute');a.attribute_name=COORD;j=n.new('ShaderNodeAttribute');j.attribute_name=JOINT
 def mathnode(op,x,y=None):
  q=n.new('ShaderNodeMath');q.operation=op
  for s,v in enumerate([x,y]):
   if v is None:continue
   if isinstance(v,(int,float)):q.inputs[s].default_value=v
   else:l.new(v,q.inputs[s])
  return q.outputs[0]
 def noise(scale,detail,amplitude):
  v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';l.new(a.outputs['Vector'],v.inputs[0]);v.inputs[1].default_value=scale
  t=n.new('ShaderNodeTexNoise');t.noise_dimensions='3D';l.new(v.outputs['Vector'],t.inputs['Vector']);t.inputs['Scale'].default_value=1.;t.inputs['Detail'].default_value=detail;t.inputs['Roughness'].default_value=.55
  return mathnode('MULTIPLY',mathnode('SUBTRACT',t.outputs['Fac'],.5),amplitude)
 # Broad and middle long-grain stochastic signals; all mean-centered, no
 # extra light or uniform brightening. Coordinates meters, long axis first.
 signals=[noise((.8,28,28),1.,.08),noise((2.2,95,95),2.,.20),noise((9,300,300),1.,.06)]
 signal=mathnode('ADD',mathnode('ADD',signals[0],signals[1]),signals[2])
 sep=n.new('ShaderNodeSeparateXYZ');l.new(a.outputs['Vector'],sep.inputs[0])
 # Source confirms finger-jointed posts/shelf boards, not seam positions.
 # A subtle non-geometry stagger motif, no copied image, approximate spacing.
 finger=mathnode('MULTIPLY',mathnode('SINE',mathnode('MULTIPLY',mathnode('ADD',sep.outputs['Y'],sep.outputs['Z']),2*math.pi/.012)),.018)
 f=mathnode('FRACT',mathnode('ADD',mathnode('MULTIPLY',sep.outputs['X'],4.2),finger))
 d=mathnode('ABSOLUTE',mathnode('SUBTRACT',f,.5))
 mask=mathnode('MAXIMUM',mathnode('SUBTRACT',1.,mathnode('MULTIPLY',d,125.)),0.)
 seam=mathnode('MULTIPLY',mathnode('MULTIPLY',mask,j.outputs['Fac']),-.025)
 scale=mathnode('ADD',1.,mathnode('ADD',signal,seam))
 mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.;mix.inputs[1].default_value=base;l.new(scale,mix.inputs[2]);l.new(mix.outputs[0],p.inputs['Base Color'])
 need(tuple(p.inputs['Base Color'].default_value)==base,'base value unchanged')
 return m
def activate(meshes,roles,geom):
 saved=[];rows=[]
 for o in meshes:
  ids=roles[o.as_pointer()]
  if not all(x.startswith(('post:','rung:','shelf:'))for x in ids):continue
  m=o.data;need(m.attributes.get(COORD)is None and m.attributes.get(JOINT)is None,'fresh temporary attributes')
  coord=m.attributes.new(COORD,'FLOAT_VECTOR','CORNER');joint=m.attributes.new(JOINT,'FLOAT','CORNER')
  # Reacquire RNA pointers after adding attributes (collection reallocation).
  coord=m.attributes[COORD];joint=m.attributes[JOINT]
  for p,id in zip(m.polygons,ids):
   i,j,k,mask=axis_role(id);seed=int(hashlib.sha256(id.encode()).hexdigest()[:8],16)/2**32;phase=.05+.45*seed
   for lidx in p.loop_indices:
    w=o.matrix_world@m.vertices[m.loops[lidx].vertex_index].co
    coord.data[lidx].vector=(w[i]+phase,w[j]+seed*.071,w[k]+seed*.137);joint.data[lidx].value=mask
  # Actual exact per-loop write/readback, stable source role coordinate.
  maxerr=0.
  for p,id in zip(m.polygons,ids):
   i,j,k,mask=axis_role(id);seed=int(hashlib.sha256(id.encode()).hexdigest()[:8],16)/2**32;phase=.05+.45*seed
   for lidx in p.loop_indices:
    w=o.matrix_world@m.vertices[m.loops[lidx].vertex_index].co;want=(w[i]+phase,w[j]+seed*.071,w[k]+seed*.137)
    maxerr=max(maxerr,max(abs(float(a)-b)for a,b in zip(coord.data[lidx].vector,want)));need(joint.data[lidx].value==mask,'joint eligibility exact')
  need(maxerr<1e-6,'actual geometry attribute coordinates')
  original=m.materials[0];old=material_signature(original);c=candidate_material(original)
  op=original.node_tree.nodes.get('Principled BSDF');cp=c.node_tree.nodes.get('Principled BSDF')
  need(all(cp.inputs[k].default_value==op.inputs[k].default_value for k in ('Metallic','Roughness'))and len(c.node_tree.links)>len(original.node_tree.links),'base-color only candidate')
  m.materials[0]=c;saved.append((o,original,c,old));rows.append({'object':o.name,'sourceMaterial':original.name,'candidateMaterial':c.name,'sourceSignature':old,'actualAttributeMaxErrorM':maxerr,'sourceRoleCount':len(set(ids)),'woodTriangles':len(ids)})
 need(len(saved)==2 and geometry_signature(meshes)==geom,'exact wood-only temporary attributes and material assignment')
 return saved,rows
def rollback(meshes,saved,geom):
 for o,old,c,signature in saved:
  need(material_signature(old)==signature,'source material unmodified');m=o.data;m.materials[0]=old
  for k in (COORD,JOINT):m.attributes.remove(m.attributes[k])
  need(c.users==0,'private material ownership');bpy.data.materials.remove(c)
 need(geometry_signature(meshes)==geom and all(o.data.attributes.get(COORD)is None and o.data.attributes.get(JOINT)is None for o in meshes),'exact geometry and temporary-attribute rollback')
