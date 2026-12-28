"""P0 offline exact phase-only material graph adapter; no render or source project edit."""
import bpy,hashlib,json,struct,copy
from pathlib import Path
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
R=json.loads((P/'prereg.json').read_text());Q=json.loads((P/'render-prereg.json').read_text());assert H(P/'prereg.json')==Q['rawRolePreregSHA']
PROBE=Path('/tmp/cafe-oak-FOH-ROWPHASE1-probe-actual.json');assert H(PROBE)==Q['actualMappingProbeSHA'];O=json.loads(PROBE.read_text());assert all(O['gates'].values())and O['object']=='Shell_Floor'and O['material']=='Material_0'
def sv(v):
 if hasattr(v,'__len__')and not isinstance(v,str):return list(v)
 return v
def snapshot(imported):
 mats={s.material for o in imported if o.type=='MESH'for s in o.material_slots if s.material}
 return {m.name:{'base':[m.name,m.use_nodes,list(m.diffuse_color)],'nodes':{n.name:[n.bl_idname,[[s.name,sv(s.default_value)]for s in n.inputs if hasattr(s,'default_value')],getattr(getattr(n,'image',None),'name',None),getattr(n,'operation',None),getattr(n,'interpolation',None),getattr(n,'extension',None),getattr(n,'vector_type',None),getattr(n,'uv_map',None)]for n in m.node_tree.nodes} if m.node_tree else {},'links':sorted([[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links])if m.node_tree else[]}for m in mats}
def shape(imported):
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(json.dumps([o.name,o.type,[list(x)for x in o.matrix_world],o.hide_render],separators=(',',':')).encode())
  if o.type!='MESH':continue
  m=o.data;h.update(json.dumps([m.name,[s.material.name if s.material else None for s in o.material_slots],m.has_custom_normals,m.normals_domain],separators=(',',':')).encode())
  for v in m.vertices:h.update(struct.pack('<3d',*v.co))
  for e in m.edges:h.update(struct.pack('<2I',*e.vertices))
  for f in m.polygons:h.update(json.dumps([list(f.vertices),f.material_index,f.use_smooth],separators=(',',':')).encode())
  for uv in m.uv_layers:
   h.update(uv.name.encode())
   for x in uv.data:h.update(struct.pack('<2d',*x.uv))
  for n in m.corner_normals:h.update(struct.pack('<3d',*n.vector))
 return h.hexdigest()
def attach(scene,imported):
 o=next(o for o in imported if o.name=='Shell_Floor');m=o.material_slots[0].material;assert m.name=='Material_0'and len(o.material_slots)==1 and [z for z in scene.objects if z.type=='MESH'and any(s.material==m for s in z.material_slots)]==[o]
 before=snapshot(imported);geom=shape(imported);nt=m.node_tree;assert before[m.name]['links']==O['links']
 rec=O['maps'];old=[]
 for q in rec:
  n=nt.nodes[q['node']];assert H_Image(n.image)==q['imageSHA'] and n.interpolation==q['interpolation'] and n.extension==q['extension'];l=list(n.inputs['Vector'].links);assert len(l)==1 and l[0].from_node.name==q['mappingNode'];old.append((l[0].from_socket,n.inputs['Vector']))
 assert len(old)==3;master=old[0][0];assert master.node.name=='Mapping'
 new=[];links=[]
 def node(kind,name):
  q=nt.nodes.new(kind);q.name='FOH_ROWPHASE1__'+name;new.append(q);return q
 def link(a,b):links.append(nt.links.new(a,b))
 def mathn(name,op,a,b=None):
  n=node('ShaderNodeMath',name);n.operation=op
  for i,v in enumerate((a,b)):
   if v is None:continue
   if isinstance(v,(int,float)):n.inputs[i].default_value=v
   else:link(v,n.inputs[i])
  return n.outputs[0]
 split=node('ShaderNodeSeparateXYZ','mappedUV');link(master,split.inputs[0]);row=mathn('logicalRow','FLOOR',mathn('times12','MULTIPLY',mathn('oneMinusMappedV','SUBTRACT',1.,split.outputs['Y']),12.))
 less=mathn('rowBelow55','LESS_THAN',row,55.);greater=mathn('rowNonnegative','GREATER_THAN',row,-1.)
 geomnode=node('ShaderNodeNewGeometry','worldSurface');norm=node('ShaderNodeSeparateXYZ','worldNormal');link(geomnode.outputs['True Normal'],norm.inputs[0]);top=mathn('topOnly','GREATER_THAN',norm.outputs['Z'],.99)
 pos=node('ShaderNodeSeparateXYZ','worldPosition');link(geomnode.outputs['Position'],pos.inputs[0]);foh=mathn('frontOfHouseOnly','LESS_THAN',pos.outputs['Y'],2.5)
 gate=mathn('targetOnly','MULTIPLY',mathn('rows','MULTIPLY',less,greater),mathn('surfaceRegion','MULTIPLY',top,foh))
 # Exact finite row phase table, only an auxiliary coordinate LUT (not a new shading map).
 im=bpy.data.images.new('FOH_ROWPHASE1__phaseLUT',width=77,height=1,alpha=True,float_buffer=True);im.colorspace_settings.name='Non-Color';im.alpha_mode='STRAIGHT'
 values=[0.]*77
 for r in R['rowPhaseTable']:values[r['logicalGltfRow']]=r['sampleUOffsetTexels']/512.
 import numpy as np
 rgba=[c for v in values for c in (v,v,v,1.)];z=np.asarray(rgba,dtype=np.float32);im.pixels.foreach_set(z);im.update();read=np.empty(z.size,dtype=np.float32);im.pixels.foreach_get(read);assert np.array_equal(read,z)
 coord=node('ShaderNodeCombineXYZ','lookupUV');link(mathn('normalizedRow','DIVIDE',mathn('rowCenter','ADD',row,.5),77.),coord.inputs['X']);coord.inputs['Y'].default_value=.5
 lut=node('ShaderNodeTexImage','coordinateLookup');lut.image=im;lut.interpolation='Closest';lut.extension='CLIP';link(coord.outputs[0],lut.inputs['Vector'])
 channel=node('ShaderNodeSeparateColor','phaseR');channel.mode='RGB';link(lut.outputs['Color'],channel.inputs[0]);off=mathn('gatedUOffset','MULTIPLY',channel.outputs['Red'],gate)
 delta=node('ShaderNodeCombineXYZ','offsetUOnly');link(off,delta.inputs['X'])
 add=node('ShaderNodeVectorMath','coherentMappedUV');add.operation='ADD';link(master,add.inputs[0]);link(delta.outputs[0],add.inputs[1])
 for a,b in old:
  nt.links.remove(list(b.links)[0]);link(add.outputs['Vector'],b)
 after=snapshot(imported);assert shape(imported)==geom and set(after)==set(before)and all(after[k]==v for k,v in before.items()if k!=m.name)
 assert all(after[m.name]['nodes'][k]==v for k,v in before[m.name]['nodes'].items()) and after[m.name]['base']==before[m.name]['base']
 # Only three old mapping-to-image links replaced; all prior other graph links exact.
 removed=[[a.node.name,a.name,b.node.name,b.name]for a,b in old];assert all(l in before[m.name]['links']for l in removed)
 retained=[l for l in before[m.name]['links']if l not in removed];assert all(l in after[m.name]['links']for l in retained)and all(l not in after[m.name]['links']for l in removed)
 assert all(H_Image(nt.nodes[q['node']].image)==q['imageSHA'] for q in rec)
 evidence={'object':o.name,'material':m.name,'sourceShapeUVNormalSHA':geom,'originalNodesExact':True,'otherMaterialsExact':True,'oldThreeImageLinksReplacedOnly':removed,'newNodeCount':len(new),'newLinkCount':len(links),'phaseLUTFloatSHA':hashlib.sha256(struct.pack('<'+'f'*len(rgba),*rgba)).hexdigest(),'phaseTableRows55':True,'worldTopAndFOHOnly':True,'allSourceImagesByteExact':True,'samePBRParameters':True,'noSourceProjectChange':True}
 return m,nt,new,old,im,before,geom,evidence
def H_Image(im):return hashlib.sha256(im.packed_file.data).hexdigest()
def detach(imported,state):
 m,nt,new,old,im,before,geom,e=state
 for n in reversed(new):nt.nodes.remove(n)
 for a,b in old:nt.links.new(a,b)
 assert im.users==0;bpy.data.images.remove(im)
 assert snapshot(imported)==before and shape(imported)==geom
