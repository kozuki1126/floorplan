import bpy,json,pathlib
P=pathlib.Path;s=bpy.context.scene;s.render.engine='CYCLES'
r={'blenderVersion':bpy.app.version_string,'rendered':False,'cycles':{},'render':{}}
for obj,d in ((s.cycles,r['cycles']),(s.render,r['render'])):
 for p in obj.bl_rna.properties:
  if any(k in p.identifier.lower()for k in ('tile','persistent','bvh','compact','buffer','cache')):
   try:v=getattr(obj,p.identifier);d[p.identifier]={'value':str(v),'type':p.type,'description':p.description}
   except Exception as e:d[p.identifier]={'error':str(e)}
P('/tmp/atelier-streamed-exr-memory-actual-v1/renderer-settings-readonly.json').write_text(json.dumps(r,indent=2)+'\n')
