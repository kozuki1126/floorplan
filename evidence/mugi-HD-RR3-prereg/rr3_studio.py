"""Source-only wrapper: same dressed D scene in all arms; one Cycles sampling parameter."""
import bpy,sys,json,hashlib,pathlib,struct,ast
from pathlib import Path
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
ORIG=Path('/tmp/mugi-shelf-dressing-HD-prereg/studio.py')
HIST=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW')
assert H(ORIG)=='497eb8719eb47461e8d37c836a5df043a22ace9c420f4af808cb596c42dc875c'
assert H(ORIG.parent/'props.py')=='0dcc28bef864f9ef48ac5a385a2d04408d4d891b80afe53a6fa4a4d1d5ad5bb8'
assert H(ORIG.parent/'static-receipt.json')=='691d9652572e72a4cc73e37d3c791312a6f4d5f117bf4547ab595692da1eb203'
assert H(ORIG.parent/'path.py')=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
assert H(HIST/'B.png')=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52'
assert H(HIST/'receipt.json')=='18eed732d09bfeb38a3356cdd57d2e4726711d5368748fd256990dc864a9cb92'
assert H(HIST/'comparison.json')=='3cf96189147acbbe901b69706f5236a1c1a3e25a29784895615cefd7ddfc3640'
old=json.loads((HIST/'receipt.json').read_text());cmp=json.loads((HIST/'comparison.json').read_text())
assert cmp['terminal']=='PASS_MUGI_D_PROP_PRESENTATION_SCOPE_ONLY_VISUAL_REVIEW_REQUIRED' and old['propEvidence']['objects']==48 and old['propEvidence']['triangleCount']==6208 and old['propEvidence']['visibleObjects']==31 and old['propEvidence']['firstHitPixels']==359
assert bpy.app.version_string=='4.3.2'
def canon(x):return json.loads(json.dumps(x,ensure_ascii=False))
state={}
def prop_digest(objects):
 h=hashlib.sha256()
 def row(v):h.update(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()+b'\n')
 mats=set()
 for o in sorted(objects,key=lambda x:x.name):
  row([o.name,o.type,[list(r)for r in o.matrix_world],o.hide_render,o.hide_viewport,o.get('scope'),o.get('visualHostReference'),o.get('authoredRole'),o.get('selectableId'),o.get('importedAssetId')])
  assert o.type=='MESH' and o.get('selectableId') is None and o.get('importedAssetId') is None
  m=o.data;row([m.name,len(m.vertices),len(m.polygons)])
  for v in m.vertices:row(list(v.co))
  for p in m.polygons:row([list(p.vertices),p.material_index,p.use_smooth])
  for s in o.material_slots:row(s.material.name);mats.add(s.material)
 assert len(objects)==48 and len({o.data for o in objects})==3 and len(mats)==5
 for m in sorted(mats,key=lambda x:x.name):
  row([m.name,m.use_nodes,list(m.diffuse_color)])
  for n in sorted(m.node_tree.nodes,key=lambda x:x.name):
   row([n.name,n.bl_idname,[(s.name,list(s.default_value) if hasattr(s.default_value,'__len__') and not isinstance(s.default_value,str) else s.default_value)for s in n.inputs if hasattr(s,'default_value')]])
  row(sorted([l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links))
 return h.hexdigest()
def settings(scene):
 c=scene.cycles;r=scene.render;cam=scene.camera
 return {'engine':r.engine,'device':c.device,'seed':c.seed,'animatedSeed':c.use_animated_seed,'samples':c.samples,'adaptive':c.use_adaptive_sampling,'denoise':c.use_denoising,'minLightBounces':c.min_light_bounces,'minTransparentBounces':c.min_transparent_bounces,'maxBounces':c.max_bounces,'diffuseBounces':c.diffuse_bounces,'glossyBounces':c.glossy_bounces,'transmissionBounces':c.transmission_bounces,'transparentMax':c.transparent_max_bounces,'volumeBounces':c.volume_bounces,'samplingPattern':c.sampling_pattern,'lightTree':c.use_light_tree,'lightSamplingThreshold':c.light_sampling_threshold,'guiding':c.use_guiding,'reflectiveCaustics':c.caustics_reflective,'refractiveCaustics':c.caustics_refractive,'blurGlossy':c.blur_glossy,'clampDirect':c.sample_clamp_direct,'clampIndirect':c.sample_clamp_indirect,'threads':r.threads,'threadsMode':r.threads_mode,'resolution':[r.resolution_x,r.resolution_y,r.resolution_percentage],'border':r.use_border,'filmTransparent':r.film_transparent,'PNG':[r.image_settings.file_format,r.image_settings.color_mode,r.image_settings.color_depth],'AgX':[scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma],'camera':[cam.name,[list(x)for x in cam.matrix_world],cam.data.lens,cam.data.sensor_width],'world':[scene.world.name,list(scene.world.node_tree.nodes['Background'].inputs[0].default_value),scene.world.node_tree.nodes['Background'].inputs[1].default_value]}
def before(scene,arm,objects,proof):
 assert scene.cycles.min_light_bounces in (0,3)
 if arm=='A0':
  base=settings(scene);assert base['minLightBounces']==0 and base['samples']==16 and base['seed']==17 and not base['denoise'] and not base['adaptive'] and not base['guiding'] and base['resolution']==[640,360,100] and base['threads']==1 and base['maxBounces']==6 and base['diffuseBounces']==3 and base['glossyBounces']==3 and base['transmissionBounces']==4
  assert canon(proof['propEvidence'])==old['propEvidence'] and proof['sourceFingerprint']==old['sourceFingerprint'] and canon(proof['camera'])==old['camera'] and canon(proof['cameraBvh'])==old['cameraBvh']
  state['base']=base;state['props']=prop_digest(objects)
 want=3 if arm=='B' else 0
 scene.cycles.min_light_bounces=want
 now=settings(scene);expect={**state['base'],'minLightBounces':want};assert now==expect and prop_digest(objects)==state['props']
 return now
def save_linear(scene,file):
 # Read the just-rendered native Render Result. No new render and no guide.
 im=bpy.data.images.get('Render Result');assert im is not None
 q=scene.render.image_settings;old=(q.file_format,q.color_mode,q.color_depth,q.exr_codec)
 p=file.with_suffix('.exr');assert not p.exists()
 try:
  q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP'
  im.save_render(str(p),scene=scene)
 finally:
  q.file_format=old[0];q.color_mode=old[1];q.color_depth=old[2];q.exr_codec=old[3]
 assert p.is_file() and p.stat().st_size>1000
 return {'file':p.name,'sha256':H(p),'bytes':p.stat().st_size,'source':'native same Render Result, scene-linear EXR requested, independent header/float audit pending'}
def after(scene,arm,objects,expected,file):
 assert settings(scene)==expected and prop_digest(objects)==state['props']
 x=save_linear(scene,file);assert settings(scene)==expected and prop_digest(objects)==state['props']
 return x
src=ORIG.read_text()
patches=[
("if arm=='B':\n  collection,objects,rows=build_props", "if arm=='A0':\n  collection,objects,rows=build_props"),
("  assert not any(o.name.startswith('CG_ONLY_BAKERY_PROP_')for o in scene.objects)", "  assert len(objects)==48 and all(o.name in scene.objects for o in objects)"),
(" bpy.context.view_layer.update();assert digest()==initial\n file=out/(arm+'.png');", " bpy.context.view_layer.update();assert digest()==initial\n rr_settings=RR_BEFORE(scene,arm,objects,proof)\n file=out/(arm+'.png');"),
(" proof['arms'].append({'arm':arm,'sha256':H(file),'elapsedSeconds':round(time.monotonic()-start,3),'nativeSourceFingerprintUnchanged':True,'sceneLights':rig});save()", " elapsed=round(time.monotonic()-start,3);rr_linear=RR_AFTER(scene,arm,objects,rr_settings,file)\n proof['arms'].append({'arm':arm,'sha256':H(file),'elapsedSeconds':elapsed,'nativeSourceFingerprintUnchanged':True,'sceneLights':rig,'settings':rr_settings,'dressedPropFingerprint':RR_STATE['props'],'linearEXR':rr_linear});save()"),
(" if arm=='B':remove_props(scene,collection,objects)", " if arm=='A1':remove_props(scene,collection,objects)"),
("proof['terminal']='MUGI_D_SHELF_DRESSING_ACTUAL_COMPARE_PENDING';save()", "proof['terminal']='MUGI_HD_RR3_SINGLE_SAMPLING_PARAMETER_ACTUAL_PENDING';proof['historicalDressedImageSHA']=RR_HIST;proof['samplingCandidate']='Cycles min_light_bounces 0 to 3 only';save()")
]
for a,b in patches:assert src.count(a)==1,(a,src.count(a));src=src.replace(a,b)
ast.parse(src)
env={'__file__':str(ORIG),'__name__':'__main__','RR_BEFORE':before,'RR_AFTER':after,'RR_STATE':state,'RR_HIST':H(HIST/'B.png')}
exec(compile(src,str(ORIG),'exec'),env)
