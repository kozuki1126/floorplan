"""E24 true HDR+guide capture from exact E scene, no denoise.
Blender ... -- CAPTURE E_SCRIPT E_PROJECT E_GLB E_RAW E_HIST_PIN OUT.
Adds only data passes and identity compositor output; strict historical PNG RGB check external.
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

def supplementary(objects,normalize_target=False):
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
    add([node.name,node.bl_idname,[(q.name,("exact-target-emission-socket" if normalize_target and mat.name=="天井・白" and node.bl_idname=="ShaderNodeBsdfPrincipled" and q.name in {"Emission Color","Emission Strength"} else stable(q.default_value))) for q in node.inputs if hasattr(q,"default_value")]])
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
req(mode in ("PASSIVE_ENERGY_A","PASSIVE_ENERGY_B") and not out.exists(),"fresh passive presentation energy study")
scenario_file=Path(__file__).resolve().parent/"scenario.json";scenario=json.loads(scenario_file.read_text());req(H(scenario_file)=="d04ae1652217a058daca441d03ad9b271942fcd4a107f4358ea2f233766cd3a5","exact explicit scenario")
energy=18 if mode=="PASSIVE_ENERGY_A" else 36
passive_old=Path("/tmp/passive-E24-guide-actual/CAPTURE");req(H(passive_old/"guide-receipt.json")=="a1dfbfb954eaf12449d910f2b020efa48d772b8f5f0c09de90b1c8f842ea46a0" and H(passive_old/"walkthrough-receipt.json")=="107a555160de9f93c958f6baa672dac783fdf3a55d8b28bf0f3caff91c5f14f8" and H(passive_old/"frame-000001.png")=="1e2fddf8a0d788cd23bcc07385e26e53e3fc4b9d71e712b1ab99f16ccfdd82ec","exact previous passive actual image/source receipt")
passive_hist=json.loads((passive_old/"walkthrough-receipt.json").read_text());passive_guide=json.loads((passive_old/"guide-receipt.json").read_text())
LEGACY=Path("/tmp/cafe-E-checkout-actual-W900/B/cg-visible-include.glb")
PUBLIC=Path("/tmp/cg-passive-ceiling-MUGI-v2-actual/terminal-path-corrected.json")
PUBLIC_AB=PUBLIC.parent/"AB-raw.json"
LEGACY_SHA="6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663"
PASSIVE_SHA="1593ccd952fce728b85a55b1a26e87dd313da276b97ef4587b5687a7375e6ffc"
PINS={e:"5f91919a1f521f278ffd1884312b42e60b7ec61443425ece92e3ef1e1335075c",e.parent/"lighting-plan.json":"22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8",e.parent/"path.py":"d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c",project:"56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7",glb:PASSIVE_SHA,LEGACY:LEGACY_SHA,PUBLIC:"c3f404fbe3f5bd8b66f17adee5e8d8e6880f2942277e35f39b95f03ff0ba88ff",PUBLIC_AB:"23da900bd7935fd12ce39ac0d6ddf4af1654d545bc3668fa10f5dbfb0bed1651",Path("/tmp/E24-oidn-actual/CAPTURE/guide-receipt.json"):"35da3b7d886f48a1efb46df2dd5b7e96d76db9365824f990e43789f4a473da1e",raw:"289606bb20c70222c0e6f9483f55e2410cb81e82c2301d217f0b5feb8dfe3805",raw.parent/"cg-ceiling-raw.json":"81b1545fc2aeb45706f5734a12d81a4e9783539b76c194364034bb71e5644069",raw.parent.parent/"terminal.json":"e3cada58eca9b3a90f5f8258f4cbcba3d9b24fc0d678b842ab28ae54ca506df1",raw.parent.parent/"cad-proof.json":"af1fff55313c4b70ff1602f710c6032bef45f40b5b7e1b2e13bb9609d07875de"}
req(all(H(p)==h for p,h in PINS.items()),"exact legacy and passive source/raw/script pins")
public=json.loads(PUBLIC.read_text());pr=public["raw"]
req(public["status"]=="PASS_PUBLIC_PASSIVE_CEILING_ONLY" and public["actualArmChecks"]=={"A0":53,"B":93,"A1":53} and pr["status"]=="PASS_RAW_PASSIVE_CEILING_ONLY" and pr["legacySha256"]==LEGACY_SHA and pr["passiveSha256"]==PASSIVE_SHA and pr["sourceSha256"]==H(project) and pr["node"]==847 and pr["material"]==181 and pr["fixtureCount"]==40 and pr["binSha256"]=="5e76d271f20519f28ea2beec3370c5797085bcf832c620b53180aba720f20508","strict adopted-source-independent actual raw PASS")
req(pr["evidence"]=={"policy":"passive-registered-white","changedCeilingIds":["ceiling-fictional-cafe-morning-light-reference-v1"],"untouchedCeilingIds":[]},"sole admitted ceiling")
req(bpy.app.version_string=="4.3.2","exact renderer")
req(H(pin)=="32d2fcc0ea89f6561683fca7792b5414bdbe978b0abd4e931712acfd1e5faf45","immutable historical pin")
p=json.loads(pin.read_text());req(p['scope']=="E_GRAIN24_64_FIXED_SAMPLE_ONLY_PREREG" and p['historicalProjectSHA']==H(project) and p['historicalGLBSHA']==LEGACY_SHA and p['historicalRawSHA']==H(raw),"exact historical pin")
hist=Path(p['historicalReceiptPath']);img=hist.parent/"frame-000001.png"
req(H(hist)==p['historicalReceiptSHA'] and H(img)==p['historicalImageSHA'],"frozen historical E actual")
old=json.loads(hist.read_text());oh=old['header'];req(oh['scriptSHA']==H(e) and oh['samples']==24 and oh['denoise'] is False and old['terminal']=='PARTIAL_CHECKPOINT' and len(old['frames'])==1 and old['frames'][0]['frame']==1,"historical E actual single interior")
target=24
state={"presentationScenarioSHA":H(scenario_file),"energySettingWEach":energy,"totalInternalSettingW":energy*9,"mode":mode,"targetSamples":target,"driverSHA":H(Path(__file__)),"originalEScriptSHA":H(e),"historicalPinSHA":H(pin),"historicalReceiptSHA":H(hist),"historicalImageSHA":H(img),"sourceGLBSHA":H(glb),"sourceProjectSHA":H(project)}
def target_witness(objects,passive):
 # Raw gate identifies exact node847/material181; verify same native owner and exact socket semantics.
 candidates=[o for o in objects if o.type=="MESH" and o.name=="Ceiling_主天井_架空意匠参考_FL2740_"]
 req(len(candidates)==1,"unique actual registered ceiling node name")
 obj=candidates[0];req(obj.get("selectableType")=="ceiling" and obj.get("selectableId")=="ceiling-fictional-cafe-morning-light-reference-v1" and bool(obj.get("ceilingCutaway")),"actual Blender registered ceiling metadata")
 req(len(obj.material_slots)==1,"sole source ceiling material")
 mat=obj.material_slots[0].material
 req(mat and mat.name=="天井・白" and mat.get("materialDefinitionId")=="mat_ceiling_white" and mat.use_nodes,"actual ceiling source material identity")
 owners=[o.name for o in objects if o.type=="MESH" and any(slot.material==mat for slot in o.material_slots)]
 req(owners==[obj.name],"unique actual source material owner")
 nodes=[n for n in mat.node_tree.nodes if n.bl_idname=="ShaderNodeBsdfPrincipled"];req(len(nodes)==1,"one Principled ceiling surface")
 n=nodes[0];co=n.inputs["Emission Color"];strength=n.inputs["Emission Strength"]
 req(not co.is_linked and not strength.is_linked,"no emission texture or indirect shader link")
 rgba=tuple(co.default_value);st=float(strength.default_value);effective=tuple(c*st for c in rgba[:3])
 if passive:req(effective==(0.,0.,0.),"passive native ceiling effective radiance must be exact zero")
 else:
  expected=tuple(struct.unpack("<f",struct.pack("<f",x))[0] for x in (0.6583748172725346,0.5972017883558645,0.4969329950515914))
  req(rgba[:3]==expected and st==1. and rgba[3]==1.,"legacy native ceiling exact source emission")
 return {"object":obj.name,"material":mat.name,"principled":n.name,"emissionColor":rgba,"emissionStrength":st,"effectiveRGB":effective,"owners":owners}
# Preflight through original importer, no source mutation; the original render script
# separately factory-resets and imports the passive artifact again.
def legacy_preflight():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(LEGACY));bpy.context.view_layer.update()
 old_objects=list(bpy.context.scene.objects)
 req(supplementary(old_objects)=="e7494cab6964dc4bec74e60bbc8c449b96c5b8eb5cdc8d6264a9846d83bf1074","legacy source supplementary exact")
 state["legacyNativeEmission"]=target_witness(old_objects,False)
 state["legacyNormalizedFingerprint"]=supplementary(old_objects,True)
 state["legacySupplementaryFingerprint"]="e7494cab6964dc4bec74e60bbc8c449b96c5b8eb5cdc8d6264a9846d83bf1074"
def init_hook(imported,digest,initial):
 req(digest()==initial and initial!=oh["sourceFingerprint"],"new passive raw imported source fingerprint")
 state["sourceSupplementaryInitial"]=supplementary(imported)
 state["passiveNativeEmission"]=target_witness(imported,True)
 state["passiveNormalizedFingerprint"]=supplementary(imported,True)
 req(state["passiveNormalizedFingerprint"]==state["legacyNormalizedFingerprint"],"full imported source graph exact except two admitted target emission sockets")
 state["sourceFingerprintInitial"]=initial
 req(initial==passive_hist["header"]["sourceFingerprint"] and state["sourceSupplementaryInitial"]==passive_guide["sourceSupplementaryInitial"],"prior passive source fingerprint exact")
def check_hook(imported,digest,initial):
 req(initial==state["sourceFingerprintInitial"] and digest()==initial and supplementary(imported)==state["sourceSupplementaryInitial"] and supplementary(imported,True)==state["legacyNormalizedFingerprint"],"passive source change HOLD")
 req(target_witness(imported,True)==state["passiveNativeEmission"],"passive emission change HOLD")
def lighting_hook(scene,imported,proposal):
 # Bind exactly the same nine baseline analytic area lamps to nine actual source OFF diffusers. No source material changes.
 req(scenario['sourceProjectSHA']==H(project) and scenario['sourcePassiveGLBSHA']==H(glb),'scenario source exact')
 by={x['fixtureId']:x for x in scenario['emitters']};req(len(by)==9 and len(proposal)==9,'nine exact fixture roles')
 rows=json.loads(project.read_text());fx={f['id']:f for f in rows['fixtures']}
 req(len(rows['ceilings'])==1,'sole source host ceiling')
 def owner(obj):
  while obj:
   k=obj.get('selectableId')
   if k in by:return k
   for k in by:
    if obj.name.endswith(k):return k
   obj=obj.parent
  return None
 role={}
 for obj in imported:
  if obj.type!='MESH' or len(obj.data.materials)!=1 or not owner(obj):continue
  mat=obj.data.materials[0]
  if not mat or not mat.name.startswith('Milky polycarbonate inactive diffuser'):continue
  fid=owner(obj);req(fid not in role,'one source diffuser each');info=by[fid];f=fx[fid];req(f['assetPresetId']==info['presetId']=='panasonic-xfx450denle9' and info['hostCeilingId']==rows['ceilings'][0]['id'],'exact source preset host')
  obj.data.calc_loop_triangles();req(len(obj.data.loop_triangles)==212,'source diffuser triangles')
  coords=[tuple(obj.matrix_world@v.co)for v in obj.data.vertices];lo=[min(v[i]for v in coords)for i in range(3)];hi=[max(v[i]for v in coords)for i in range(3)]
  cx,cy=[v/1000 for v in info['planCenterMm']];req(info['planCenterMm']==[round((f['x']+f['width']/2)*1000),round((f['y']+f['depth']/2)*1000)],'fixture exact center')
  expectedlo=[cx-4.5-.605,-(cy-5.75)-.038,2.69];expectedhi=[cx-4.5+.605,-(cy-5.75)+.038,2.711];req(all(abs(x-y)<1e-6 for x,y in zip(lo,expectedlo)) and all(abs(x-y)<1e-6 for x,y in zip(hi,expectedhi)),'source diffuser exact geometry');role[fid]=obj
 req(set(role)==set(by),'source diffuser all nine')
 old_rows=passive_hist['header']['proposedInternalLights'];req(proposal==old_rows,'original exact same nine baseline lamps before modification')
 req(len([o for o in scene.objects if o.type=='LIGHT'])==12,'original three exterior plus nine analytic lamps only')
 for row in proposal:
  fid='fixture-fictional-cafe-light-reference-'+row['sourcePlacementKey'];req(fid in by,'exact source identity')
  lamp=bpy.data.objects[row['name']];req(lamp.data.energy==18 and lamp.data.shape=='RECTANGLE' and abs(lamp.location.z-2.689)<1e-6,'baseline plane and energy')
  lamp['presentationFixtureId']=fid;lamp.data.energy=energy;req(lamp.data.energy==energy,'energy knob exact readback');row['energyW']=lamp.data.energy
 req(sum(row['energyW']for row in proposal)==energy*9,'energy total exact; no duplicate emitter')
 state['fixtureLightIdBindings']=sorted(by);state['presentedAnalyticLights']=json.loads(json.dumps(proposal));state['sourceOffGeometryUnmodified']=True
 def lightcheck():
  req(len([o for o in scene.objects if o.type=='LIGHT'])==12,'same total light objects')
  for row in proposal:
   lamp=bpy.data.objects[row['name']];req(lamp.data.energy==energy and lamp['presentationFixtureId']=='fixture-fictional-cafe-light-reference-'+row['sourcePlacementKey'],'energy/source binding preserved')
 lightcheck();state['lightCheckInstalled']=True
 return lightcheck
def settings_hook(scene,header):
 req(scene.render.engine=='CYCLES' and scene.cycles.device=='CPU' and scene.cycles.seed==17 and scene.cycles.samples==target and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.threads==1 and scene.render.resolution_x==960 and scene.render.resolution_y==540 and scene.render.resolution_percentage==100 and scene.view_settings.view_transform=='AgX' and scene.view_settings.exposure==0 and scene.view_settings.gamma==1,"exact render settings except samples")
 state['actualSettings']={'cyclesCPU':True,'seed':17,'samples':target,'adaptive':False,'denoise':False,'threads':1,'resolution':[960,540],'AgX':True,'maxBounces':scene.cycles.max_bounces,'diffuseBounces':scene.cycles.diffuse_bounces,'glossyBounces':scene.cycles.glossy_bounces,'transmissionBounces':scene.cycles.transmission_bounces}
 req(state['actualSettings']['maxBounces']==6 and state['actualSettings']['diffuseBounces']==3 and state['actualSettings']['glossyBounces']==3 and state['actualSettings']['transmissionBounces']==4,"bounces exact")
 # Compare the exact JSON representation used by the historical receipt, not
 # Python implementation types (e.g. resolution tuple versus JSON list).
 headerNormalized=json.loads(json.dumps(header))
 for k,v in oh.items():
  # Native actual ray fields populated later by original script; checked in post.
  if k not in ('samples','glbSHA','sourceFingerprint','nativeOFFUpperImageFirstHitSamples','nativeCheckoutLowerImageFirstHitSamples','proposedInternalLights'):req(headerNormalized[k]==v,"historical header preflight "+k)
 req(headerNormalized['proposedInternalLights']==state['presentedAnalyticLights'],'energy-only presentation rows')
 req(headerNormalized['glbSHA']==PASSIVE_SHA and headerNormalized['sourceFingerprint']==state['sourceFingerprintInitial'],'exact passive native header')
 # The only new operations: true Cycles guides and identity compositor output.
 req(len(scene.view_layers)==1,"one original view layer")
 vl=scene.view_layers[0];req(hasattr(vl.cycles,"denoising_store_passes"),"denoise data pass property unavailable")
 vl.cycles.denoising_store_passes=True
 req(vl.cycles.denoising_store_passes is True and scene.cycles.use_denoising is False,"guide pass readback; denoise remains OFF")
 scene.use_nodes=True;scene.render.use_compositing=True
 tree=scene.node_tree;tree.nodes.clear()
 rl=tree.nodes.new('CompositorNodeRLayers');rl.layer=vl.name
 comp=tree.nodes.new('CompositorNodeComposite')
 bpy.context.view_layer.update()
 outputs={x.name:x for x in rl.outputs}
 needed={"beauty":"Image","albedo":"Denoising Albedo","normal":"Denoising Normal"}
 state["renderLayerOutputs"]=[{"name":x.name,"enabled":bool(x.enabled)} for x in rl.outputs]
 req(all(name in outputs and outputs[name].enabled for name in needed.values()),("true guide sockets unavailable",list(outputs)))
 tree.links.new(outputs["Image"],comp.inputs["Image"])
 g=out/'guide';g.mkdir(exist_ok=False)
 for key,socket in needed.items():
  node=tree.nodes.new('CompositorNodeOutputFile');node.name="GUIDE_"+key;node.base_path=str(g)
  node.format.file_format='OPEN_EXR';node.format.color_mode='RGB';node.format.color_depth='32';node.format.exr_codec='ZIP'
  node.file_slots[0].path=key+"-"
  tree.links.new(outputs[socket],node.inputs[0])
 req(comp.inputs['Image'].is_linked,"identity compositor")
 state["captureSettings"]={"viewLayer":vl.name,"storePasses":True,"denoise":False,"fileFormat":"OPEN_EXR","depth":32,"codec":"ZIP","sockets":needed,"displayDevice":scene.display_settings.display_device,"viewTransform":scene.view_settings.view_transform,"look":scene.view_settings.look,"exposure":scene.view_settings.exposure,"gamma":scene.view_settings.gamma,"useCurveMapping":scene.view_settings.use_curve_mapping,"filmTransparent":scene.render.film_transparent,"pngColorMode":scene.render.image_settings.color_mode,"pngColorDepth":scene.render.image_settings.color_depth}
 req(state['captureSettings']['filmTransparent'] is False and state['captureSettings']['viewTransform']=='AgX',"original output color config")
src=e.read_text()
patches=[
 # Historical raw and CAD proofs remain the exact legacy source predecessor; the
 # independently pinned public passive terminal above proves all geometry/BIN unchanged.
 ("r['glbSha256']==H(glb)","r['glbSha256']==PASSIVE_LEGACY_SHA"),
 ("arm['cgSHA']==H(glb)","arm['cgSHA']==PASSIVE_LEGACY_SHA"),
 ("resolution=(960,540);samples=24;fps=None;timeline=[0,5.4,12.6]","resolution=(960,540);samples=GRAIN_SPP;fps=None;timeline=[0,5.4,12.6]"),
 ("assert len([o for o in scene.objects if o.type=='MESH'])==sum(o.type=='MESH' for o in imported)\nassert digest()==initial\n", "assert len([o for o in scene.objects if o.type=='MESH'])==sum(o.type=='MESH' for o in imported)\nassert digest()==initial\nGRAIN_LIGHT_CHECK=GRAIN_LIGHTS(scene,imported,proposal)\n"),
 ("initial=digest()\n","initial=digest()\nGRAIN_INIT(imported,digest,initial)\n"),
 ("assert not receiptPath.exists(),'new L2 diagnostic only'","GRAIN_SETTINGS(scene,header)\nassert not receiptPath.exists(),'new L2 diagnostic only'"),
 ("bpy.context.view_layer.update();assert digest()==initial\n","bpy.context.view_layer.update();assert digest()==initial\n GRAIN_CHECK(imported,digest,initial)\n"),
 ("assert f.stat().st_size>1000 and digest()==initial\n","assert f.stat().st_size>1000 and digest()==initial\n GRAIN_CHECK(imported,digest,initial)\n")
]
for a,b in patches:req(src.count(a)==1,"exact E splice "+a);src=src.replace(a,b)
state['splicedSourceSHA']=hashlib.sha256(src.encode()).hexdigest()
state.update({"legacyGLBSHA":LEGACY_SHA,"publicTerminalSHA":H(PUBLIC),"publicABRawSHA":H(PUBLIC_AB),"legacyRawReceiptSHA":H(raw),"rawAdmission":"historical E native raw predecessor plus current passive strict whole JSON/BIN material-only proof; no fabricated passive raw receipt"})
out.mkdir(parents=True,exist_ok=False)
try:legacy_preflight()
except BaseException as exc:
 state.update({"terminal":"HOLD_LEGACY_NATIVE_PREFLIGHT","error":repr(exc)});(out/'guide-receipt.json').write_text(json.dumps(state,indent=2)+'\n');raise
(out/'guide-preflight.json').write_text(json.dumps(state,indent=2)+'\n')
args=sys.argv[:];sys.argv=["blender","--",str(project),str(glb),str(raw),str(out),"stills","1","1","proposed"]
env={"__file__":str(e),"__name__":"__main__","GRAIN_SPP":target,"GRAIN_INIT":init_hook,"GRAIN_CHECK":check_hook,"GRAIN_LIGHTS":lighting_hook,"GRAIN_SETTINGS":settings_hook,"PASSIVE_LEGACY_SHA":LEGACY_SHA}
start=time.monotonic()
try:
 exec(compile(src,str(e),"exec"),env)
 rr=json.loads((out/'walkthrough-receipt.json').read_text());h=rr['header'];req(rr['terminal']=='PARTIAL_CHECKPOINT' and len(rr['frames'])==1 and rr['frames'][0]['frame']==1,"one interior frame only")
 for k,v in oh.items():
  if k not in ('samples','glbSHA','sourceFingerprint','proposedInternalLights'):req(h[k]==v,"historical complete E header "+k)
 req(h['proposedInternalLights']==state['presentedAnalyticLights'],'energy-only presentation receipt');env['GRAIN_LIGHT_CHECK']()
 req(h['samples']==target and h['glbSHA']==PASSIVE_SHA and h['sourceFingerprint']==state['sourceFingerprintInitial'] and rr['frames'][0]['camera']==old['frames'][0]['camera'],"same historical camera")
 guides={}
 for k in ("beauty","albedo","normal"):
  files=list((out/"guide").glob(k+"-*.exr"));req(len(files)==1 and files[0].stat().st_size>1000,"actual guide EXR missing "+k)
  guides[k]={"file":str(files[0].relative_to(out)),"sha256":H(files[0]),"bytes":files[0].stat().st_size}
 state.update({"terminal":"PASS_PASSIVE_PRESENTATION_ENERGY_CAPTURE_TECHNICAL_ONLY","sourceSupplementaryFinal":supplementary(env['imported']),"elapsedSplicedExecutionSeconds":round(time.monotonic()-start,3),"frameElapsedSeconds":rr['frames'][0]['elapsedSeconds'],"actualImageSHA":H(out/'frame-000001.png'),"actualReceiptSHA":H(out/'walkthrough-receipt.json'),"guideEXR":guides})
except BaseException as exc:
 state.update({"terminal":"HOLD","error":repr(exc)});(out/'guide-receipt.json').write_text(json.dumps(state,indent=2)+'\n');raise
finally:sys.argv=args
(out/'guide-receipt.json').write_text(json.dumps(state,indent=2)+'\n')
print("PASSIVE_PRESENTATION_ENERGY_CAPTURE_TECHNICAL_PASS",mode,energy,target,flush=True)
