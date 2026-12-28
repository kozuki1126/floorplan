#!/usr/bin/env python3
"""Six native original-material legacy aisle frames; no filtering/movie/quality admission."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=P('/tmp/mugi-xfx-crop-convergence-v2-prereg/studio.py')
assert H(old)=='bfc92d0a33c1496ad1207b36fd1988cbe947dcb6e2b466116801eb73b51cd723'
assert H(old.parent/'path.py')=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
s=old.read_text();marker='# Same full camera and render extent. Genuine Blender border/crop; only crop bounds and samples differ.'
assert s.count(marker)==1;s=s[:s.index(marker)]
s+=r"""
# Same exact source/rig; use legacy actual pose ledger, not current W5 package.
assert scene_lights()==prior64r['sceneLightsExactHistoricalB'] and len(actual_rig)==15
assert digest()==initial and supplementary(imported)==supp_initial
poses=[camera(6.5+i/8)for i in range(6)]
assert poses==[q['camera']for q in original_receipt['frames'][:6]]
assert [q['frame']for q in original_receipt['frames'][:6]]==list(range(6))
assert [q['timeSeconds']for q in original_receipt['frames'][:6]]==[6.5+i/8 for i in range(6)]
assert all(q['shot']=='customer-sales-aisle'for q in poses)
assert all(clip_frames[i]['camera']==poses[i] and clip_frames[i]['nearFrustumProbes']==5 and clip_frames[i]['eyeToMeshSurfaceM']>=.23 for i in range(6))
# Exact raw source wall objects, not material resemblance. Source mesh/owner mapping validated again.
WPIX,HPIX=320,180
wall_id='wall-fictional-bakery-mugi-20261227-partition'
rawd=glb.read_bytes();gj=json.loads(rawd[20:20+struct.unpack_from('<I',rawd,12)[0]]);del rawd
wall_bindings=[(830,809,194),(832,811,196),(834,813,198),(842,820,202),(844,822,204),(847,824,206)]
for ni,mi,ma in wall_bindings:
 n=gj['nodes'][ni];assert n['mesh']==mi and n['extras']['selectableId']==wall_id and n['extras']['selectableType']=='wall'
 assert [p['material'] for p in gj['meshes'][mi]['primitives']]==[ma]
 m=gj['materials'][ma];assert m['extras']['materialDefinitionId']=='mat_wall_white' and m.get('alphaMode','OPAQUE')=='OPAQUE'
 ob=bpy.data.objects.get('Mesh_'+str(mi));assert ob in imported and ancestor_value(ob,'selectableId')==wall_id
 assert len(ob.material_slots)==1 and ob.material_slots[0].material.get('materialDefinitionId')=='mat_wall_white'
n=gj['nodes'][837];assert n['mesh']==815 and 837 in gj['nodes'][836]['children'] and gj['nodes'][836]['extras']['selectableId']==window_id
assert [p['material'] for p in gj['meshes'][815]['primitives']]==[200]
glass=bpy.data.objects['Mesh_815'];assert glass in imported and ancestor_value(glass,'selectableId')==window_id
assert len(glass.material_slots)==1 and glass.material_slots[0].material.name=='透明ガラス.002' and glass.material_slots[0].material.get('materialDefinitionId')=='mat_glass_clear'
wall_names={'Mesh_'+str(mi) for _,mi,_ in wall_bindings};groups={n:[]for n in sorted(wall_names|{'Mesh_815'})}
for ti,o in enumerate(triangle_owners):
 if o.name in groups:groups[o.name].append(ti)
assert all(groups.values())
cat={i:(1 if n=='Mesh_815' else 2)for n,v in groups.items()for i in v}
assert len(cat)==sum(map(len,groups.values()))
# All full-frame rays, each record is raw triangle index and first-hit world xyz FLOAT32, no-hit sentinel -1 + zeros.
def ray_at(axes,x,y):
 pos,f,rt,up=axes
 h=(x+.5)/WPIX*2-1;v=1-(y+.5)/HPIX*2
 dr=(f+rt*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
 return bvh.ray_cast(pos,dr,100)
def axes_read(axes):return [list(q)for q in axes]
def interior(rows,k,c):
 x,y=k%WPIX,k//WPIX
 return 2<=x<WPIX-2 and 2<=y<HPIX-2 and all(cat.get(rows[(y+dy)*WPIX+x+dx][0],0)==c for dy in range(-2,3) for dx in range(-2,3))
def project_xy(axes,q):
 pos,f,rt,up=axes;d=q-pos;z=d.dot(f)
 if z<=0:return None
 h=d.dot(rt)/(z*math.tan(math.radians(H_FOV)/2));v=d.dot(up)/(z*math.tan(math.radians(V_FOV)/2))
 return ((h+1)*WPIX/2-.5,(1-v)*HPIX/2-.5)
# Fixed settings per-frame, original 4spp B control; 3 actual true EXR guide outputs.
scene.render.resolution_x=WPIX;scene.render.resolution_y=HPIX;scene.cycles.samples=4
scene.render.use_border=False;scene.render.use_crop_to_border=False
assert not scene.cycles.use_adaptive_sampling and not scene.cycles.use_denoising and not scene.cycles.use_animated_seed and scene.cycles.seed==17 and scene.cycles.sample_offset==0 and scene.cycles.sampling_pattern=='AUTOMATIC'
assert len(scene.view_layers)==1;vl=scene.view_layers[0];assert vl.samples==0
vl.cycles.denoising_store_passes=True
scene.use_nodes=True;scene.render.use_compositing=True;tree=scene.node_tree;tree.nodes.clear()
rl=tree.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;comp=tree.nodes.new('CompositorNodeComposite');tree.links.new(rl.outputs['Image'],comp.inputs['Image'])
guides={}
for socket,name in [('Image','beauty'),('Denoising Albedo','albedo'),('Denoising Normal','normal')]:
 assert socket in rl.outputs and rl.outputs[socket].enabled
 nd=tree.nodes.new('CompositorNodeOutputFile');nd.format.file_format='OPEN_EXR';nd.format.color_mode='RGB';nd.format.color_depth='32';nd.format.exr_codec='ZIP';nd.file_slots[0].path=name+'-';tree.links.new(rl.outputs[socket],nd.inputs[0]);guides[name]=nd
assert len(tree.links)==4
# Existing exact stdlib PNG decoder generalized only dimensions, no colour management or resampling.
dp=pathlib.Path('/tmp/mugi-closure-crop-control-decoder-v1.py');assert H(dp)=='aff4da8298d24955102a59a1ef757b434e615f161f51c959d44fbe7413dbfe6e'
dec=dp.read_text().split('def exr_float(')[0]
for aa,bb in [('(120,35,8,2,0,0,0)','(320,180,8,2,0,0,0)'),('stride=360;assert len(flat)==35*','stride=960;assert len(flat)==180*'),('range(35)','range(180)')]:
 assert dec.count(aa)==1;dec=dec.replace(aa,bb)
denv={};exec(compile(dec,str(dp),'exec'),denv);png_rgb=denv['png_rgb']
prevRGB=png_rgb(priorB/'B.png')
proof={'terminal':'MUGI_SIX_FRAME_CAPTURE_PENDING','scope':'six original-material moving-pose native lowres frames; no filtering, video/quality or physical certification','sourceGLBSHA':H(glb),'sourceFingerprint':initial,'sourceSupplementaryInitial':supp_initial,'sceneLights':actual_rig,'oldPoseLedgerSHA':H(prior/'walkthrough-receipt.json'),'pathRecipeSHA':H(HERE/'path.py'),'priorB4PNGSHA':H(priorB/'B.png'),'priorB4DecodedSHA':hashlib.sha256(prevRGB).hexdigest(),'priorB64GuideRangeHoldSHA':H(prior64/'guide-range.json'),'resolution':[WPIX,HPIX],'fps':8,'samples':4,'seed':17,'denoise':False,'adaptive':False,'frame0ControlExact':False,'cameraBvh':static_bvh,'frameSourceRayProof':clip_frames[:6],'ownerTriangles':groups,'rawWallBindings':wall_bindings,'rawGlassBinding':[837,815,200],'ownerRasterRecord':'<i3f triangle-index/world xyz, -1 nohit zero xyz; topdown','pairRecord':'<IIffiif previous-index,next-index, projected x/y, exact ray triangle (-1 none), status 0 exact,1 other/nohit,2 point drift; exact-ray distance m, -1 nohit','frames':[],'pairs':[],'renderAdmission':False,'videoAdmission':False,'filterAdmission':False}
def save():(out/'receipt.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
save();prevrows=None
for i,pose in enumerate(poses):
 assert digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig
 axes=camera_axes(pose);cam.location=pose['blenderXYZm'];point(cam,pose['blenderTargetXYZm']);bpy.context.view_layer.update()
 assert (cam.matrix_world.translation-axes[0]).length<1e-5 and ((cam.matrix_world.to_quaternion()@Vector((0,0,-1)))-axes[1]).length<1e-5
 rows=[];blob=bytearray();counts={'glass':0,'wall':0,'other':0,'world':0}
 for y in range(HPIX):
  for x in range(WPIX):
   q,no,ti,dist=ray_at(axes,x,y)
   row=(-1,0.,0.,0.)if ti is None else (ti,*q);rows.append(row);blob.extend(struct.pack('<i3f',*row))
   counts['world'if ti is None else 'glass'if cat.get(ti)==1 else 'wall'if cat.get(ti)==2 else 'other']+=1
 assert sum(counts.values())==WPIX*HPIX and counts['glass']>0 and counts['wall']>0
 rf=out/f'frame-{i:06d}-owner-rays.bin';rf.write_bytes(blob)
 if prevrows is not None:
  pairs=bytearray();countsPair={'glass':0,'wall':0,'otherOrBoundaryOrOutside':0,'accepted':0,'differentRayTriangle':0,'pointDrift':0}
  for j,row in enumerate(prevrows):
   ti=row[0];c=cat.get(ti,0)
   if not c or not interior(prevrows,j,c):countsPair['otherOrBoundaryOrOutside']+=1;continue
   q=Vector(row[1:]);xy=project_xy(axes,q)
   if xy is None:countsPair['otherOrBoundaryOrOutside']+=1;continue
   xx,yy=xy;nx,ny=math.floor(xx+.5),math.floor(yy+.5);k=ny*WPIX+nx
   if not(0<=nx<WPIX and 0<=ny<HPIX) or rows[k][0]!=ti or not interior(rows,k,c):countsPair['otherOrBoundaryOrOutside']+=1;continue
   countsPair['glass'if c==1 else 'wall']+=1
   hit,no,newti,dist=ray_at(axes,xx,yy)
   err=-1. if hit is None else (hit-q).length
   status=1 if newti!=ti else 2 if err>1e-5 else 0
   countsPair['accepted'if status==0 else 'differentRayTriangle'if status==1 else 'pointDrift']+=1
   pairs.extend(struct.pack('<IIffiif',j,k,xx,yy,-1 if newti is None else newti,status,err))
  pf=out/f'pair-{i-1:06d}-{i:06d}.bin';pf.write_bytes(pairs)
  proof['pairs'].append({'from':i-1,'to':i,'file':pf.name,'sha256':H(pf),'bytes':len(pairs),'counts':countsPair})
 gdir=out/f'frame-{i:06d}-guides';gdir.mkdir()
 for nd in guides.values():nd.base_path=str(gdir)
 f=out/f'frame-{i:06d}.png';scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
 rgb=png_rgb(f);assert len(rgb)==WPIX*HPIX*3
 if i==0:assert rgb==prevRGB,'frame0 historical 4spp decoded exact HOLD';proof['frame0ControlExact']=True
 gr=[]
 for k in ('beauty','albedo','normal'):
  gp=gdir/f'{k}-{scene.frame_current:04d}.exr';assert gp.is_file() and gp.stat().st_size>100
  with gp.open('rb')as gf:assert gf.read(4)==b'\x76\x2f\x31\x01'
  gr.append({'kind':k,'file':str(gp.relative_to(out)),'sha256':H(gp),'bytes':gp.stat().st_size})
 assert len(list(gdir.iterdir()))==3
 assert digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig
 proof['frames'].append({'index':i,'camera':pose,'cameraAxes':axes_read(axes),'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'decodedRGBSHA':hashlib.sha256(rgb).hexdigest(),'renderSeconds':round(time.monotonic()-start,3),'ownerRays':{'file':rf.name,'sha256':H(rf),'bytes':len(blob),'counts':counts},'guideFiles':gr,'sourceExact':True})
 save();prevrows=rows;print('ACTUAL_FRAME',i,proof['frames'][-1]['renderSeconds'],flush=True)
proof.update(terminal='MUGI_SIX_FRAME_ORIGINAL_MATERIAL_CAPTURE_REVIEW_PENDING',sourceSupplementaryFinal=supplementary(imported));save();print(proof['terminal'],flush=True)
"""
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})
