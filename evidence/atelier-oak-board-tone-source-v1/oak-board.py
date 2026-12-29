"""One CG-only floor albedo board-tone modifier using existing imported oak UV; no textures added."""
import math,json,hashlib
PREFIX='CG_ONLY_OAK_BOARD_'
def need(v,m):
 if not v:raise ValueError(m)
def snap(mat):
 def val(s):
  if not hasattr(s,'default_value'):return None
  v=s.default_value
  if isinstance(v,(bool,int,float,str)):return v
  try:return list(v)
  except TypeError:return str(v)
 nodes={}
 for n in mat.node_tree.nodes:
  nodes[n.name]={'type':n.bl_idname,'sockets':[(s.identifier,s.enabled,val(s))for s in n.inputs],'properties':{k:getattr(n,k)for k in ('data_type','blend_type','operation','uv_map','vector_type','noise_dimensions')if hasattr(n,k)},'image':n.image.name if getattr(n,'image',None) else None}
 links=sorted((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)for l in mat.node_tree.links)
 return {'nodes':nodes,'links':links}
def apply(mat):
 t=mat.node_tree;b=t.nodes.get('Principled BSDF');mp=t.nodes.get('Mapping');need(b and mp and b.inputs['Base Color'].is_linked and mp.inputs['Scale'].default_value[:] == (4.666666507720947,6.0,1.0),'exact existing oak graph')
 before=snap(mat);link=b.inputs['Base Color'].links[0];need(link.from_node.name=='Mix' and link.from_node.blend_type=='MULTIPLY','exact calibrated source color link');source=link.from_socket
 oldLink=(link.from_node.name,link.from_socket.identifier,link.to_node.name,link.to_socket.identifier)
 made=[]
 def node(typ,label):
  n=t.nodes.new(typ);n.name=PREFIX+label;n.label=n.name;made.append(n);return n
 def conn(x,y):
  if hasattr(x,'node'):t.links.new(x,y)
  else:y.default_value=x
 def op(kind,label,a,c=None):
  n=node('ShaderNodeMath',label);n.operation=kind;conn(a,n.inputs[0])
  if c is not None:conn(c,n.inputs[1])
  return n.outputs[0]
 uv=node('ShaderNodeSeparateXYZ','MappedUV');conn(mp.outputs['Vector'],uv.inputs[0])
 # Imported mapped V = 1 - six*original top-down v; source paintOak has 12 rows/v tile.
 vtop=op('SUBTRACT','TopDownV',1.,uv.outputs['Y']);row=op('FLOOR','GlobalRow',op('MULTIPLY','RowsPerTile',vtop,12.))
 phase=op('FLOORED_MODULO','JointPhase',row,3.);is1=op('COMPARE','Phase1',phase,1.);is2=op('COMPARE','Phase2',phase,2.)
 # existing source joints at x=.36/.68/.84; segment ID continuous across tile seam.
 offset=op('ADD','JointOffset',.36,op('ADD','JointOffsets',op('MULTIPLY','Add032',is1,.32),op('MULTIPLY','Add048',is2,.48)))
 board=op('FLOOR','GlobalBoard',op('SUBTRACT','ShiftToExistingJoint',uv.outputs['X'],offset))
 coord=node('ShaderNodeCombineXYZ','BoardKey');conn(board,coord.inputs['X']);conn(row,coord.inputs['Y']);coord.inputs['Z'].default_value=17.
 noise=node('ShaderNodeTexWhiteNoise','BoardTone');noise.noise_dimensions='3D';conn(coord.outputs['Vector'],noise.inputs['Vector'])
 geom=node('ShaderNodeNewGeometry','TopFace');sep=node('ShaderNodeSeparateXYZ','TrueNormal');conn(geom.outputs['True Normal'],sep.inputs[0]);top=op('GREATER_THAN','TopOnly',sep.outputs['Z'],.98)
 # ±18% linear color range, mean 1. No seam texture, roughness, normal, UV or material base factor change.
 centered=op('SUBTRACT','CenteredNoise',noise.outputs['Value'],.5);variation=op('MULTIPLY','ToneSpan',centered,.36);factor=op('ADD','LinearColorMultiplier',1.,op('MULTIPLY','TopTone',top,variation))
 mult=node('ShaderNodeMixRGB','MultiplyBase');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1.;conn(source,mult.inputs[1]);conn(factor,mult.inputs[2]);t.links.remove(link);conn(mult.outputs[0],b.inputs['Base Color'])
 after=snap(mat);need(all(after['nodes'][k]==v for k,v in before['nodes'].items()),'original nodes and values unchanged')
 need([x for x in after['links']if not any(y.startswith(PREFIX)for y in(x[0],x[2]))]==[x for x in before['links']if x!=oldLink],'only original base link replaced')
 need(len([x for x in after['nodes']if x.startswith(PREFIX)])==len(made),'exact candidate nodes only')
 return {'before':before,'after':after,'addedNodes':len(made),'oldBaseLink':oldLink,'linearMultiplierRange':[.82,1.18],'topOnly':True,'addedImages':0}
