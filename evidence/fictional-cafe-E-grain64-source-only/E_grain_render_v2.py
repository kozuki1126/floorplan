"""One-factor E 24->64 spp diagnostic. Exact original E actual script with guarded in-memory hooks.
Blender -b -t 1 --python-exit-code 23 --python E_grain_render.py -- MODE E_SCRIPT E_PROJECT E_GLB E_RAW E_HIST_PIN OUT
Fresh process each arm; no source editing or denoise.
"""
import bpy,sys,json,pathlib,hashlib,struct,time
from pathlib import Path
def H(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()
def req(ok,why):
 if not ok:raise ValueError(why)

def stable(v):
 if isinstance(v,(str,bool,int,float)) or v is None:return v
 try:return tuple(v)
 except TypeError:return str(v)

def supplementary(objects):
 """Independent imported source fingerprint, including UVs/colors/packed images and visibility."""
 h=hashlib.sha256()
 def add(x):h.update(canon(x));h.update(b"\n")
 mats=set();images=set()
 for o in sorted(objects,key=lambda x:x.name):
  add([o.name,o.type,o.parent.name if o.parent else None,o.hide_render,o.hide_viewport,o.hide_get(),list(o.users_collection[i].name for i in range(len(o.users_collection))),[[float(v) for v in r] for r in o.matrix_world]])
  if o.type!="MESH":continue
  m=o.data
  add([m.name,len(m.vertices),len(m.polygons),len(m.edges),len(m.loops),m.uv_layers.active.name if m.uv_layers.active else None])
  for v in m.vertices:h.update(struct.pack("<3d",*v.co))
  for p in m.polygons:add([list(p.vertices),p.material_index,p.use_smooth])
  for uv in m.uv_layers:
   add([uv.name,uv.active_render,len(uv.data)])
   for q in uv.data:h.update(struct.pack("<2d",*q.uv))
  for a in m.color_attributes:
   add([a.name,a.domain,a.data_type,len(a.data)])
   for q in a.data:h.update(struct.pack("<4d",*q.color))
  for s in o.material_slots:
   add([s.link,s.material.name if s.material else None])
   if s.material:mats.add(s.material)
 for mat in sorted(mats,key=lambda x:x.name):
  add([mat.name,mat.use_nodes,list(mat.diffuse_color),mat.metallic,mat.roughness])
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    add([node.name,node.bl_idname,[(q.name,stable(q.default_value)) for q in node.inputs if hasattr(q,"default_value")]])
    im=getattr(node,"image",None)
    if im:images.add(im);add([node.name,im.name])
   add(sorted([(q.from_node.name,q.from_socket.name,q.to_node.name,q.to_socket.name) for q in mat.node_tree.links]))
 for im in sorted(images,key=lambda x:x.name):
  add([im.name,im.source,list(im.size),im.colorspace_settings.name,im.alpha_mode,len(im.packed_files)])
  # GLB's embedded textures must remain packed: no external lookup or replacement.
  req(len(im.packed_files)>0,"unpacked source texture HOLD "+im.name)
  for p in im.packed_files:
   h.update(hashlib.sha256(p.packed_file.data).digest())
 return h.hexdigest()


argv=sys.argv[sys.argv.index("--")+1:];req(len(argv)==7,"exact CLI")
mode=argv[0];e,project,glb,raw,pin,out=map(lambda x:Path(x).resolve(),argv[1:])
req(mode in ("A0","B","A1") and not out.exists(),"fresh arm")
PINS={e:"5f91919a1f521f278ffd1884312b42e60b7ec61443425ece92e3ef1e1335075c",e.parent/"lighting-plan.json":"22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8",e.parent/"path.py":"d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c",project:"56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7",glb:"6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663",raw:"289606bb20c70222c0e6f9483f55e2410cb81e82c2301d217f0b5feb8dfe3805",raw.parent/"cg-ceiling-raw.json":"81b1545fc2aeb45706f5734a12d81a4e9783539b76c194364034bb71e5644069",raw.parent.parent/"terminal.json":"e3cada58eca9b3a90f5f8258f4cbcba3d9b24fc0d678b842ab28ae54ca506df1",raw.parent.parent/"cad-proof.json":"af1fff55313c4b70ff1602f710c6032bef45f40b5b7e1b2e13bb9609d07875de"}
req(all(H(p)==h for p,h in PINS.items()),"E exact source/raw/script pins")
req(bpy.app.version_string=="4.3.2","exact renderer")
req(H(pin)=="32d2fcc0ea89f6561683fca7792b5414bdbe978b0abd4e931712acfd1e5faf45","immutable historical pin")
p=json.loads(pin.read_text());req(p['scope']=="E_GRAIN24_64_FIXED_SAMPLE_ONLY_PREREG" and p['historicalProjectSHA']==H(project) and p['historicalGLBSHA']==H(glb) and p['historicalRawSHA']==H(raw),"exact historical pin")
hist=Path(p['historicalReceiptPath']);img=hist.parent/"frame-000001.png"
req(H(hist)==p['historicalReceiptSHA'] and H(img)==p['historicalImageSHA'],"frozen historical E actual")
old=json.loads(hist.read_text());oh=old['header'];req(oh['scriptSHA']==H(e) and oh['samples']==24 and oh['denoise'] is False and old['terminal']=='PARTIAL_CHECKPOINT' and len(old['frames'])==1 and old['frames'][0]['frame']==1,"historical E actual single interior")
target=64 if mode=="B" else 24
state={"mode":mode,"targetSamples":target,"driverSHA":H(Path(__file__)),"originalEScriptSHA":H(e),"historicalPinSHA":H(pin),"historicalReceiptSHA":H(hist),"historicalImageSHA":H(img),"sourceGLBSHA":H(glb),"sourceProjectSHA":H(project)}
def init_hook(imported,digest,initial):
 req(initial==oh['sourceFingerprint'] and digest()==initial,"source historical exact")
 state['sourceSupplementaryInitial']=supplementary(imported)
def check_hook(imported,digest,initial):
 req(initial==oh['sourceFingerprint'] and digest()==initial and supplementary(imported)==state['sourceSupplementaryInitial'],"source change HOLD")
def settings_hook(scene,header):
 req(scene.render.engine=='CYCLES' and scene.cycles.device=='CPU' and scene.cycles.seed==17 and scene.cycles.samples==target and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.threads==1 and scene.render.resolution_x==960 and scene.render.resolution_y==540 and scene.render.resolution_percentage==100 and scene.view_settings.view_transform=='AgX' and scene.view_settings.exposure==0 and scene.view_settings.gamma==1,"exact render settings except samples")
 state['actualSettings']={'cyclesCPU':True,'seed':17,'samples':target,'adaptive':False,'denoise':False,'threads':1,'resolution':[960,540],'AgX':True,'maxBounces':scene.cycles.max_bounces,'diffuseBounces':scene.cycles.diffuse_bounces,'glossyBounces':scene.cycles.glossy_bounces,'transmissionBounces':scene.cycles.transmission_bounces}
 req(state['actualSettings']['maxBounces']==6 and state['actualSettings']['diffuseBounces']==3 and state['actualSettings']['glossyBounces']==3 and state['actualSettings']['transmissionBounces']==4,"bounces exact")
 # Compare the exact JSON representation used by the historical receipt, not
 # Python implementation types (e.g. resolution tuple versus JSON list).
 headerNormalized=json.loads(json.dumps(header))
 for k,v in oh.items():
  # Native actual ray fields populated later by original script; checked in post.
  if k not in ('samples','nativeOFFUpperImageFirstHitSamples','nativeCheckoutLowerImageFirstHitSamples'):req(headerNormalized[k]==v,"historical header preflight "+k)
src=e.read_text()
patches=[
 ("resolution=(960,540);samples=24;fps=None;timeline=[0,5.4,12.6]","resolution=(960,540);samples=GRAIN_SPP;fps=None;timeline=[0,5.4,12.6]"),
 ("initial=digest()\n","initial=digest()\nGRAIN_INIT(imported,digest,initial)\n"),
 ("assert not receiptPath.exists(),'new L2 diagnostic only'","GRAIN_SETTINGS(scene,header)\nassert not receiptPath.exists(),'new L2 diagnostic only'"),
 ("bpy.context.view_layer.update();assert digest()==initial\n","bpy.context.view_layer.update();assert digest()==initial\n GRAIN_CHECK(imported,digest,initial)\n"),
 ("assert f.stat().st_size>1000 and digest()==initial\n","assert f.stat().st_size>1000 and digest()==initial\n GRAIN_CHECK(imported,digest,initial)\n")
]
for a,b in patches:req(src.count(a)==1,"exact E splice "+a);src=src.replace(a,b)
state['splicedSourceSHA']=hashlib.sha256(src.encode()).hexdigest()
out.mkdir(parents=True,exist_ok=False);(out/'grain-preflight.json').write_text(json.dumps(state,indent=2)+'\n')
args=sys.argv[:];sys.argv=["blender","--",str(project),str(glb),str(raw),str(out),"stills","1","1","proposed"]
env={"__file__":str(e),"__name__":"__main__","GRAIN_SPP":target,"GRAIN_INIT":init_hook,"GRAIN_CHECK":check_hook,"GRAIN_SETTINGS":settings_hook}
start=time.monotonic()
try:
 exec(compile(src,str(e),"exec"),env)
 rr=json.loads((out/'walkthrough-receipt.json').read_text());h=rr['header'];req(rr['terminal']=='PARTIAL_CHECKPOINT' and len(rr['frames'])==1 and rr['frames'][0]['frame']==1,"one interior frame only")
 for k,v in oh.items():
  if k!='samples':req(h[k]==v,"historical complete E header "+k)
 req(h['samples']==target and rr['frames'][0]['camera']==old['frames'][0]['camera'],"same historical camera")
 state.update({"terminal":"PASS_E_GRAIN_TECHNICAL_SINGLE_ARM","sourceSupplementaryFinal":supplementary(env['imported']),"elapsedSplicedExecutionSeconds":round(time.monotonic()-start,3),"frameElapsedSeconds":rr['frames'][0]['elapsedSeconds'],"actualImageSHA":H(out/'frame-000001.png'),"actualReceiptSHA":H(out/'walkthrough-receipt.json')})
except BaseException as exc:
 state.update({"terminal":"HOLD","error":repr(exc)});(out/'grain-receipt.json').write_text(json.dumps(state,indent=2)+'\n');raise
finally:sys.argv=args
(out/'grain-receipt.json').write_text(json.dumps(state,indent=2)+'\n')
print("E_GRAIN_ARM_TECHNICAL_PASS",mode,target,flush=True)
