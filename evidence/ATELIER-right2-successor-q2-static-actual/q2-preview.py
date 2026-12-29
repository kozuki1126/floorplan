"""Q2 exact admitted static camera, one actual still only, no source changes."""
import ast,pathlib,hashlib,json,os,shutil
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'Q2 pre-import memory/disk budget'
root=P('/tmp/atelier-right2-successor-v1');output=P('/tmp/atelier-right2-successor-q2-v1-preview-actual')
assert not output.exists(),'fresh Q2 still output only';output.mkdir()
def save(d):
 p=output/'receipt.json';tmp=output/'receipt.tmp';assert not tmp.exists();tmp.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,p)
save(dict(terminal='HOLD_Q2_CHECKOUT_ACTUAL_PREVIEW',prereg='1453a460be993c6e659e65cf8c74a7b9bf828b4a',nativeMutation=False,videoAdmission=False,wholeVisualAdmission=False,frames=[]))
raw=(root/'q2-static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='fed612b69c438161d0b5504d520dd66157f2360e'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<q2-static-only>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<q2-static-wrapper>','exec'),ns)
s=ns['s'];t=ns['t']
t=t.replace("def camera_pose(v,w,h):","def camera_pose(v,w,h,runtime=False):").replace("scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples","scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck(runtime);need(scene.cycles.samples")
t=t.replace("def dense(v,w,h):","def dense(v,w,h,runtime=False):").replace("camera_pose(v,w,h);m=np.zeros","camera_pose(v,w,h,runtime);m=np.zeros")
needle="  print('Q2_CHECKOUT_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))";assert needle in t
t=t.replace(needle,r'''  out=P('/tmp/atelier-right2-successor-q2-v1-preview-actual')
  need(out.is_dir()and {x.name for x in out.iterdir()}=={'receipt.json'},'fresh Q2 actual still output')
  rawlog=read(P('/tmp/atelier-right2-successor-v1/q2-static-actual.log'),'7b8d918b0735ef427db0affbca4b952d3533c047fa5654a48a5e88cd897414a7')
  marker='Q2_CHECKOUT_STATIC_JSON:';hits=[x.split(marker,1)[1]for x in rawlog.decode().splitlines()if marker in x];need(len(hits)==1,'unique accepted Q2 static marker')
  accepted,j=json.JSONDecoder().raw_decode(hits[0]);staticBytes=hits[0][:j].encode()
  need(hits[0][j:].strip()in ('','Blender 4.3.2')and H(staticBytes)=='ca0407a8335fa8b987bdf9371028726f36d8e0739c85faf2cce03d62c9091b13','exact accepted Q2 JSON payload')
  need(result2==accepted and accepted['terminal']=='PASS_Q2_CHECKOUT_ACTUAL_STATIC_ONLY'and ok and full[3]==71516,'exact all-field Q2 actual static replication; no prior HOLD relaxation')
  need(H(bio.getvalue())=='a6776479054db334e2319b08c3c39ee75c1b6409e5a0dd929e150ddf7a210dd2'and H(m.tobytes())=='3a025b70c3d813753a0e55e93296cf71bd8c1892c8213a49b403709ce343f5a5','exact admitted owner digest and mask')
  (out/'q2-static-proof.json').write_bytes(staticBytes);(out/'q2-owners.npz').write_bytes(bio.getvalue());read(out/'q2-static-proof.json',H(staticBytes));read(out/'q2-owners.npz',H(bio.getvalue()))
  pre=activecheck();need(pre['sourceImagesExact'],'pre-render exact source images and links')
  q2pose=list(cam.rotation_quaternion);fingerprint=base.digest(rich);rightFingerprint=base.digest(right)
  rr0=dict(terminal='Q2_ACTUAL_STILL_IN_PROGRESS',prereg='1453a460be993c6e659e65cf8c74a7b9bf828b4a',sourcePlan='0af1417b5c76257a4cf5093359fcb395d5013a8c',acceptedStaticSHA=H(staticBytes),maskSHA=result2['maskSHA256'],ownerDigest=result2['ownerDigest'],sourceTriangles=71516,pose=v,quaternion=q2pose,gridGroups=gd,denseGroups=dg,projection=pr,physical=ph,preRenderInvariant=pre,richFingerprint=fingerprint,rightFingerprint=rightFingerprint,resolution=[640,360],samples=32,seed=17,CPUThreads=1,noDenoise=True,noAdaptive=True,sourceScope='fixed original right2 Q2 only; distinct from knit and W1 video; no checkout operation, exterior, native placement, stock/cost or physical support',nativeMutation=False,physicalSupportAdmission=False,qualityAdmission=False,videoAdmission=False,wholeVisualAdmission=False,frames=[])
  def recQ(d):
   tmp=out/'receipt.tmp';need(not tmp.exists(),'fresh atomic Q2 receipt');tmp.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,out/'receipt.json')
  recQ(rr0);p=out/'Q2.png';need(not p.exists(),'fresh actual still')
  scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
  need(p.exists(),'actual Q2 PNG')
  import struct
  b0=p.read_bytes();need(b0[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',b0[16:24])==(640,360),'Q2 exact native PNG dimensions');sha=H(b0)
  g1,c1,m1=dense(v,640,360,True);need(np.array_equal(m1,m)and g1==dg and c1==dc and list(cam.rotation_quaternion)==q2pose and base.digest(rich)==fingerprint and base.digest(right)==rightFingerprint,'post-render exact geometry/images/camera/owner map')
  post=activecheck(True);need(post['sourceImagesExact']and post['runtimeOnly'],'post-render source imagery and runtime exception only')
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
  rr0.update(terminal='CAPTURED_Q2_ACTUAL_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW',postRenderInvariant=post,frames=[dict(file='Q2.png',sha256=sha,bytes=len(b0),seconds=elapsed,pose=v,ownerDigest=result2['ownerDigest'],sourceImagesExact=True,sourceFingerprintUnchanged=True)]);recQ(rr0)''')
needle2="  print('Q2_CHECKOUT_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_Q2_CHECKOUT_ACTUAL_STATIC',failure=str(e),traceback=traceback.format_exc())))";assert needle2 in t
t=t.replace(needle2,r'''  out=P('/tmp/atelier-right2-successor-q2-v1-preview-actual');p=out/'receipt.json';q0=json.loads(p.read_bytes());q0.update(terminal='HOLD_Q2_CHECKOUT_ACTUAL_PREVIEW',failure=str(e),traceback=traceback.format_exc());tmp=out/'receipt.tmp';tmp.write_text(json.dumps(q0,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,p);print('Q2_PREVIEW_HOLD:'+str(e))''')
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<q2-one-actual-still>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py','os':os})
