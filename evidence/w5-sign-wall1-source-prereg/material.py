"""Source-face-only non-emitting wall ink material adapter (Blender source only)."""
import hashlib,json,pathlib
P=pathlib.Path;D=P(__file__).resolve().parent
def need(v,k):
 if not v:raise ValueError(k)
def val(v):
 if isinstance(v,(str,int,float,bool,type(None))):return v
 try:return [val(x)for x in v]
 except TypeError:return str(v)
def node_state(n):
 row={'name':n.name,'type':n.bl_idname,'inputs':[[i.identifier,val(i.default_value)]for i in n.inputs if hasattr(i,'default_value')]}
 if n.type=='TEX_IMAGE'and n.image:row['image']=[n.image.name,n.image.colorspace_settings.name,n.image.alpha_mode]
 return row
def links(t):return sorted((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)for l in t.links)
def snapshot(mat):return {'nodes':[node_state(n)for n in mat.node_tree.nodes],'links':links(mat.node_tree),'diffuse':list(mat.diffuse_color),'surfaceRenderMethod':mat.surface_render_method}
def srgb(c):
 x=c/255.;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def attach(target):
 import bpy
 need(len(target.data.materials)==1 and target.data.users==1,'unique-mesh-material')
 original=target.data.materials[0];need(original and original.use_nodes,'source-node-material')
 before=snapshot(original);copy=original.copy();copy.name='CG_ONLY_SIGN_WALL1_INK_NON_EMITTING';t=copy.node_tree
 need(snapshot(copy)==before,'material-clone-exact')
 bs=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'unique-principled');bs=bs[0]
 base=bs.inputs['Base Color'];need(base.is_linked and len(base.links)==1,'source-base-color-link')
 oldlink=base.links[0];oldtuple=(oldlink.from_node.name,oldlink.from_socket.identifier,oldlink.to_node.name,oldlink.to_socket.identifier);oldout=oldlink.from_socket
 created=[]
 def node(kind,name):
  n=t.nodes.new(kind);n.name='SIGN_WALL1_'+name;n.label=n.name;created.append(n.name);return n
 def math(op,name,a,b=None):
  n=node('ShaderNodeMath',name);n.operation=op
  for i,v in enumerate((a,b)):
   if v is None:continue
   if hasattr(v,'is_output'):t.links.new(v,n.inputs[i])
   else:n.inputs[i].default_value=v
  return n.outputs[0]
 g=node('ShaderNodeNewGeometry','world_geometry');xyz=node('ShaderNodeSeparateXYZ','world_xyz');t.links.new(g.outputs['Position'],xyz.inputs[0])
 u=math('MULTIPLY','u_scale',math('ADD','u_offset',xyz.outputs['X'],.45),1/2.6)
 v=math('MULTIPLY','v_scale',math('SUBTRACT','v_offset',xyz.outputs['Z'],2.42),1/.46)
 uv=node('ShaderNodeCombineXYZ','uv');t.links.new(u,uv.inputs[0]);t.links.new(v,uv.inputs[1])
 tex=node('ShaderNodeTexImage','ink_mask')
 path=D/'ink-mask.png';need(hashlib.sha256(path.read_bytes()).hexdigest()=='e6cfbe36d4e45eea122f4504fa636a2b26eda823ec372c0eb5fb1e69fbf5c2cf','ink-source')
 im=bpy.data.images.load(str(path),check_existing=False);im.name='CG_ONLY_SIGN_WALL1_ORIGINAL_MASK';im.colorspace_settings.name='Non-Color';im.pack();tex.image=im;tex.extension='CLIP';tex.interpolation='Linear';t.links.new(uv.outputs[0],tex.inputs['Vector'])
 bw=node('ShaderNodeRGBToBW','mask_value');t.links.new(tex.outputs['Color'],bw.inputs[0])
 # Face-side + source plane safeguards, independent of existing shading normals.
 dot=node('ShaderNodeVectorMath','sales_face_true_normal');dot.operation='DOT_PRODUCT';t.links.new(g.outputs['True Normal'],dot.inputs[0]);dot.inputs[1].default_value=(0,-1,0)
 nmask=math('GREATER_THAN','normal_gate',dot.outputs['Value'],.999)
 plane=math('LESS_THAN','source_plane_gate',math('ABSOLUTE','plane_distance',math('SUBTRACT','plane_offset',xyz.outputs['Y'],1.03)),.00001)
 box=math('MULTIPLY','range_u',math('GREATER_THAN','u_lower',u,0),math('LESS_THAN','u_upper',u,1))
 box=math('MULTIPLY','range_uv',box,math('MULTIPLY','range_v',math('GREATER_THAN','v_lower',v,0),math('LESS_THAN','v_upper',v,1)))
 fac=math('MULTIPLY','ink_only',bw.outputs[0],math('MULTIPLY','plane_normal',plane,math('MULTIPLY','face_and_bounds',nmask,box)))
 mix=node('ShaderNodeMixRGB','basecolor_ink_only');mix.blend_type='MIX';mix.use_clamp=False;t.links.new(fac,mix.inputs[0]);t.links.remove(oldlink);t.links.new(oldout,mix.inputs[1]);mix.inputs[2].default_value=(*[srgb(v)for v in (0x24,0x32,0x2f)],1);t.links.new(mix.outputs[0],base)
 # All pre-existing node states and all pre-existing links except the one Base Color edge exact.
 after=snapshot(copy);names={q['name']for q in before['nodes']};need([q for q in after['nodes']if q['name']in names]==before['nodes'],'original-node-states-exact')
 need([q for q in after['links']if q[0]in names and q[2]in names]==[q for q in before['links']if q!=oldtuple],'original-other-links-exact')
 need(after['diffuse']==before['diffuse'] and after['surfaceRenderMethod']==before['surfaceRenderMethod']and snapshot(original)==before,'original-material-immutable')
 target.data.materials[0]=copy
 receipt={'sourceMaterialName':original.name,'sourceMaterialGraphSHA':hashlib.sha256(json.dumps(before,sort_keys=True,separators=(',',':')).encode()).hexdigest(),'candidateGraphSHA':hashlib.sha256(json.dumps(after,sort_keys=True,separators=(',',':')).encode()).hexdigest(),'newNodes':created,'removedOnlyOriginalBaseColorLink':list(oldtuple),'inkSrgb':'#24322f','inkLinear':list(mix.inputs[2].default_value),'nonEmitting':True,'geometryAdded':0,'trueNormal':[0,-1,0],'planeYM':1.03,'planeToleranceM':.00001,'worldRectXZ':[[-.45,2.42],[2.15,2.88]],'imageSHA':hashlib.sha256(path.read_bytes()).hexdigest()}
 return original,copy,im,before,receipt
def restore(target,state):
 import bpy
 old,copy,im,before,receipt=state
 target.data.materials[0]=old;need(snapshot(old)==before and copy.users==0,'restore-original')
 bpy.data.materials.remove(copy);need(im.users==0,'ink-image-no-users');bpy.data.images.remove(im)
