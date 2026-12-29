"""Root-only original W1 physical high-res crop causal jacket normal-only experiment; no new geometry."""
import ast,pathlib,hashlib
P=pathlib.Path
raw=P('/tmp/atelier-right2-successor-v1/static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='04b01dcc79c2e0602b6cf2537e08feee5e27c31b'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<prior-w1-source>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<jacket-drape-wrapper>','exec'),ns);s=ns['s'];t=ns['t']
t=t.replace("def camera_pose(v,w,h):","def camera_pose(v,w,h,runtime=False):").replace("scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples", "scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck(runtime);need(scene.cycles.samples").replace("def dense(v,w,h):","def dense(v,w,h,runtime=False):").replace("camera_pose(v,w,h);m=np.zeros","camera_pose(v,w,h,runtime);m=np.zeros")
needle="  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))";assert t.count(needle)==1
t=t.replace(needle,r'''  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))
  J=P('/tmp/atelier-w1-jacket-drape-normal-v1');A0ref=P('/tmp/atelier-w1-frame0-hires192-crop-v1-actual')
  exactBaseline=json.loads(read(P('/tmp/atelier-right2-successor-v1/static-actual.json'),'f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1'));need(result2==exactBaseline and result2['widePass'] and full[3]==71516,'exact original W1 static, no SAFELEFT/knit')
  read(A0ref/'hires-crop-owner.npy','767623da348d19366c3bd93704aa0ecad5dd5c1185b07e58140066401afaa17e');read(A0ref/'B-hires.png','12dd8f589d2c24b8bbbd7ec784e3fcf92f3b45887c0e9d364435193249212544')
  AR=gitread(J/'analytic-receipt.json','2923f706f7bef54bf52082835d5aa7ade044c64e');need(AR['terminal']=='PASS_SOURCE_ANALYTIC_JACKET_DRAPE_ONLY' and AR['sourceOwnerMatchedPixels']==5609 and AR['focusPixels']==1076,'exact source analytic proof')
  read(J/'analytic-masks.npz',AR['maskSHA']);shader=module(J/'shader.py','PLACE_SHADER_SHA','drape_shader') # pinned below
  T=J/'actual-triad';need(not T.exists(),'fresh jacket material actual scope');T.mkdir();rr={'terminal':'HOLD_JACKET_DRAPE_NORMAL_ONLY_TRIAD','sourceTriangles':71516,'sourceStaticSHA':H(P('/tmp/atelier-right2-successor-v1/static-actual.json').read_bytes()),'actualSourceOwnerSHA':AR['actualOwnerMaskSHA'],'sourceAnalyticSHA':H((J/'analytic-receipt.json').read_bytes()),'targetObject':AR['targetObject'],'resolutionFull':[1280,720],'cropXYXY':[1080,360,1240,630],'cropOutput':[160,270],'samples':192,'seed':17,'frames':[],'actualRender':False,'wholeQualityAdmission':False,'nativeMutation':False,'physicalSupportAdmission':False,'stockContribution':0,'priceContribution':0}
  def saveR():(T/'receipt.json').write_text(json.dumps(rr,indent=2,allow_nan=False)+'\n')
  def headroom():
   m=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));need(m>=4000000,'per-arm host memory gate');return m
  saveR()
  try:
   target=next(o for o in rich if o.name==AR['targetObject']);original,candidate,materialProof=shader.make_candidate_material(target);rr['materialProof']=materialProof;saveR()
   baselineSig=base.digest(rich);need(baselineSig==exact['addedFingerprint'],'original target unmodified prior to B')
   v=plan['wide']['frames'][0];proof=wide[0];ren=scene.render;oldBounds=[ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y];runtime=False
   def setCrop():
    ren.resolution_x=1280;ren.resolution_y=720;ren.resolution_percentage=100;ren.use_border=True;ren.use_crop_to_border=True;ren.border_min_x=.84375;ren.border_max_x=.96875;ren.border_min_y=.125;ren.border_max_y=.5
   def restoreCrop():
    ren.resolution_x=320;ren.resolution_y=180;ren.resolution_percentage=100;ren.use_border=False;ren.use_crop_to_border=False;ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y=oldBounds
   def cropMask():
    fr=cd.view_frame(scene=scene);X=[q.x/-q.z for q in fr];Y=[q.y/-q.z for q in fr];matw=cam.matrix_world.to_3x3();eye=cam.matrix_world.translation;mask=np.zeros((270,160),np.uint16)
    for iy,y in enumerate(range(360,630)):
     for ix,x in enumerate(range(1080,1240)):
      dr=matw@Vector((min(X)+(x+.5)*(max(X)-min(X))/1280,max(Y)-(y+.5)*(max(Y)-min(Y))/720,-1));pp,nn,ii,dd=full[0].ray_cast(eye,dr.normalized(),100)
      if pp is not None:mask[iy,ix]=lookup[full[1][ii]]
    return mask
   camera_pose(v,320,180);setCrop();m0=cropMask();sourceMask=np.load(A0ref/'hires-crop-owner.npy',allow_pickle=False);need(np.array_equal(m0,sourceMask) and not np.any(m0==0),'exact actual source crop owner mask')
   np.save(T/'owner.npy',m0,allow_pickle=False);rr['ownerMaskSHA']=H((T/'owner.npy').read_bytes());saveR();restoreCrop()
   for arm in ['A0','B','A1']:
    mem=headroom();on=arm=='B';target.data.materials[0]=candidate if on else original;need(target.data.materials[0]==(candidate if on else original),'only jacket material swap')
    camera_pose(v,320,180,runtime);setCrop();scene.cycles.samples=192;need(scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.threads==1,'fixed source render policy')
    need(np.array_equal(cropMask(),m0),'exact source crop owner before arm');pre=activecheck(runtime);p=T/(arm+'.png');need(not p.exists(),'fresh actual jacket arm')
    scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);runtime=True;need(p.exists(),'actual jacket arm image');need(np.array_equal(cropMask(),m0),'exact source crop owner after arm');post=activecheck(True)
    target.data.materials[0]=original;restoreCrop();scene.cycles.samples=32;bpy.context.view_layer.update();need(base.digest(rich)==baselineSig and base.digest(right)==prior['addedFingerprint'],'all original source restored exact, geometry/material unchanged');need(pre['sourceImagesExact']and post['sourceImagesExact'],'source images unchanged')
    rr['frames'].append({'arm':arm,'file':p.name,'sha256':H(p.read_bytes()),'bytes':p.stat().st_size,'seconds':time.monotonic()-start,'samples':192,'ownerDigest':H(m0.tobytes()),'normalOnlyB':on,'sourceImagesExact':True,'MemAvailableKiB':mem});saveR()
   rr.update(terminal='CAPTURED_JACKET_DRAPE_NORMAL_ONLY_ABA_PENDING_INDEPENDENT',actualRender=True);saveR()
  except Exception as exc:rr.update(failure=str(exc));saveR();raise''')
t=t.replace('PLACE_SHADER_SHA',hashlib.sha256(P('/tmp/atelier-w1-jacket-drape-normal-v1/shader.py').read_bytes()).hexdigest())
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<jacket-drape-normal-causal-actual>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
