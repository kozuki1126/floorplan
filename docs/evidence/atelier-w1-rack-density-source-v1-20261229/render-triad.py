"""Optional future W1-frame0 causal local dressing triad. Never run before actual static PASS and root authorization."""
import ast,pathlib,hashlib
P=pathlib.Path
raw=P('/tmp/atelier-w1-rack-density-source-v1/static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='b434817427498f83c2ddd2d9f76359da10dc6bc4'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<prior-knit-static>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<knit-render-wrapper>','exec'),ns);s=ns['s'];t=ns['t']
t=t.replace("out=R/'actual-static';need(not out.exists()", "out=R/'actual-render-preflight';need(not out.exists()")
t=t.replace("def camera_pose(v,w,h):","def camera_pose(v,w,h,runtime=False):").replace("scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples", "scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck(runtime);need(scene.cycles.samples").replace("def dense(v,w,h):","def dense(v,w,h,runtime=False):").replace("camera_pose(v,w,h);m=np.zeros","camera_pose(v,w,h,runtime);m=np.zeros")
needle="saveKn();print('W1_RIGHT2_KNIT_STATIC_PASS:'+str(checks))";assert t.count(needle)==1
t=t.replace(needle,r'''saveKn();print('W1_RIGHT2_KNIT_STATIC_PASS:'+str(checks))
   acceptedP=R/'actual-static'/'receipt.json';accepted=json.loads(acceptedP.read_bytes());need(accepted['terminal']=='PASS_W1_RIGHT2_KNIT_ACTUAL_STATIC_ONLY'and accepted['sourceRecipeGit']==receipt['sourceRecipeGit']and accepted['newFingerprint']==fingerprint and accepted['frames']==checks and accepted['supports']==supports,'prior terminal static exact')
   with np.load(R/'actual-static'/'owners.npz',allow_pickle=False)as z:need(np.array_equal(z['baseline'],np.stack(wm))and np.array_equal(z['candidate'],np.stack(newMasks)),'prior static exact owner arrays')
   renderOut=R/'actual-triad';need(not renderOut.exists(),'fresh isolated causal triad');renderOut.mkdir();rr0={'terminal':'HOLD_W1_RIGHT2_KNIT_LOCAL_TRIAD','actualRender':False,'sourceRecipeGit':'114e6a82f7a4737b707b282dc5d5dff80cd29808','priorSourceRecipeGit':recipe['sourceRecipeGit'],'staticReceiptSHA':H(acceptedP.read_bytes()),'sourceTriangleCount':71516,'candidateTriangleCount':73136,'nativeMutation':False,'physicalSupportAdmission':False,'qualityAdmission':False,'stockContribution':0,'priceContribution':0,'frames':[],'geometryDressingOnly':True,'noiseSamplingExperiment':False}
   def saveR():(renderOut/'receipt.json').write_text(json.dumps(rr0,indent=2,allow_nan=False)+'\n')
   saveR();newFull=full;runtime=False;v=plan['wide']['frames'][0]
   try:
    for arm in ('A0','B','A1'):
     on=arm=='B'
     for ob in knit:
      linked=ob.name in scene.objects
      if on and not linked:scene.collection.objects.link(ob)
      if not on and linked:scene.collection.objects.unlink(ob)
     bpy.context.view_layer.update();need(sum(ob.name.startswith('CG_ONLY_ATELIER_RIGHT2_KNIT_')for ob in scene.objects)==(4 if on else 0),'only new knit linked in B');full=newFull if on else oldFull;expected=newMasks[0]if on else wm[0];dg,dc,m1=dense(v,320,180,runtime);need(np.array_equal(m1,expected),'actual same pose owner array before arm');pre=activecheck(runtime);p=renderOut/(arm+'.png');need(not p.exists(),'fresh arm image');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);runtime=True;need(p.exists(),'actual arm image');dg,dc,m1=dense(v,320,180,True);need(np.array_equal(m1,expected),'actual same pose owner array after arm');post=activecheck(True);need(base.digest(right)==prior['addedFingerprint']and base.digest(rich)==exact['addedFingerprint']and (not on or base.digest(knit)==fingerprint),'existing CG source/derivative exact after arm');rr0['frames'].append(dict(arm=arm,file=p.name,sha256=H(p.read_bytes()),bytes=p.stat().st_size,seconds=time.monotonic()-start,ownerDigest=H(expected.tobytes()),sourceImagesExact=pre['sourceImagesExact']and post['sourceImagesExact'],samples=32));saveR()
    rr0['terminal']='CAPTURED_W1_RIGHT2_KNIT_LOCAL_TRIAD_PENDING_INDEPENDENT_VISUAL_REVIEW';rr0['actualRender']=True;saveR()
   except Exception as exc:rr0['failure']=str(exc);saveR();raise''')
exec(compile(s+t,'<w1-knit-causal-triad>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
