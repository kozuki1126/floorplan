"""Exact R1 raw source replay with isolated row-phase candidate, root render only."""
import bpy,sys,ast,hashlib,json,math,time,pathlib,subprocess,os
import numpy as np
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert H(P/'candidate.py')=='d6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709' and H(P/'render-prereg.json')=='cc068ee1c9d62ebbdcd3bbacd99920e4a1e35b673de2cbc460570d3a8aa378f4'
sys.path.insert(0,str(P));import candidate as c
Q=json.loads((P/'render-prereg.json').read_text());R=c.R;REF=pathlib.Path('/tmp/cafe-p0-r1-high-frame0-actual');F=REF/'frame-000000';old=json.loads((REF/'receipt.json').read_text())
assert H(REF/'receipt.json')==Q['historicalR1ReceiptSHA'] and H(F/'frame-receipt.json')==Q['historicalR1FrameReceiptSHA'] and H(F/'raw.png')==Q['historicalRawPNG'] and H(F/'raw.exr')==Q['historicalRawEXR'] and H(REF/'high-actual-angular-receipt.json')==Q['historicalHighRayReceiptSHA']
ORIG=pathlib.Path('/tmp/cafe-p0-resolution-only-prereg/render-high-frame0.py');assert H(ORIG)==Q['historicalR1DriverSHA']
PY='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python'
def source_mask(rayhi,tri_objects,highRows):
 # exact first-hit geometry role/point; target and each old/new seam band derived prior to any render
 B=Q['fixedSourceRayBands'];rows={x['logicalGltfRow']:x for x in R['rowPhaseTable']};mask=np.zeros((360,640),dtype=np.uint8)
 # bit1 target,2 old-only joint,4 new-only joint,8 old-only neighboring,16 new-only neighboring,32 untouched kitchen,64 nonfloor,128 side/bottom
 def dist(x,y):return min((x-y)%512,(y-x)%512)
 for y in range(360):
  for x in range(640):
   h=rayhi(x,y)
   if h[2] is None or tri_objects[h[2]].name!='Shell_Floor':mask[y,x]=64;continue
   if h[1].z<=.99:mask[y,x]=128;continue
   wx,wy,_=h[0];rr=(5.75+wy)/.15;row=math.floor(rr)
   if wy>=2.5 or row>=55:mask[y,x]=32;continue
   if row<0 or row not in rows:raise ValueError('unexpected floor target row')
   mask[y,x]=1
   # skip horizontal plank-boundary band so short joint evidence is unambiguous.
   rowpix=min(rr-row,1-(rr-row))*512/12.
   if rowpix<B['rowMarginTexels']:continue
   u=((wx+4.5)/1.8*512)%512;r=rows[row];o=dist(u,r['originalSeamPx']);n=dist(u,r['targetSeamPx']);nmax=B['neighborOuterRadiusTexels']
   if o<=B['shortJointRadiusTexels'] and n>nmax:mask[y,x]|=2
   if n<=B['shortJointRadiusTexels'] and o>nmax:mask[y,x]|=4
   if B['neighborInnerRadiusTexels']<=o<=nmax and n>nmax:mask[y,x]|=8
   if B['neighborInnerRadiusTexels']<=n<=nmax and o>nmax:mask[y,x]|=16
 floor=[(x,y)for a in highRows if a['role']=='floor'for x,y in [r['xy']for r in a['rays']]]
 assert len(floor)==400 and all(mask[y,x]&1 for x,y in floor)
 return mask
def save_linear(scene,p):
 q=scene.render.image_settings;prev=(q.file_format,q.color_mode,q.color_depth,q.exr_codec);im=bpy.data.images.get('Render Result');assert im
 try:q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(p),scene=scene)
 finally:q.file_format=prev[0];q.color_mode=prev[1];q.color_depth=prev[2];q.exr_codec=prev[3]
def run(scene,outdir,out,imported,base,initial,lights,fixed,lightrecord,rayhi,tri_objects,highRows,edgesHigh,v,sha_json):
 assert base.digest(imported)==initial==Q['nativeFingerprint'] and out['settings']==Q['settings'] and sha_json(v)==Q['poseSHA'] and scene.frame_current==1 and scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling
 assert highRows==json.loads((REF/'high-actual-angular-receipt.json').read_text())['anchors'] and edgesHigh==json.loads((REF/'high-actual-angular-receipt.json').read_text())['edges']
 mask=source_mask(rayhi,tri_objects,highRows);z=outdir/'source-mask.bin';z.write_bytes(mask.tobytes());counts={name:int(((mask&bit)>0).sum())for name,bit in [('target',1),('oldJoint',2),('newJoint',4),('oldNeighbor',8),('newNeighbor',16),('kitchen',32),('nonFloor',64),('sideBottom',128)]}
 B=Q['fixedSourceRayBands'];g={'targetPixels':counts['target']>=B['minTargetFirstHits'],'shortJointSupport':all(counts[k]>=B['minPixelsEachBand']for k in ('oldJoint','newJoint','oldNeighbor','newNeighbor')),'allHistoricalFloorAnchorsTarget':True}
 mr={'terminal':'PASS_ROWPHASE1_FIXED_SOURCE_RAYS'if all(g.values())else'HOLD_ROWPHASE1_SOURCE_SHORT_JOINT_SUPPORT','counts':counts,'gates':g,'sourceMaskSHA':H(z),'roleAnchorRays':1200,'edgeRays':72,'scope':'source native geometry ray mask; no image content used'};(outdir/'source-mask.json').write_text(json.dumps(mr,indent=2)+'\n');assert all(g.values())
 geom=c.shape(imported);mat0=c.snapshot(imported);out['rowphase']={'preregSHA':H(P/'render-prereg.json'),'candidateSHA':H(P/'candidate.py'),'historicalRawPNG':Q['historicalRawPNG'],'historicalRawEXR':Q['historicalRawEXR'],'sourceShapeSHA':geom,'sourceMaskSHA':H(z),'arms':[]}
 def save():(outdir/'rowphase-receipt.json').write_text(json.dumps(out['rowphase'],indent=2)+'\n')
 def audit(mode):subprocess.run([PY,str(P/'audit.py'),mode,str(outdir)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 def arm(k,expected,mat):
  def check():assert base.digest(imported)==expected and c.shape(imported)==geom and c.snapshot(imported)==mat and [lightrecord(o)for o in lights]==fixed and scene.frame_current==1 and scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling
  check();m=source_mask(rayhi,tri_objects,highRows);assert np.array_equal(m,mask)
  a=outdir/(k+'.png');b=outdir/(k+'.exr');assert not a.exists()and not b.exists();scene.render.filepath=str(a);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;save_linear(scene,b);check()
  out['rowphase']['arms'].append({'arm':k,'pngSHA':H(a),'exrSHA':H(b),'nativeDigest':expected,'geometrySHA':geom,'sourceMaskSHA':H(z),'seconds':elapsed});save()
 arm('A0',initial,mat0);audit('RGB0')
 state=c.attach(scene,imported);out['rowphase']['candidateEvidence']=state[-1];B=base.digest(imported);assert B!=initial;save();arm('B',B,c.snapshot(imported))
 c.detach(imported,state);assert base.digest(imported)==initial and c.snapshot(imported)==mat0 and c.shape(imported)==geom
 arm('A1',initial,mat0);out['rowphase']['originalSourceRestoredExact']=True;out['rowphase']['terminal']='ROWPHASE1_ACTUAL_COMPARE_PENDING';save();out['terminal']='ROWPHASE1_ACTUAL_COMPARE_PENDING'
s=ORIG.read_text();i=s.index('  # One independent high resolution raw render and official beauty-only filter.');j=s.index(' except Exception as e:',i)
s=s[:i]+"  ROWPHASE_RUN(scene,a.out,out,imported,base,initial,lights,fixed,lightrecord,rayhi,tri_objects,highRows,edgesHigh,v,sha_json)\n"+s[j:]
s=s.replace("return 0 if out['terminal']=='R1_ACTUAL_LOCAL_PASS_VISUAL_REVIEW_REQUIRED' else 2","return 0 if out['terminal']=='ROWPHASE1_ACTUAL_COMPARE_PENDING' else 2")
ast.parse(s);exec(compile(s,str(ORIG),'exec'),{'__file__':str(ORIG),'__name__':'__main__','ROWPHASE_RUN':run})
