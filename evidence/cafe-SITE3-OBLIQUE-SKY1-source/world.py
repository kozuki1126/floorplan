"""Future Blender candidate world only. No execution in source-only step."""
import pathlib,hashlib,json,math
P=pathlib.Path;D=P(__file__).parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H(D/'anchor.json')=='0ac1c3d12ebddf6ca39b656406a7c156d42043a8c8d18f68b5adac1b7b303bd8'
a=json.loads((D/'anchor.json').read_text());assert a['terminal']=='PASS_SKY1_FROZEN_SOURCE_RADIANCE_REFERENCE_ONLY';C=a['fixedCandidate']
def snapshot(w):
 n=w.node_tree
 def val(x):
  if not hasattr(x,'default_value'):return None
  v=x.default_value
  return list(v)if hasattr(v,'__len__')and not isinstance(v,str)else v
 rows=[]
 for x in sorted(n.nodes,key=lambda z:z.name):
  props={k:getattr(x,k)for k in ('sky_type','sun_disc','sun_elevation','sun_rotation','sun_size','sun_intensity','altitude','air_density','dust_density','ozone_density','operation','data_type','interpolation_type','clamp')if hasattr(x,k)}
  rows.append({'name':x.name,'type':x.bl_idname,'props':props,'inputs':[{ 'name':q.name,'linked':q.is_linked,'value':val(q)}for q in x.inputs]})
 return {'name':w.name,'nodes':rows,'links':sorted([[q.from_node.name,q.from_socket.name,q.to_node.name,q.to_socket.name]for q in n.links])}
def attach(scene):
 import bpy
 old=scene.world;s0=snapshot(old);assert len(old.node_tree.nodes)==2 and len(old.node_tree.links)==1
 prior=old.node_tree.nodes.get('Background');assert abs(prior.inputs[1].default_value-.45)<1e-6 and all(abs(x-y)<1e-6 for x,y in zip(prior.inputs[0].default_value,[.65,.65,.65,1]))
 w=bpy.data.worlds.new('PRIVATE SKY1 Nishita relative diffuse + neutral lower');assert w.name=='PRIVATE SKY1 Nishita relative diffuse + neutral lower';w.use_nodes=True;n=w.node_tree;n.nodes.clear()
 def add(t,name):q=n.nodes.new(t);q.name=name;q.label=name;return q
 out=add('ShaderNodeOutputWorld','World output');lower=add('ShaderNodeBackground','Original neutral lower reference');upper=add('ShaderNodeBackground','Normalized atmospheric upper');mix=add('ShaderNodeMixShader','All-ray hemisphere transition');tex=add('ShaderNodeTexCoord','Background direction');inv=add('ShaderNodeVectorMath','Outward direction');inv.operation='SCALE';inv.inputs['Scale'].default_value=-1;sep=add('ShaderNodeSeparateXYZ','Outward altitude');rng=add('ShaderNodeMapRange','Smooth 0–2 degree horizon blend');rng.data_type='FLOAT';rng.interpolation_type='SMOOTHSTEP';rng.clamp=True
 rng.inputs['From Min'].default_value=0.;rng.inputs['From Max'].default_value=C['transitionOutwardSinElevation'];rng.inputs['To Min'].default_value=0.;rng.inputs['To Max'].default_value=1.
 sky=add('ShaderNodeTexSky','Fictional diffuse daytime Nishita');sky.sky_type='NISHITA';sky.sun_disc=False;sky.sun_elevation=math.radians(35);sky.sun_rotation=math.pi;sky.sun_intensity=1.;sky.sun_size=a['priorRealRendererEnvironment']['actualSky']['sunSizeRad'];sky.altitude=0.;sky.air_density=1.;sky.dust_density=1.;sky.ozone_density=1.
 lower.inputs[0].default_value=prior.inputs[0].default_value;lower.inputs[1].default_value=prior.inputs[1].default_value;upper.inputs[1].default_value=C['upperWorldStrength']
 # Keep native sky Vector unconnected as actual prior Nishita reference, direction mask only uses -Reflection.Z.
 n.links.new(tex.outputs['Reflection'],inv.inputs[0]);n.links.new(inv.outputs['Vector'],sep.inputs[0]);n.links.new(sep.outputs['Z'],rng.inputs['Value']);n.links.new(rng.outputs['Result'],mix.inputs[0]);n.links.new(sky.outputs['Color'],upper.inputs[0]);n.links.new(lower.outputs['Background'],mix.inputs[1]);n.links.new(upper.outputs['Background'],mix.inputs[2]);n.links.new(mix.outputs[0],out.inputs['Surface'])
 assert len(n.nodes)==9 and len(n.links)==8 and not sky.inputs['Vector'].is_linked and not sky.sun_disc and abs(upper.inputs[1].default_value-C['upperWorldStrength'])<1e-7 and abs(rng.inputs['From Max'].default_value-C['transitionOutwardSinElevation'])<1e-7
 scene.world=w;assert snapshot(old)==s0
 s1=snapshot(w);return {'old':old,'candidate':w,'oldSnapshot':s0,'candidateSnapshot':s1}
def restore(scene,state):
 import bpy
 assert scene.world==state['candidate'] and snapshot(state['candidate'])==state['candidateSnapshot'] and snapshot(state['old'])==state['oldSnapshot']
 scene.world=state['old'];assert snapshot(scene.world)==state['oldSnapshot'];assert state['candidate'].users==0;bpy.data.worlds.remove(state['candidate'])
