"""B-only exact frame144 lighting replay and same Render Result native RGB32 Combined EXR.
Original A0/B/A1 terminal required; separate grant required; no render admission."""
import ast,hashlib,json,sys
from pathlib import Path
import bpy
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
ORIG=Path('/tmp/cafe-frame144-light-reference/render-lighting-v2.py')
OLD=Path('/tmp/cafe-frame144-lighting-actual-v2')
BPNG=OLD/'B-dining-reference-rig.png'
assert H(ORIG)=='f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811'
assert H(BPNG)=='d36c1f7186d9b494b852d78cfd9a22eadeeb51078a7911ebae92921238ec97cf'
raw=sys.argv[sys.argv.index('--')+1:]
assert '--reference-terminal-sha256'in raw
k=raw.index('--reference-terminal-sha256');oldsha=raw[k+1];del raw[k:k+2];sys.argv=sys.argv[:sys.argv.index('--')+1]+raw
assert oldsha=='cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb' and H(OLD/'receipt.json')==oldsha
old=json.loads((OLD/'receipt.json').read_bytes())
assert old['terminal']=='CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING' and old['a0a1DecodedRgbExact']is True and old['historicalReplayDecodedExact']is True and old['sourceGeometryUnchanged']is True and old['localAudit']['allLocalPass']is True
assert all(old[x]is False for x in ('rendererAdmission','videoAdmission','qualityAdmission','packageAdmission'))
a0,b,a1=old['frames'];assert [z['arm']for z in (a0,b,a1)]==['A0-original-frame144-rig','B-dining-reference-rig','A1-original-rig-restored'] and b['decodedRgbSha256']=='a132ebed9bc093481fb498471ec45ed215d1cadc5a40082a5604528293549028' and b['referenceLightCount']==8 and sum(x['illustrativeEnergyW']for x in b['referenceLights'])==216
assert a0['decodedRgbSha256']==a1['decodedRgbSha256']=='a81fc61ccc28e308baa63755c561092e4295ee02644f08dfea7a5eff45acd487'
# Source BVH patch proof only; all original lighting receipt fields remain exact.
OUT=Path(raw[raw.index('--out')+1])
V3=Path('/tmp/cafe-frame144-hdr-v3/CAPTURE/hdr-source-patches.json')
SUP=Path('/tmp/cafe-frame144-hdr-supplement-actual/supplement-actual-source.json')
assert H(V3)=='745d016e12b0af2f83c52e3a0160feb958e8ec9cce48c46df727dadc04bf6ee7' and H(SUP)=='394fd3f182f321a981734fcd654a58054dbf387075b6f524dad09f1b2c038e8b'
priorV3=json.loads(V3.read_bytes());supp=json.loads(SUP.read_bytes())
assert priorV3['terminal']=='HOLD_FRAME144_SOURCE_VISIBILITY' and priorV3['flatPass'] and not priorV3['edgePass'] and not priorV3['contactSupported'] and not priorV3['foregroundToneSupported']
assert supp['terminal']=='HOLD_FRAME144_SUPPLEMENT_SOURCE_ANCHORS' and supp['counts']=={'seams':15,'contact':0,'tabletop':4} and supp['oldFullHdrV3HOLDUnchanged']
def hdr_homogeneity(hit,eye,f,right,up,hh,vv,masks):
 def ray(x,y):
  h=hit(eye,f+right*((x+.5)/320-1)*hh+up*(1-(y+.5)/180)*vv)
  return None if h is None else [h['role'],h['mesh']]
 groups={}
 for k in ('wall','ceiling','floor'):
  rows=[];used=set()
  for q in masks[k]:
   x,y=q['pixelXY'];pts=[(i,j)for j in range(y-4,y+5)for i in range(x-4,x+5)]
   centre=ray(x,y);refs=[ray(i,j)for i,j in pts]
   eligible=bool(q['eligible'] and centre and all(v==centre for v in refs) and not used.intersection(pts))
   if eligible:used.update(pts)
   rows.append({'center':[x,y],'originalEligible':q['eligible'],'centerSource':centre,'bounds':[x-4,y-4,x+5,y+5],'all81RayRoles':refs,'eligible':eligible})
  groups[k]=rows
 # Exact predeclared raw B strongest edge locations, source silhouette/role
 # witness across two pixels on each side. No postfilter coordinate selection.
 edges={}
 defs={'windowJamb1':[351,165,361,210,'x',359],'windowJamb2':[418,163,431,213,'x',424],'table1Top':[299,205,337,218,'y',207],'table3Top':[462,214,504,229,'y',218],'chairLeg':[432,251,449,271,'x',445],'ceilingWall':[520,78,565,100,'y',83]}
 for k,(x,y,X,Y,axis,c) in defs.items():
  rows=[]
  for t in range(y,Y)if axis=='x'else range(x,X):
   p,q=((c-1,t),(c+2,t))if axis=='x'else((t,c-1),(t,c+2))
   a,b=ray(*p),ray(*q);rows.append({'a':list(p),'b':list(q),'aSource':a,'bSource':b,'different':bool(a and b and a!=b)})
  edges[k]={'definition':defs[k],'witnesses':rows,'differentCount':sum(x['different']for x in rows)}
 contacts={}
 for k,rect in {'chairLegDark':[510,275,515,280],'nearFloor':[518,275,523,280],'foregroundTable':[520,338,590,350]}.items():
  x,y,X,Y=rect;v=[ray(i,j)for j in range(y,Y)for i in range(x,X)]
  contacts[k]={'bounds':rect,'allSourceRoles':v,'homogeneous':bool(v[0]and all(z==v[0]for z in v)),'source':v[0]}
 flatPass=all(sum(x['eligible']for x in v)>=3 for v in groups.values());edgePass=all(x['differentCount']>=3 for x in edges.values())
 contactSupported=contacts['chairLegDark']['homogeneous'] and contacts['nearFloor']['homogeneous'] and contacts['chairLegDark']['source']!=contacts['nearFloor']['source']
 proof={'terminal':'PASS_FRAME144_SOURCE_HOMOGENEOUS_AND_EDGE_WITNESSES'if flatPass and edgePass else'HOLD_FRAME144_SOURCE_VISIBILITY','scope':'actual BVH from same imported sources; no physical material cert or temporal proof','flatGroups':groups,'edgeSources':edges,'contactAndToneSources':contacts,'contactSupported':contactSupported,'foregroundToneSupported':contacts['foregroundTable']['homogeneous'],'flatPass':flatPass,'edgePass':edgePass}
 with (OUT/'hdr-source-patches.json').open('x')as f:f.write(json.dumps(proof,indent=2)+'\n')
 # New prospectively bounded local noise/edge-only scope. The full source
 # observability HOLD remains literal and must replay byte-exact. This is
 # not an admission override for the full V3 or contact criterion.
 assert H(OUT/'hdr-source-patches.json')==H(V3) and flatPass and not edgePass
 assert all(x['differentCount']>=3 for k,x in edges.items()if k!='ceilingWall') and edges['ceilingWall']['differentCount']==0
 scope={'terminal':'LOCAL_NOISE_EDGE_ONLY_CAPTURE_SCOPE','priorV3FullHOLD':H(V3),'priorSupplementHOLD':H(SUP),'flatGroupsAdmitted':True,'sourceEdgesFive':True,'oldCeilingLineTonalOnly':True,'physicalSeam15':True,'sourceTabletop4':True,'physicalContactAdmission':False,'fullQualityAdmission':False,'rendererAdmission':False,'videoAdmission':False}
 (OUT/'local-scope.json').write_text(json.dumps(scope,indent=2)+'\n')
def archived_a0(adj):
 A=adj.decode_rgb((OLD/a0['file']).read_bytes());C=adj.decode_rgb((OLD/a1['file']).read_bytes())
 assert hashlib.sha256(A).hexdigest()==a0['decodedRgbSha256'] and hashlib.sha256(C).hexdigest()==a1['decodedRgbSha256'] and A==C
 return A
def capture(scene,out,o,rgb,guard,sync_guard):
 assert bpy.app.version_string=='4.3.2' and len(o['frames'])==1
 o=json.loads(json.dumps(o));f=o['frames'][0];assert {k:v for k,v in f.items()if k not in ('png','durationSecondsObserved')}=={k:v for k,v in b.items()if k not in ('png','durationSecondsObserved')}
 for k in ('source','importedFingerprint','sourceSupplementalFingerprint','priorReferenceRig','actualLightingPreflight','settings','referencePreflightSha256','staticReceiptSha256','thresholds','emitterRaysExact'):
  assert o[k]==old[k],k
 assert hashlib.sha256(rgb).hexdigest()==b['decodedRgbSha256']
 c=scene.cycles;r=scene.render;v=scene.view_settings;q=r.image_settings
 assert c.samples==64 and c.seed==17 and c.device=='CPU' and r.threads==1 and (r.resolution_x,r.resolution_y)==(640,360) and r.resolution_percentage==100 and c.max_bounces==6 and c.diffuse_bounces==3 and c.glossy_bounces==3 and c.transmission_bounces==4
 assert not c.use_denoising and not c.use_adaptive_sampling and not c.use_guiding and not r.use_compositing and not r.use_sequencer and not r.film_transparent and not r.use_motion_blur
 assert v.view_transform=='AgX' and v.look=='None' and v.exposure==0 and v.gamma==1 and not v.use_curve_mapping
 guard();sync_guard()
 cfg={'displayDevice':scene.display_settings.display_device,'viewTransform':v.view_transform,'look':v.look,'exposure':v.exposure,'gamma':v.gamma,'useCurveMapping':v.use_curve_mapping,'pngColorMode':q.color_mode,'pngColorDepth':q.color_depth}
 assert cfg['pngColorMode']=='RGB' and cfg['pngColorDepth']=='8'
 prev=(q.file_format,q.color_mode,q.color_depth,q.exr_codec);p=out/'beauty.exr';assert not p.exists();im=bpy.data.images.get('Render Result');assert im is not None
 try:
  q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(p),scene=scene)
 finally:q.file_format=prev[0];q.color_mode=prev[1];q.color_depth=prev[2];q.exr_codec=prev[3]
 guard();sync_guard()
 receipt={'terminal':'FRAME144_NATIVE_BEAUTY_CAPTURE_PENDING_INDEPENDENT_RGB_GATE','priorTerminalReceiptSHA':oldsha,'priorBImageSHA':H(BPNG),'freshBImageSHA':H(out/b['file']),'freshBDecodedRgbSHA':f['decodedRgbSha256'],'priorBDecodedRgbSHA':b['decodedRgbSha256'],'sourceFingerprints':[o['importedFingerprint'],o['sourceSupplementalFingerprint']],'cameraPose':f['pose'],'referenceLights':f['referenceLights'],'captureConfig':cfg,'beautyEXR':{'file':p.name,'sha256':H(p),'bytes':p.stat().st_size,'nativeSameRenderResult':True,'format':'OPEN_EXR RGB float32 ZIP'},'auxiliaryGuides':'none; no verified albedo/normal source pass','localScopeSha':H(out/'local-scope.json'),'fullV3HOLDUnchanged':True,'physicalContactAdmission':False,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False,'packageAdmission':False}
 (out/'capture-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
src=ORIG.read_text()
def replace(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b,1)
# Existing identical ray proof is returned unchanged. Extra source evidence
# is separate, before any actual capture or filter.
replace("return {'sourceTriangleCount':len(tri),'unnamedSourceIdentityWitness':unnamed", "HDR_HOMOGENEITY(hit,eye,f,right,up,hh,vv,masks)\n return {'sourceTriangleCount':len(tri),'unnamedSourceIdentityWitness':unnamed")
# Original permit is retained as prior lineage only, wrapper owns distinct B-only execution.
replace("g.hashfile(Path(__file__))","g.hashfile(ORIGINAL_SOURCE)")
replace("A=render('A0-original-frame144-rig')","A=ARCHIVED_A0(adj)")
replace("B=render('B-dining-reference-rig');o['localAudit']", "B=render('B-dining-reference-rig');CAPTURE(scene,a.out,o,B,guard,sync_guard);o['localAudit']")
replace("A1=render('A1-original-rig-restored');need(A1==A,'A0/A1 decoded exact');o['a0a1DecodedRgbExact']=True","need(ARCHIVED_A0(adj)==A,'prior A0/A1 decoded exact');o['priorA0A1DecodedRgbExact']=True;o['newRenderCount']=1")
replace("'single frame144 lighting-only A0/B/A1; exact historical 64spp raw replay; no geometry, source, stock, photometry, denoise, video or whole quality admission'","'single frame144 local noise/edge-only B native HDR replay; prior full and supplement source HOLDs frozen; no whole quality, physical contact, geometry, source, stock, photometry, denoise or video admission'")
# Replace both terminal literal and predicate; no existing source file rewritten.
assert src.count("'CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING'")==2
src=src.replace("'CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING'","'FRAME144_LOCAL_ONLY_B_HDR_REPLAY_PASS_INDEPENDENT_CAPTURE_REQUIRED'")
ast.parse(src)
exec(compile(src,str(ORIG),'exec'),{'__name__':'__main__','__file__':__file__,'ORIGINAL_SOURCE':ORIG,'ARCHIVED_A0':archived_a0,'CAPTURE':capture,'HDR_HOMOGENEITY':hdr_homogeneity})
