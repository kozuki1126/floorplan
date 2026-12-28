"""Offline, FOH albedo-only candidate. No render here."""
import bpy,numpy as np,hashlib
import atlas
ATLAS='a8ed93b612761e067a9c6992f3b216b359baa636dced41069ef132db9b971854'
def attach(scene,imported,c):
 o=next(x for x in imported if x.name=='Shell_Floor');m=o.material_slots[0].material;nt=m.node_tree
 assert m.name=='Material_0' and len(o.material_slots)==1 and [z for z in scene.objects if z.type=='MESH' and any(s.material==m for s in z.material_slots)]==[o]
 before=c.snapshot(imported);geom=c.shape(imported)
 old=nt.nodes['Mix'].outputs['Result'];dest=nt.nodes['Principled BSDF'].inputs['Base Color'];assert len(dest.links)==1 and dest.links[0].from_socket==old
 assert all(c.H_Image(nt.nodes[q['node']].image)==q['imageSHA'] for q in c.O['maps'])
 # Exactly the previous ROWPHASE1 physical region gate.
 gate=nt.nodes['FOH_ROWPHASE1__targetOnly'].outputs[0];pos=nt.nodes['FOH_ROWPHASE1__worldPosition']
 assert pos.bl_idname=='ShaderNodeSeparateXYZ' and gate.node.bl_idname=='ShaderNodeMath'
 im=bpy.data.images.new('FOH_FIGURE1__originalFactor',width=1800,height=1650,alpha=True,float_buffer=True)
 im.colorspace_settings.name='Non-Color';im.alpha_mode='STRAIGHT'
 rgba=np.concatenate(list(atlas.chunks())).ravel();assert hashlib.sha256(rgba.tobytes()).hexdigest()==ATLAS
 im.pixels.foreach_set(rgba);im.update();read=np.empty_like(rgba);im.pixels.foreach_get(read);assert np.array_equal(rgba,read);del rgba,read
 new=[]
 def node(t,n):
  z=nt.nodes.new(t);z.name='FOH_FIGURE1__'+n;new.append(z);return z
 def link(a,b):nt.links.new(a,b)
 def mathn(n,op,a,b):
  z=node('ShaderNodeMath',n);z.operation=op;link(a,z.inputs[0]);z.inputs[1].default_value=b;return z.outputs[0]
 xy=node('ShaderNodeCombineXYZ','worldAtlasUV')
 link(mathn('u','DIVIDE',mathn('xOrigin','ADD',pos.outputs['X'],4.5),9.),xy.inputs['X'])
 link(mathn('v','DIVIDE',mathn('yOrigin','ADD',pos.outputs['Y'],5.75),8.25),xy.inputs['Y'])
 tex=node('ShaderNodeTexImage','factor');tex.image=im;tex.interpolation='Linear';tex.extension='EXTEND';link(xy.outputs[0],tex.inputs['Vector'])
 mix=node('ShaderNodeMixRGB','multiplyOnly');mix.blend_type='MULTIPLY';mix.use_clamp=False
 link(gate,mix.inputs[0]);link(old,mix.inputs[1]);link(tex.outputs['Color'],mix.inputs[2]);nt.links.remove(dest.links[0]);link(mix.outputs[0],dest)
 after=c.snapshot(imported);assert c.shape(imported)==geom and set(after)==set(before) and all(after[k]==v for k,v in before.items() if k!=m.name)
 q=before[m.name];z=after[m.name];removed=['Mix','Result','Principled BSDF','Base Color']
 assert q['base']==z['base'] and all(z['nodes'][k]==v for k,v in q['nodes'].items()) and removed in q['links'] and removed not in z['links'] and all(l in z['links'] for l in q['links'] if l!=removed)
 assert mix.blend_type=='MULTIPLY' and not mix.use_clamp and tex.interpolation=='Linear' and tex.extension=='EXTEND' and im.colorspace_settings.name=='Non-Color'
 assert all(c.H_Image(nt.nodes[q['node']].image)==q['imageSHA'] for q in c.O['maps'])
 return nt,new,im,old,dest,before,geom,{'atlasFloatRGBA_SHA':ATLAS,'atlasReadbackExact':True,'sourceImagesByteExact':True,'otherMaterialsExact':True,'originalNodesExact':True,'oneRemovedLink':removed,'sameGeometryUVNormal':True,'FOHExistingGateOnly':True,'newNodeCount':len(new)}
def detach(imported,state,c):
 nt,new,im,old,dest,before,geom,_=state
 for n in reversed(new):nt.nodes.remove(n)
 nt.links.new(old,dest);assert im.users==0;bpy.data.images.remove(im)
 assert c.shape(imported)==geom and c.snapshot(imported)==before
