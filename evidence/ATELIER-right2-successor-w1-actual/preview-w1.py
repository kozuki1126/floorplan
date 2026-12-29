import ast,pathlib,hashlib,os,shutil
P=pathlib.Path
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')));assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'W1 pre-import memory/disk budget'
raw=P('/tmp/atelier-right2-successor-v1/static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='04b01dcc79c2e0602b6cf2537e08feee5e27c31b'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<successor-static>','exec')").body;ast.fix_missing_locations(a);ns1={};exec(compile(a,'<successor-static-wrapper>','exec'),ns1)
s=ns1['ns0']['s'].replace("OUT=P('/tmp/atelier-right2-rich-u4-v2-actual')","OUT=P('/tmp/atelier-right2-successor-w1-v1-actual')").replace("HOLD_RIGHT2_RICH_U4_TRIAD_V2","HOLD_RIGHT2_SUCCESSOR_W1_PILOT")
old="need(not OUT.exists(),'fresh actual output');OUT.mkdir();r={";assert old in s
begin=s.index(old);end=s.index(";rec(r)",begin)+len(";rec(r)");init=s[begin:end];initial=init.split(";r=",1)[1].rsplit(";rec(r)",1)[0]
replacement="""resume=os.environ.get('ATELIER_W1_RESUME_RECEIPT_SHA','')
 if resume:
  need(len(resume)==64 and OUT.is_dir(),'explicit prior W1 receipt SHA resume')
  r=json.loads(read(OUT/'receipt.json',resume));need(r['terminal'] in ('HOLD_RIGHT2_SUCCESSOR_W1_PILOT','W1_PILOT_CAPTURE_IN_PROGRESS') and r['rawFinalReceiptSHA']==fsha and r['rawSHA']==GS and r['nativeSHA']==NS and r.get('w1CapturePrereg')=='de9b955183a4d96c877e6d36dc2b615c57812dbc','compatible previous W1 partial receipt')
  priorFrames=list(r['frames']);need(len(priorFrames)<8,'cannot resume completed W1')
 else:
  need(not OUT.exists(),'fresh W1 actual output');OUT.mkdir();r=INITIAL;priorFrames=[];rec(r)""".replace("INITIAL",initial)
s=s[:begin]+replacement+s[end:]
t=ns1['t']
t=t.replace("def camera_pose(v,w,h):","def camera_pose(v,w,h,runtime=False):").replace("scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck();need(scene.cycles.samples", "scene.render.resolution_percentage=100;bpy.context.view_layer.update();activecheck(runtime);need(scene.cycles.samples")
t=t.replace("def dense(v,w,h):","def dense(v,w,h,runtime=False):").replace("camera_pose(v,w,h);m=np.zeros","camera_pose(v,w,h,runtime);m=np.zeros")
needle="  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))";assert needle in t
t=t.replace(needle,r'''  acceptedP=P('/tmp/atelier-right2-successor-v1/static-actual.json');staticSHA='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';staticBytes=read(acceptedP,staticSHA);accepted=json.loads(staticBytes)
  need(result2==accepted and accepted['widePass'] and accepted['selectedCheckout'] is None and all(not x['passed']for x in accepted['checkoutCandidates']),'exact full scoped static: W1 pass only, checkout holds unchanged')
  need(result2['maskSHA256']=='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1'and full[3]==71516,'exact current source and mask')
  maskPath=OUT/'successor-owners.npz';staticCopy=OUT/'static-proof.json'
  if resume:
   need(r.get('staticActualSHA')==staticSHA and r.get('maskSHA')==result2['maskSHA256'],'resume exact static/mask pins')
   read(maskPath,result2['maskSHA256']);read(staticCopy,staticSHA)
  else:
   need(not maskPath.exists()and not staticCopy.exists(),'fresh W1 static artifacts')
   maskPath.write_bytes(bio.getvalue());staticCopy.write_bytes(staticBytes);read(maskPath,result2['maskSHA256']);read(staticCopy,staticSHA)
  import struct
  def pngcheck(p,sha,bytes0):
   b0=read(p,sha);need(len(b0)==bytes0 and b0[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b0[16:24])==(320,180),'exact W1 PNG hash/size/dimensions');return b0
  expectedFiles={'receipt.json','successor-owners.npz','static-proof.json'}
  for i,x in enumerate(priorFrames):
   need(x['frame']==i and x['pose']==wide[i]['pose'] and x['ownerDigest']==wide[i]['ownerDigest'] and x['staticActualSHA']==staticSHA and x['sourceImagesExact']and x['sourceFingerprintUnchanged'],'resume exact W1 prior prefix')
   p=OUT/f'frame-{i:06d}.png';rp=OUT/f'frame-{i:06d}.receipt.json';need(x['file']==p.name and x['receiptFile']==rp.name,'resume exact names')
   pngcheck(p,x['sha256'],x['bytes']);side=json.loads(read(rp,x['receiptSHA']));need(side=={k:v for k,v in x.items()if k not in ('receiptFile','receiptSHA')},'resume frame receipt exact')
   expectedFiles|={p.name,rp.name}
  need({x.name for x in OUT.iterdir()}==expectedFiles,'exact partial output set; no unrecorded image/temp/salvage')
  r.update(dict(terminal='W1_PILOT_CAPTURE_IN_PROGRESS',w1CapturePrereg='de9b955183a4d96c877e6d36dc2b615c57812dbc',sourcePlanBlob='449a2c1c4cb45baf4b9876c16dd986b57d420ee0',sourceCurrentRight2='afe896e7e6b154d3453caebaf28bf918136d91ee',priorScopedArchive='7fa49fe57cf82dddcd6adb31ae9cd9e7a0801313',staticActualSHA=staticSHA,maskSHA=result2['maskSHA256'],sourceTriangleCount=71516,expectedFrameCount=8,fps=4,durationSeconds=2.0,resolution=[320,180],samples=32,noDenoise=True,noAdaptive=True,silent=True,checkoutIncluded=False,hardCutIncluded=False,productionPathActual=False,frames=priorFrames,sourceScope='W1 actual eight native frames only, no checkout/exterior/identity; scoped Q0/Q1 holds preserved',preRenderInvariant=activecheck(),resumeSessions=int(r.get('resumeSessions',0))+int(bool(resume)),qualityAdmission=False,videoAdmission=False,nativePlacementAdmission=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0))
  rec(r);runtime=False
  for i in range(len(priorFrames),8):
   v=plan['wide']['frames'][i];proof=wide[i];p=OUT/f'frame-{i:06d}.png';rp=OUT/f'frame-{i:06d}.receipt.json'
   need(not p.exists()and not rp.exists(),'no W1 frame overwrite')
   dg,dc,m=dense(v,320,180,runtime);need(np.array_equal(m,wm[i])and H(m.tobytes())==proof['ownerDigest']and list(cam.rotation_quaternion)==proof['quaternion']and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'actual pre-frame W1 pose/owner/source')
   preI=activecheck(runtime);scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);runtime=True
   need(p.exists(),'actual W1 frame PNG');sha=H(p.read_bytes());size=p.stat().st_size;pngcheck(p,sha,size)
   dg1,dc1,m1=dense(v,320,180,True);need(np.array_equal(m1,wm[i])and dg1==proof['denseGroups'] and dc1==proof['denseRoleCounts']and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'post-frame exact W1 owner/source')
   postI=activecheck(True);need(preI['sourceImagesExact']and postI['sourceImagesExact']and postI['runtimeOnly'],'exact source imagery after W1 frame')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
   row0=dict(frame=i,file=p.name,pose=v,ownerDigest=proof['ownerDigest'],staticActualSHA=staticSHA,sha256=sha,bytes=size,samples=32,seconds=time.monotonic()-start,sourceImagesExact=True,sourceFingerprintUnchanged=True)
   tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'fresh W1 frame receipt');tmp.write_text(json.dumps(row0,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,rp);row0.update(receiptFile=rp.name,receiptSHA=H(rp.read_bytes()));r['frames'].append(row0);r['postRenderInvariant']=postI;rec(r)
  need(len(r['frames'])==8 and [x['frame']for x in r['frames']]==list(range(8))and len({x['sha256']for x in r['frames']})==8,'8 distinct contiguous actual W1 PNGs')
  r['terminal']='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW';rec(r)''')
t=t.replace("  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_RIGHT2_SUCCESSOR_STATIC',failure=str(e),traceback=traceback.format_exc())))","  r['terminal']='HOLD_RIGHT2_SUCCESSOR_W1_PILOT';r['failure']=str(e);r['traceback']=traceback.format_exc();rec(r)")
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<right2-successor-w1-pilot-actual>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
