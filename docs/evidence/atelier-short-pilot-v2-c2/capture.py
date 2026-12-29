import ast,pathlib,hashlib,os,shutil
P=pathlib.Path
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'pilot pre-import memory/disk budget'
staticPath=P('/tmp/atelier-short-pilot-v2/static.py');raw=staticPath.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='2a270629c08c24bbf3839cd3a1405a2899383020'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<static>','exec')").body;ast.fix_missing_locations(a);ns0={};exec(compile(a,'<pilot-static-wrapper>','exec'),ns0)
s=ns0['ns']['s'].replace("OUT=P('/tmp/atelier-right1-u4-b32-v1-actual')","OUT=P('/tmp/atelier-short-pilot-v2-actual')").replace("HOLD_RIGHT1_U4_B32_V1","HOLD_ATELIER_SHORT_PILOT_V2")
old="need(not OUT.exists(),'fresh actual output');OUT.mkdir();r={"
assert old in s
# Replace initialization as a whole, keeping exact original base prereg and raw pins.
begin=s.index(old);end=s.index(";rec(r)",begin)+len(";rec(r)");init=s[begin:end];initial=init.split(";r=",1)[1].rsplit(";rec(r)",1)[0]
replacement="""resume=os.environ.get('ATELIER_PILOT_RESUME_RECEIPT_SHA','')
 if resume:
  need(len(resume)==64 and OUT.is_dir(),'explicit prior receipt SHA resume')
  r=json.loads(read(OUT/'receipt.json',resume));need(r['terminal'] in ('HOLD_ATELIER_SHORT_PILOT_V2','PILOT_CAPTURE_IN_PROGRESS') and r['rawFinalReceiptSHA']==fsha and r['rawSHA']==GS and r['nativeSHA']==NS and r.get('pilotCapturePrereg')=='e30a5b6b8343ed3d701439d1f5ccba2e97536617','compatible previous pilot partial receipt')
  priorFrames=list(r['frames']);need(len(priorFrames)<8,'cannot resume completed 8')
 else:
  need(not OUT.exists(),'fresh pilot actual output');OUT.mkdir();r=INITIAL;priorFrames=[];rec(r)""".replace("INITIAL",initial)
s=s[:begin]+replacement+s[end:]
t=ns0['t']
needle="  print('PILOT_STATIC_JSON:'+json.dumps(result,separators=(',',':'),allow_nan=False))"
assert needle in t
t=t.replace(needle,r'''  staticSHA=os.environ.get('ATELIER_PILOT_STATIC_SHA','');need(len(staticSHA)==64 and all(x in '0123456789abcdef'for x in staticSHA),'explicit static actual SHA permit')
  staticActual=P('/tmp/atelier-short-pilot-v2/static-actual.json');staticBytes=read(staticActual,staticSHA);exactStatic=json.loads(staticBytes);need(result==exactStatic,'exact all prior pilot static proof including all path/view owner masks')
  maskPath=OUT/'pilot-owners.npz';staticCopy=OUT/'static-proof.json'
  if resume:
   need(r.get('staticActualSHA')==staticSHA and r.get('maskSHA')==result['maskSHA256'],'resume exact static/mask pins')
   read(maskPath,result['maskSHA256']);read(staticCopy,staticSHA)
  else:
   need(not maskPath.exists()and not staticCopy.exists(),'fresh static output')
   maskPath.write_bytes(bio.getvalue());staticCopy.write_bytes(staticBytes);read(maskPath,result['maskSHA256']);read(staticCopy,staticSHA)
  import struct
  def pngcheck(p,sha,bytes0):
   b0=read(p,sha);need(len(b0)==bytes0 and b0[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b0[16:24])==(320,180),'exact original PNG hash/size/dimensions');return b0
  # No extra/partial frame files, no stale temporary files; fail closed on interruption between image and receipt.
  expect={'receipt.json','pilot-owners.npz','static-proof.json'}
  for i,row0 in enumerate(priorFrames):
   need(row0['frame']==i and row0['pose']==proof[i]['pose'] and row0['ownerDigest']==proof[i]['ownerDigest']and row0['staticActualSHA']==staticSHA and row0['sourceImagesExact']and row0['sourceFingerprintUnchanged'],'resume exact contiguous prior frame')
   path=OUT/f'frame-{i:06d}.png';rp=OUT/f'frame-{i:06d}.receipt.json';need(row0['file']==path.name and row0['receiptFile']==rp.name,'resume exact names')
   pngcheck(path,row0['sha256'],row0['bytes']);side=json.loads(read(rp,row0['receiptSHA']));need(side=={k:v for k,v in row0.items()if k not in ('receiptFile','receiptSHA')},'resume frame receipt exact')
   expect|={path.name,rp.name}
  need({x.name for x in OUT.iterdir()}==expect,'exact partial output set; no unrecorded image/temp/salvage')
  r.update(dict(terminal='PILOT_CAPTURE_IN_PROGRESS',pilotCapturePrereg='e30a5b6b8343ed3d701439d1f5ccba2e97536617',pilotStaticPrereg='e30a5b6b8343ed3d701439d1f5ccba2e97536617',staticActualSHA=staticSHA,maskSHA=result['maskSHA256'],sourcePlanBlob='fa8b3c3da72ef38ba4c96a685888ac4213a2615e',sourceCurrentRight1='c21876d71c2888581793737bfdabc25f9be5db1a',sourceTriangleCount=newtree[3],expectedFrameCount=8,fps=4,durationSeconds=2.0,resolution=[320,180],samples=32,noDenoise=True,noAdaptive=True,silent=True,frames=priorFrames,sourceScope='8 real frame pilot only, no identity or video encode, prior exact current source',preRenderInvariant=activecheck(),resumeSessions=int(r.get('resumeSessions',0))+int(bool(resume)),qualityAdmission=False,videoAdmission=False,nativePlacementAdmission=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0))
  rec(r);runtime=False
  for i in range(len(priorFrames),8):
   v=plan['frames'][i];pv=proof[i];p=OUT/f'frame-{i:06d}.png';rp=OUT/f'frame-{i:06d}.receipt.json'
   need(not p.exists()and not rp.exists(),'no frame overwrite')
   m=dense_pilot(v,runtime);need(np.array_equal(m,denseMasks[i]) and H(m.tobytes())==pv['ownerDigest']and list(cam.rotation_quaternion)==pv['quaternion'] and base.digest(right)==prior['addedFingerprint'],'actual pre-frame pose/owner/source')
   preI=activecheck(runtime);scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);runtime=True
   need(p.exists(),'actual frame PNG output');sha=H(p.read_bytes());size=p.stat().st_size;pngcheck(p,sha,size)
   need(np.array_equal(dense_pilot(v,True),denseMasks[i])and base.digest(right)==prior['addedFingerprint'],'post-frame exact owner/source')
   postI=activecheck(True);need(preI['sourceImagesExact']and postI['sourceImagesExact']and postI['runtimeOnly'],'exact source imagery after frame')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha)
   row0=dict(frame=i,file=p.name,pose=v,ownerDigest=pv['ownerDigest'],staticActualSHA=staticSHA,sha256=sha,bytes=size,samples=32,seconds=time.monotonic()-start,sourceImagesExact=True,sourceFingerprintUnchanged=True)
   tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'fresh frame receipt');tmp.write_text(json.dumps(row0,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(tmp,rp);row0.update(receiptFile=rp.name,receiptSHA=H(rp.read_bytes()));r['frames'].append(row0);r['postRenderInvariant']=postI;rec(r)
  need(len(r['frames'])==8 and [x['frame']for x in r['frames']]==list(range(8)) and len({x['sha256']for x in r['frames']})==8,'8 distinct contiguous actual frame files')
  r['terminal']='CAPTURED_ALL_8_ATELIER_SHORT_PILOT_V2_C2_FRAMES_PENDING_INDEPENDENT_VIDEO_ENCODE_AND_VISUAL_REVIEW';rec(r)''')
t=t.replace("  print('PILOT_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_ATELIER_SHORT_PILOT_STATIC',failure=str(e),traceback=traceback.format_exc())))","  r['terminal']='HOLD_ATELIER_SHORT_PILOT_V2';r['failure']=str(e);r['traceback']=traceback.format_exc();rec(r)")
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<atelier-short-pilot-v2-c2-actual>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
