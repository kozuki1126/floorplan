"""B2 frame4 one actual still, exact full B2 static pass required; no source mutations."""
import ast,pathlib,hashlib,json,os,shutil
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'B2 preview pre-import budget'
root=P('/tmp/atelier-right2-successor-v1');out=P('/tmp/atelier-right2-successor-b2-v1-preview-actual')
assert not out.exists(),'fresh B2 still output';out.mkdir()
(out/'receipt.json').write_text(json.dumps(dict(terminal='HOLD_B2_ACTUAL_PREVIEW',prereg='b3dfacd67fa49c946fb8210789111992073b3c5d',frames=[],nativeMutation=False,videoAdmission=False,wholeVisualAdmission=False),indent=2)+'\n')
raw=(root/'b2-browse-static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='6bcaafa2a5d408c3fe6feadbbffd7abf71346115'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<b2-static-only>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<b2-static-wrapper>','exec'),ns)
s=ns['s'];t=ns['t'];assert 'bpy.ops.render.render' not in s+t
t=t.replace("def camera_pose(v,w,h):","def camera_pose(v,w,h,runtime=False):").replace("scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples","scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck(runtime);need(scene.cycles.samples")
t=t.replace("def dense(v,w,h):","def dense(v,w,h,runtime=False):").replace("camera_pose(v,w,h);m=np.zeros","camera_pose(v,w,h,runtime);m=np.zeros")
needle="  print('B2_BROWSE_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))";assert needle in t
t=t.replace(needle,r'''  out=P('/tmp/atelier-right2-successor-b2-v1-preview-actual');need(out.is_dir()and {x.name for x in out.iterdir()}=={'receipt.json'},'fresh B2 preview output')
  rawlog=read(R/'b2-browse-static-actual.log','70a428e41f060ccfa380b72ce77f7dd66716d1e6dd724a9c06b1d269aa719f8b')
  marker='B2_BROWSE_STATIC_JSON:';hits=[x.split(marker,1)[1]for x in rawlog.decode().splitlines()if marker in x];need(len(hits)==1,'unique accepted B2 actual marker')
  accepted,j=json.JSONDecoder().raw_decode(hits[0]);staticBytes=hits[0][:j].encode()
  need(hits[0][j:].strip()in ('','Blender 4.3.2')and H(staticBytes)=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016','exact B2 accepted actual static raw JSON')
  need(result2==accepted and allPass and accepted['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'and H(bio.getvalue())=='cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107','all-field exact B2 static replication; no B1/B2 gate relaxation')
  i=4;proof=wide[i];v=bplan['diagnosticFrames'][i]['pose'];need(v==proof['pose']and proof['gridPass']and proof['densePass']and proof['projectionPass'],'fixed admitted frame4')
  _,lc,lm=dense(v,320,180);need(np.array_equal(lm,masks[i])and H(lm.tobytes())==proof['ownerDigest']and lc==proof['denseRoleCounts']and list(cam.rotation_quaternion)==proof['quaternion'],'exact 320 low owner/frame4 source proof')
  _,hc,hm=dense(v,640,360);dg=counts(hc);ratio=min(dg['left1Cloth'],dg['left2Cloth'])/max(1,dg['left1Cloth'],dg['left2Cloth'])
  need(dg['left1Cloth']>=2800 and dg['left2Cloth']>=4800 and dg['left1Rack']>=240 and dg['left2Rack']>=240 and all(x>=240 for x in dg['perGarment'].values())and dg['floor']>=4000 and dg['wall']>=4000 and dg['unknown']==dg['outerGlass']==0 and ratio>=.65,'B2 frame4 actual 640 dense prereg gates')
  margin=projection(pnames);need(all(x['minEdgeMarginPx']>=12 for x in margin.values()),'B2 frame4 actual full 2 racks and 8 cloth projection')
  pre=activecheck();need(pre['sourceImagesExact'],'B2 exact pre-render source image rows');richfp=base.digest(rich);rightfp=base.digest(right);q0=list(cam.rotation_quaternion)
  high=io.BytesIO();np.savez_compressed(high,owner=hm,roles=np.array(sorted(lookup,key=lookup.get)))
  (out/'b2-static-proof.json').write_bytes(staticBytes);(out/'b2-static-owners.npz').write_bytes(bio.getvalue());(out/'b2-frame4-hi-owners.npz').write_bytes(high.getvalue())
  read(out/'b2-static-proof.json',H(staticBytes));read(out/'b2-static-owners.npz',H(bio.getvalue()));read(out/'b2-frame4-hi-owners.npz',H(high.getvalue()))
  rr0=dict(terminal='B2_ACTUAL_STILL_IN_PROGRESS',prereg='b3dfacd67fa49c946fb8210789111992073b3c5d',sourcePlan='ba97d8edd517cb147535992e295b6f4aa517e883',acceptedStaticSHA=H(staticBytes),staticMaskSHA=H(bio.getvalue()),hiMaskSHA=H(high.getvalue()),hiOwnerDigest=H(hm.tobytes()),lowOwnerDigest=proof['ownerDigest'],frame=4,sourceTriangles=71516,pose=v,quaternion=q0,dense640=dg,dense640RoleCounts=hc,denseBalanceRatio=ratio,projection=margin,preRenderInvariant=pre,richFingerprint=richfp,rightFingerprint=rightfp,resolution=[640,360],samples=32,seed=17,CPUThreads=1,noDenoise=True,noAdaptive=True,sourceScope='B2 fixed frame4, local two rack original right2 source only; no SAFELEFT/knit/identity, no exterior or checkout continuity',nativeMutation=False,physicalSupportAdmission=False,qualityAdmission=False,videoAdmission=False,wholeVisualAdmission=False,frames=[])
  def recB(d):
   tmp=out/'receipt.tmp';need(not tmp.exists(),'fresh atomic B2 preview receipt');tmp.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,out/'receipt.json')
  recB(rr0);p=out/'B2-frame4.png';need(not p.exists(),'fresh B2 actual PNG');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
  need(p.exists(),'actual B2 frame4 PNG');import struct
  b0=p.read_bytes();need(b0[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',b0[16:24])==(640,360),'B2 native PNG dimensions')
  _,hc1,hm1=dense(v,640,360,True);need(np.array_equal(hm1,hm)and hc1==hc and list(cam.rotation_quaternion)==q0 and base.digest(rich)==richfp and base.digest(right)==rightfp,'B2 post exact high owner & geometry')
  _,lc1,lm1=dense(v,320,180,True);need(np.array_equal(lm1,lm)and lc1==lc and list(cam.rotation_quaternion)==q0,'B2 post exact accepted low owner')
  post=activecheck(True);need(post['sourceImagesExact']and post['runtimeOnly'],'post source image/runtime exact')
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
  rr0.update(terminal='CAPTURED_B2_FRAME4_ACTUAL_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW',postRenderInvariant=post,frames=[dict(file='B2-frame4.png',sha256=H(b0),bytes=len(b0),seconds=elapsed,pose=v,hiOwnerDigest=H(hm.tobytes()),lowOwnerDigest=proof['ownerDigest'],sourceImagesExact=True,sourceFingerprintUnchanged=True)]);recB(rr0)''')
needle2="  print('B2_BROWSE_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC',failure=str(e),traceback=traceback.format_exc())))";assert needle2 in t
t=t.replace(needle2,r'''  out=P('/tmp/atelier-right2-successor-b2-v1-preview-actual');p=out/'receipt.json';r0=json.loads(p.read_bytes());r0.update(terminal='HOLD_B2_ACTUAL_PREVIEW',failure=str(e),traceback=traceback.format_exc());tmp=out/'receipt.tmp';tmp.write_text(json.dumps(r0,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,p);print('B2_PREVIEW_HOLD:'+str(e))''')
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<b2-fixed-frame4-preview-actual>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py','os':os})
