import bpy,_cycles,json,pathlib,os
P=pathlib.Path;scene=bpy.context.scene;scene.render.engine='CYCLES';vc=scene.view_layers[0].cycles
r={'blenderVersion':bpy.app.version_string,'buildHash':bpy.app.build_hash.decode() if isinstance(bpy.app.build_hash,bytes) else str(bpy.app.build_hash),'device':scene.cycles.device,'cyclesBuildOptions':{},'cyclesApi':{},'renderProperties':{},'viewLayerProperties':{},'rendered':False}
for n in dir(bpy.app.build_options):
 if any(k in n.lower()for k in('cycles','denois','oidn','embree','openimagedenoise','compositor')):r['cyclesBuildOptions'][n]=str(getattr(bpy.app.build_options,n))
for n in dir(_cycles):
 if any(k in n.lower()for k in('denois','oidn','device','guiding','with_')):
  o=getattr(_cycles,n);r['cyclesApi'][n]=str(o)
for k in ('denoiser','use_denoising','denoising_input_passes','denoising_prefilter','denoising_quality','denoising_use_gpu','use_adaptive_sampling','adaptive_threshold','adaptive_min_samples','use_guiding','use_light_tree','sample_clamp_direct','sample_clamp_indirect'):
 if hasattr(scene.cycles,k):
  p=scene.cycles.bl_rna.properties[k];r['renderProperties'][k]={'value':str(getattr(scene.cycles,k)),'enum':[x.identifier for x in p.enum_items]if p.type=='ENUM'else None}
for k in ('denoising_store_passes','use_pass_sample_count','use_pass_volume_direct','use_pass_volume_indirect'):
 if hasattr(vc,k):r['viewLayerProperties'][k]=str(getattr(vc,k))
for k in ('use_pass_diffuse_direct','use_pass_diffuse_indirect','use_pass_diffuse_color','use_pass_glossy_direct','use_pass_glossy_indirect','use_pass_glossy_color','use_pass_transmission_direct','use_pass_transmission_indirect','use_pass_transmission_color','use_pass_emit','use_pass_environment'):
 if hasattr(scene.view_layers[0],k):r['viewLayerProperties'][k]=str(getattr(scene.view_layers[0],k))
r['cpuName']=next((l.split(':',1)[1].strip()for l in open('/proc/cpuinfo')if l.startswith('model name')),'unknown')
P('/tmp/atelier-denoise-capability-v1.json').write_text(json.dumps(r,indent=2)+'\n')
