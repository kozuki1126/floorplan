#!/usr/bin/env python3
"""LOCAL MART 32spp original source: four light-group attribution passes + Combined, no relighting."""
import pathlib,hashlib,ast,os
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prev=P('/tmp/localmart-close-minbounce32-driver-v1.py');assert H(prev)=='08dc6999a1709edeaaa80a90ea765dc9ae2416998aa4d2d51e029ac8f0680f76'
os.environ['LOCALMART_MIN_BOUNCE_ARM']='A0'
MODE='A0';MIN_BOUNCE=0
# Compose only pinned outer source layers, no Blender invocation until final exact extension.
outer=prev.read_text();end="exec(compile(s,str(prev),'exec'),globals(),globals())";assert outer.count(end)==1
env={};exec(compile(outer.replace(end,'composed=s'),str(prev),'exec'),env)
outer=env['composed'];end="exec(compile(s,str(p),'exec'),globals(),globals())";assert outer.count(end)==1
env2={};exec(compile(outer.replace(end,'composed=s'),str(env['prev']),'exec'),env2);s=env2['composed'];stockbytes=env2['stockbytes']
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
# Rename min-bounce-specific receipt fields; this is a pass-only actual diagnostic.
s=s.replace("r['rrStudyScope']","r['transportScope']")
rep("'singleChangedField':'minLightBounces','oneVariableOnly':True,'noCompositorGuideFilterChange':True,'pathEventCountsNotMeasured':True","'singleChangedField':'lightgroupAndDiagnosticPassAttributionOnly','nativeLightTransportUnchanged':True,'noFilterNoRelight':True,'pathEventCountsNotMeasured':True")
rep("  cameraSignatures=[]\n  for phase,sh in [('B32',shots[1])]:",r"""  cameraSignatures=[]
  reference=P('/tmp/localmart-close-minbounce32-A0-v1');ref=json.loads(exact(reference/'receipt.json','4752236871b827cb8b5d95e22d5e5e74b73ed2cc2cb90853b3a4c86bd5343e09'))
  need(ref['rrStudyScope']['historicalDecodedExact']and ref['rrStudyScope']['samplerActual']==sampler and ref['frames'][0]['decodedRGBSHA']=='d8cced5e7696440a9e35c37f4ba4669a46f16372b9761d175581cf0bf135da7c' and H((reference/ref['frames'][0]['file']).read_bytes())=='da9bb32038f58d59cb98e3a43845204e6789d9eae02dab1f8ec82259fab2207b','exact current private min0 reference')
  need(len(s.view_layers)==1 and bpy.context.view_layer==s.view_layers[0],'single source view layer')
  vl=s.view_layers[0];need(len(vl.lightgroups)==0 and s.world.lightgroup=='' and not s.use_nodes and not s.render.use_compositing and not vl.cycles.denoising_store_passes,'original empty attribution/pass setup')
  allMeshes=list(meshes)+list(stockObjects);allLights=list(rig)+list(props);stockDigest0=base.digest(stockObjects)
  need(len(stockObjects)==18 and len(props)==12 and len(rig)==3 and len(allLights)==15 and all(o.type=='MESH' for o in allMeshes) and all(o.type=='LIGHT' for o in allLights),'all emitting-capable source object roster')
  need({o.as_pointer()for o in allMeshes}=={o.as_pointer()for o in s.objects if o.type=='MESH'}and {o.as_pointer()for o in allLights}=={o.as_pointer()for o in s.objects if o.type=='LIGHT'} and all(o.type in ('MESH','LIGHT','EMPTY','CAMERA')for o in s.objects),'every potentially emitting scene object accounted, no arbitrary hidden sources')
  need(all(o.lightgroup=='' for o in s.objects),'original empty per-object light group; no overwrite of existing group')
  names=['SOURCE_XFX12','EXTERNAL_RIG3','NEUTRAL_WORLD','MESH_EMISSION']
  for name in names:need(vl.lightgroups.add(name=name).name==name,'exact lightgroup creation')
  need([z.name for z in vl.lightgroups]==names,'exact lightgroup definition order')
  vl.active_lightgroup_index=len(names)-1
  need(bpy.ops.scene.view_layer_remove_lightgroup.poll(),'private cleanup operator preflight')
  for o in props:o.lightgroup=names[0]
  for o in rig:o.lightgroup=names[1]
  s.world.lightgroup=names[2]
  for o in allMeshes:o.lightgroup=names[3]
  rows=[{'object':o.name,'type':o.type,'group':o.lightgroup,'owner':o.get('cgSourceOwnerId') if o.type=='LIGHT' else ownerByPtr.get(o.as_pointer()) if o in meshes else o.get('sourceShelfOwnerId'),'stockOnly':o in stockObjects}for o in sorted(allMeshes+allLights,key=lambda z:z.name)]
  def assign_guard():
   need(base.digest(stockObjects)==stockDigest0,'private fictional stock mesh/material exact')
   need([g.name for g in vl.lightgroups]==names and s.world.lightgroup==names[2] and all(o.lightgroup==names[0]for o in props)and all(o.lightgroup==names[1]for o in rig)and all(o.lightgroup==names[3]for o in allMeshes)and all(o.lightgroup==''for o in s.objects if o.type in ('EMPTY','CAMERA')),'actual complete group assignment exact')
  assign_guard()
  # Material emission inventory is descriptive only, no assumption of visibility or physical emission.
  mats=sorted({sl.material for o in allMeshes for sl in o.material_slots if sl.material},key=lambda z:z.name);matRows=[]
  for ma in mats:
   potential=[];unknown=[]
   if ma.node_tree:
    for nd in ma.node_tree.nodes:
     if nd.bl_idname in ('ShaderNodeEmission','ShaderNodeGroup','ShaderNodeAddShader','ShaderNodeMixShader'):
      (potential if nd.bl_idname=='ShaderNodeEmission'else unknown).append([nd.name,nd.bl_idname])
     if nd.bl_idname=='ShaderNodeBsdfPrincipled':
      es=nd.inputs.get('Emission Strength');ec=nd.inputs.get('Emission Color')
      if es is None or ec is None:unknown.append([nd.name,'unrecognizedEmissionSockets'])
      elif es.is_linked or ec.is_linked or float(es.default_value)!=0:potential.append([nd.name,'principledEmissionPotential',bool(es.is_linked),bool(ec.is_linked),float(es.default_value),vec(ec.default_value)])
   matRows.append({'name':ma.name,'potentialEmissionSockets':potential,'nontrivialOrUnknownGraph':unknown})
  # No light relinking, energy changes, guide passes, filters, or group synthesis.
  originalSampler=dict(sampler);originalCompositorTreePresent=s.node_tree is not None
  s.use_nodes=True;s.render.use_compositing=True;treeGroup=s.node_tree;need(treeGroup is not None,'private compositor available')
  treeGroup.nodes.clear();rl=treeGroup.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;com=treeGroup.nodes.new('CompositorNodeComposite');treeGroup.links.new(rl.outputs['Image'],com.inputs['Image'])
  slots={};sources=[('Image','Combined','RGBA')]+[('Combined_'+n,n,'RGB')for n in names]
  for sock,role,mode in sources:
   need(sock in rl.outputs and rl.outputs[sock].enabled,'actual required light group pass '+sock)
   nd=treeGroup.nodes.new('CompositorNodeOutputFile');nd.base_path=str(a.out);nd.format.file_format='OPEN_EXR';nd.format.color_mode=mode;nd.format.color_depth='32';nd.format.exr_codec='ZIP';nd.file_slots[0].path=role+'-';treeGroup.links.new(rl.outputs[sock],nd.inputs[0]);slots[role]=nd
  need(len(treeGroup.links)==6 and not vl.cycles.denoising_store_passes and not s.cycles.use_denoising,'five linear data outputs plus identity display only')
  sampler=sampler_signature();need({k:v for k,v in sampler.items()if k not in ('compositor','compositing')}=={k:v for k,v in originalSampler.items()if k not in ('compositor','compositing')}and sampler['compositor'] and sampler['compositing'],'only pass graph flags differ')
  r['transportScope'].update(originalSampler=originalSampler,attributionSampler=sampler,groupNames=names,groupAssignments=rows,world={'name':s.world.name,'group':s.world.lightgroup,'color':vec(bg.inputs[0].default_value),'strength':float(bg.inputs[1].default_value)},meshEmissionInventory=matRows,stockDigestInitial=stockDigest0,meshEmissionScope='all imported and CG stock meshes grouped, potential/unknown sockets are descriptive; actual visible contribution only via validated pass',groupCounts={n:sum(x['group']==n for x in rows)+(1 if n=='NEUTRAL_WORLD'else 0)for n in names},passSockets=[{'socket':a,'role':b,'channels':c}for a,b,c in sources],noSourceRelight=True,noFilter=True,privateOutputOnly=True,originalCompositorTreePresent=originalCompositorTreePresent,priorMin0ReceiptSHA=H((reference/'receipt.json').read_bytes()))
  save(rp,r)
  for phase,sh in [('TRANSPORT32',shots[1])]:""")
rep("camFP=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)\n   need(json.loads(json.dumps(camFP))", "camFP=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)\n   assign_guard();need(json.loads(json.dumps(camFP))")
rep("if MODE=='A0':need(r['transportScope']['historicalDecodedExact'],'fresh A0 exact historical 32spp decoded HOLD')",r"""r['transportScope']['historicalPresentationGate']='PASS_EXACT'if r['transportScope']['historicalDecodedExact']else'HOLD_HISTORICAL_DECODED_DIFFERENCE_SEPARATE'
   # Actual pass files only; no sum or synthesized image here.
   outputs=[]
   for sock,role,mode in sources:
    p=a.out/f'{role}-{s.frame_current:04d}.exr';need(p.is_file()and p.stat().st_size>100,'actual EXR '+role)
    with p.open('rb')as f:need(f.read(4)==b'\x76\x2f\x31\x01','EXR magic')
    outputs.append({'socket':sock,'role':role,'channels':mode,'file':p.name,'bytes':p.stat().st_size,'sha256':H(p.read_bytes())})
   need(len(list(a.out.glob('*.exr')))==5,'exact five actual EXRs')
   r['transportScope']['outputs']=outputs;assign_guard();guard()
   # Restore private attribution membership/definitions/flags before original source cleanup.
   for o in allMeshes+allLights:o.lightgroup=''
   s.world.lightgroup=''
   treeGroup.nodes.clear()
   for i in range(len(names)-1,-1,-1):
    vl.active_lightgroup_index=i;need(bpy.ops.scene.view_layer_remove_lightgroup()=={'FINISHED'},'private lightgroup removal')
   s.use_nodes=False;s.render.use_compositing=False;sampler=originalSampler;bpy.context.view_layer.update()
   need(len(vl.lightgroups)==0 and all(o.lightgroup==''for o in s.objects)and s.world.lightgroup=='' and not s.use_nodes and not s.render.use_compositing,'private attribution rollback exact')
   guard();need(base.digest(stockObjects)==stockDigest0,'private stock digest exact after restore');r['transportScope']['stockDigestFinal']=base.digest(stockObjects);r['transportScope']['privateAttributionRestored']=True;r['transportScope']['privateCompositorTreePresentAfterDisable']=s.node_tree is not None;r['transportScope']['noBlendSaved']=True""")
rep("exact one 32spp render, fresh A0 required before separate B","exact one 32spp light transport attribution render")
assert s.count("LOCALMART_MIN_BOUNCE32_PRIVATE_CAPTURE_REVIEW_PENDING")==3;s=s.replace("r[\'terminal\']=\'LOCALMART_MIN_BOUNCE32_PRIVATE_CAPTURE_REVIEW_PENDING\'","r[\'terminal\']=\'LOCALMART_LIGHTGROUP32_CAPTURE_REVIEW_PENDING\'").replace("return 0 if r[\'terminal\']==\'LOCALMART_MIN_BOUNCE32_PRIVATE_CAPTURE_REVIEW_PENDING\'","return 0 if r[\'terminal\']==\'LOCALMART_LIGHTGROUP32_CAPTURE_REVIEW_PENDING\'")
ast.parse(s)
exec(compile(s,str(env2['p']),'exec'),globals(),globals())
