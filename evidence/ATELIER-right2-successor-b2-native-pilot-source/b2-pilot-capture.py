"""B2 frame4 one actual still, exact full B2 static pass required; no source mutations."""
import ast,pathlib,hashlib,json,os,shutil
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'B2 preview pre-import budget'
root=P('/tmp/atelier-right2-successor-v1');out=P('/tmp/atelier-right2-successor-b2-v1-pilot-actual')
assert not out.exists(),'fresh B2 still output';out.mkdir()
(out/'receipt.json').write_text(json.dumps(dict(terminal='HOLD_B2_NATIVE_PILOT_CAPTURE',prereg='3e2f5aa67832ad1768d0b0d28cd51923fb455247',frames=[],nativeMutation=False,videoAdmission=False,wholeVisualAdmission=False),indent=2)+'\n')
diagLogSHA=os.environ.get('B2_DIAG_LOG_SHA','');diagMarkerSHA=os.environ.get('B2_DIAG_MARKER_SHA','');assert diagLogSHA=='be25cd0efac69e358cd96644d6509dc5e59e40a94a1427c7b0233f401b9477c9' and diagMarkerSHA=='d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7','exact separate independently verified diagnosis log and marker SHA'
raw=(root/'b2-pointer-diagnose.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='15ea9c8ebe0a7c7ecce01dc59354b394f541718e'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<b2-static-only>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<b2-static-wrapper>','exec'),ns)
s=ns['s'];t=ns['t'];assert 'bpy.ops.render.render' not in s+t
t=t.replace("def camera_pose(v,w,h):","def camera_pose(v,w,h,runtime=False):").replace("scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples","scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck(runtime);need(scene.cycles.samples")
t=t.replace("def dense(v,w,h):","def dense(v,w,h,runtime=False):").replace("camera_pose(v,w,h);m=np.zeros","camera_pose(v,w,h,runtime);m=np.zeros")
needle="  print('B2_POINTER_DIAG_JSON:'+json.dumps(resultDiag,separators=(',',':'),allow_nan=False))";assert needle in t
t=t.replace(needle,r'''  out=P('/tmp/atelier-right2-successor-b2-v1-pilot-actual');need(out.is_dir()and {x.name for x in out.iterdir()}=={'receipt.json'},'fresh B2 V2 preview output')
  need(semanticExact and resultDiag['terminal']=='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY'and allPass and maskSame,'complete current-session pointer bijection and original B2 all-field semantic proof before any render')
  dh=os.environ['B2_DIAG_LOG_SHA'];dm=os.environ['B2_DIAG_MARKER_SHA'];priorLog=read(R/'b2-pointer-diagnose-actual.log',dh)
  mh='B2_POINTER_DIAG_JSON:';hits2=[x.split(mh,1)[1]for x in priorLog.decode().splitlines()if mh in x];need(len(hits2)==1,'unique separate diagnosis marker')
  hd,j2=json.JSONDecoder().raw_decode(hits2[0]);priorDiagBytes=hits2[0][:j2].encode()
  need(hits2[0][j2:].strip()in ('','Blender 4.3.2')and H(priorDiagBytes)==dm and hd['terminal']=='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY'and hd['prereg']=='fd52ca96b927c46cb64566eb100756dca4dc3673'and hd['acceptedStaticSHA']==H(staticBytes)and hd['oldPreviewHoldSHA']=='c608a8af13b1200b7a9855ce062a8c39942d0439c84087fc5744789804e85667','exact independently verified prior diagnosis')
  need(hd['completeCanonicalSemanticEqual']and hd['allOriginalGatesPass']and hd['originalMaskExact']and hd['rawChangesOnlyImagePointers']and hd['tupleListOnly']and hd['pointerBijectionCount']==39 and not hd['semanticDiffs']and hd['canonicalAcceptedSHA']==H(canon(old))==hd['canonicalCurrentRemappedSHA'],'prior diagnosis all original strict fields, no partial pass')
  priorCurrent=hd['actualRawRecomputed'];histPtr,histRows,histLinks=checked(priorCurrent)
  need(set(histPtr)==set(oldPtr)and histRows==oldRows and histLinks==oldLinks and H(canon(priorCurrent))==hd['canonicalCurrentSHA'],'prior raw current semantic roster exact')
  histMap={histPtr[k]:oldPtr[k]for k in histPtr};need(len(histMap)==len(set(histMap.values()))==39,'prior pointer mapping true bijection')
  histEq=copy.deepcopy(priorCurrent);hr0=histEq['sourceInvariant']['allImageRows'];hr0['rows']=[dict(x,pointer=histMap[x['pointer']])for x in hr0['rows']];hr0['materialImageLinks']=[x[:3]+[histMap[x[3]]]for x in hr0['materialImageLinks']]
  need(canon(histEq)==canon(old)and H(base64.b64decode(priorCurrent['maskBase64'],validate=True))==accepted['maskSHA256']and priorCurrent['maskBase64']==accepted['maskBase64'],'independently recompute prior diagnosis full semantic equivalence and exact mask')
  currentDiagBytes=json.dumps(resultDiag,separators=(',',':'),allow_nan=False).encode()
  (out/'prior-pointer-diagnosis.json').write_bytes(priorDiagBytes);(out/'current-pointer-proof.json').write_bytes(currentDiagBytes)
  read(out/'prior-pointer-diagnosis.json',H(priorDiagBytes));read(out/'current-pointer-proof.json',H(currentDiagBytes))
  prior=P('/tmp/atelier-right2-successor-b2-v2-preview-actual');prv=json.loads(read(prior/'receipt.json','d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021'))
  need(prv['terminal']=='CAPTURED_B2_FRAME4_ACTUAL_STILL_V2_PENDING_INDEPENDENT_VISUAL_REVIEW'and prv['sourceTriangles']==71516 and prv['acceptedStaticSHA']==H(staticBytes)and prv['canonicalSemanticSourceSHA']==resultDiag['canonicalAcceptedSHA']and prv['frame']==4 and len(prv['frames'])==1 and not prv['videoAdmission'],'exact prior 640 fixed still evidence separate, never reused in video')
  read(prior/'B2-frame4.png','98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f');read(prior/'b2-frame4-hi-owners.npz','59c78a721a8ea956e89046daf3b665f81df0650d821cdeb2ff99cb375cdc905f');read(prior/'current-pointer-proof.json','b6d5b4a3b15a1840d6708eb7b4637058cb529fd77d22ecfa1c4626d4046699b4')
  need(len(wide)==10 and len(masks)==10 and len(bplan['diagnosticFrames'])==10 and bplan['diagnosticFPS']==4 and bplan['durationSeconds']==2.5,'exact 10 admitted source frames')
  (out/'b2-static-proof.json').write_bytes(staticBytes);(out/'b2-static-owners.npz').write_bytes(bio.getvalue());read(out/'b2-static-proof.json',H(staticBytes));read(out/'b2-static-owners.npz',H(bio.getvalue()))
  pre=activecheck();need(pre['sourceImagesExact'],'B2 exact initial source image rows');richfp=base.digest(rich);rightfp=base.digest(right)
  rr0=dict(terminal='B2_NATIVE_PILOT_CAPTURE_IN_PROGRESS',prereg='3e2f5aa67832ad1768d0b0d28cd51923fb455247',sourcePlan='ba97d8edd517cb147535992e295b6f4aa517e883',priorPointerDiagSHA=H(priorDiagBytes),currentPointerProofSHA=H(currentDiagBytes),canonicalSemanticSourceSHA=resultDiag['canonicalAcceptedSHA'],acceptedStaticSHA=H(staticBytes),staticMaskSHA=H(bio.getvalue()),sourceTriangles=71516,richFingerprint=richfp,rightFingerprint=rightfp,preRenderInvariant=pre,priorSeparateFrame4SHA='98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f',expectedFrameCount=10,fps=4,durationSeconds=2.5,resolution=[320,180],samples=32,seed=17,CPUThreads=1,noDenoise=True,noAdaptive=True,silent=True,noInterpolation=True,sourceScope='Original right2 source balanced B2 local rack browse only; 10 fresh native frames; no 640 still reuse, no exterior, entrance, checkout hard cut, no later experiments or scene mutation',nativeMutation=False,checkoutIncluded=False,hardCutIncluded=False,productionPathActual=False,physicalSupportAdmission=False,qualityAdmission=False,videoAdmission=False,wholeVisualAdmission=False,frames=[])
  def recB(d):
   tmp=out/'receipt.tmp';need(not tmp.exists(),'fresh atomic B2 pilot receipt');tmp.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,out/'receipt.json')
  recB(rr0);runtime=False
  import struct
  for i in range(10):
   v=bplan['diagnosticFrames'][i]['pose'];proof=wide[i];need(v==proof['pose']and v['timeSeconds']==i/4 and proof['gridPass']and proof['densePass']and proof['projectionPass'],'exact ordered admitted B2 diagnostic pose')
   p=out/f'frame-{i:06d}.png';rp=out/f'frame-{i:06d}.receipt.json';need(not p.exists()and not rp.exists(),'fresh B2 native frame/receipt, no overwriting')
   _,lc,lm=dense(v,320,180,runtime);q0=list(cam.rotation_quaternion)
   need(np.array_equal(lm,masks[i])and H(lm.tobytes())==proof['ownerDigest']and lc==proof['denseRoleCounts']and q0==proof['quaternion']and base.digest(rich)==richfp and base.digest(right)==rightfp,'exact admitted B2 frame owner/source before')
   preI=activecheck(runtime);scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start;runtime=True
   need(p.exists(),'actual B2 native PNG');b0=p.read_bytes();need(b0[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',b0[16:24])==(320,180),'exact native B2 frame dimensions')
   _,lc1,lm1=dense(v,320,180,True);need(np.array_equal(lm1,lm)and lc1==lc and list(cam.rotation_quaternion)==q0 and base.digest(rich)==richfp and base.digest(right)==rightfp,'exact per-frame B2 owner/source after')
   post=activecheck(True);need(preI['sourceImagesExact']and post['sourceImagesExact']and post['runtimeOnly'],'exact source imagery/links and runtime exception only')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
   row=dict(frame=i,file=p.name,pose=v,quaternion=q0,ownerDigest=proof['ownerDigest'],acceptedStaticSHA=H(staticBytes),currentPointerProofSHA=H(currentDiagBytes),sha256=H(b0),bytes=len(b0),seconds=elapsed,samples=32,sourceImagesExact=True,sourceFingerprintUnchanged=True,denseCounts=proof['denseCounts'],gridCounts=proof['gridCounts'],visualQualityAdmission=False)
   tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'fresh B2 frame receipt');tmp.write_text(json.dumps(row,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,rp);row.update(receiptFile=rp.name,receiptSHA=H(rp.read_bytes()));rr0['frames'].append(row);rr0['postRenderInvariant']=post;recB(rr0)
  need(len(rr0['frames'])==10 and [f['frame']for f in rr0['frames']]==list(range(10))and len({f['sha256']for f in rr0['frames']})==10,'all ten distinct native B2 images')
  rr0['terminal']='CAPTURED_ALL_10_B2_NATIVE_PILOT_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW';recB(rr0)''')
needle2="  print('B2_POINTER_DIAG_JSON:'+json.dumps(dict(terminal='HOLD_B2_POINTER_DIAGNOSIS',failure=str(e),traceback=traceback.format_exc())))";assert needle2 in t
t=t.replace(needle2,r'''  out=P('/tmp/atelier-right2-successor-b2-v1-pilot-actual');p=out/'receipt.json';r0=json.loads(p.read_bytes());r0.update(terminal='HOLD_B2_NATIVE_PILOT_CAPTURE',failure=str(e),traceback=traceback.format_exc());tmp=out/'receipt.tmp';tmp.write_text(json.dumps(r0,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,p);print('B2_PILOT_HOLD:'+str(e))''')
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<b2-10-native-pilot-actual>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py','os':os})
