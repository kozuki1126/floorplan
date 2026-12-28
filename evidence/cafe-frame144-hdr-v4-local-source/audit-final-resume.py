"""Independent fixed-frame144 true HDR/OIDN audit (one-frame only, no render)."""
import sys,hashlib,json,struct,subprocess,time,ast,math,statistics
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def load(p):return json.loads(p.read_bytes())
def numpy_scalar(x):
 if isinstance(x,np.generic):return x.item()
 raise TypeError('unsupported receipt scalar '+type(x).__name__)
def save(p,d):
 with p.open('x')as f:f.write(json.dumps(d,indent=2,default=numpy_scalar)+'\n')
OLD=Path('/tmp/cafe-frame144-lighting-actual-v2')
OLDPNG=OLD/'B-dining-reference-rig.png'
OLDRECEIPT='cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb'
assert H(OLD/'receipt.json')==OLDRECEIPT and H(OLDPNG)=='d36c1f7186d9b494b852d78cfd9a22eadeeb51078a7911ebae92921238ec97cf'
W,H0=640,360
FLAT={'wall':[386,163,400,192],'ceiling':[95,29,117,53],'floor':[238,288,260,324]}
MEAN={**FLAT,'table1':[299,210,337,215],'table3':[462,221,504,226],'window':[362,166,378,206],'kitchen':[22,150,45,180],'foregroundTable':[520,338,590,350]}
EDGE={'windowJamb1':[351,165,361,210,'x'],'windowJamb2':[418,163,431,213,'x'],'table1Top':[299,205,337,218,'y'],'table3Top':[462,214,504,229,'y'],'chairLeg':[432,251,449,271,'x'],'ceilingWall':[520,78,565,100,'y']}
CONTACT={'chairLegDark':[510,275,515,280],'nearFloor':[518,275,523,280]}
POLICY={'noiseMADRatioMax':.8,'meanDNMax':3,'rgbChannelMeanDeltaMax':4,'newWhiteFractionMax':.0005,'wholeWhiteFractionMax':.01,'edgeRatioMin':.8,'edgeShiftMaxPx':1,'ghostSecondaryRatioMax':.65,'ghostSecondaryIncreaseMaxDN':2,'contactRatio':[.7,1.3],'contactBaselineMinDN':8,'foregroundToneRatio':[.7,1.3],'sourceMaskMedianDeltaMaxDN':3,'sourceMaskP95AbsDeltaMaxDN':10}
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(H0,W,3);return a
def luma(a):return a.astype(np.float64)@np.array([.2126,.7152,.0722])
def roi(a,b):x,y,X,Y=b;return a[y:Y,x:X]
def residual(a):
 h=a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4
 return h
def flat(a):
 h=residual(a);return float(np.median(np.abs(h-np.median(h))))
def edge(a,b):
 *r,t=b;d=np.diff(roi(a,r).mean(axis=0 if t=='x'else 1));i=int(np.argmax(abs(d)));return {'coord':r[0 if t=='x'else 1]+i,'peak':float(d[i]),'secondary':float(max([abs(x) for j,x in enumerate(d) if abs(j-i)>1] or [0]))}
def metrics(a):
 L=luma(a);white=(a>=250).all(2);q=roi(L,MEAN['foregroundTable']);col=q.mean(axis=0);res=col[4:-4]-np.convolve(col,np.ones(9)/9,mode='valid')
 return {'flat':{k:flat(roi(L,b))for k,b in FLAT.items()},'means':{k:{'luma':float(roi(L,b).mean()),'rgb':roi(a,b).mean((0,1)).tolist(),'white':float(roi(white,b).mean())}for k,b in MEAN.items()},'edges':{k:edge(L,b)for k,b in EDGE.items()},'contact':float(roi(L,CONTACT['nearFloor']).mean()-roi(L,CONTACT['chairLegDark']).mean()),'foregroundTone':float(np.sqrt(np.mean(res*res))),'wholeWhite':float(white.mean())}
def exr(p):
 with p.open('rb')as f:
  assert f.read(4)==bytes.fromhex('762f3101');version=struct.unpack('<I',f.read(4))[0];assert version&255==2
  def z():
   b=bytearray()
   while True:
    c=f.read(1);assert c
    if c==bytes(1):return bytes(b)
    b.extend(c)
  attrs={}
  while(name:=z()):
   typ=z();n=struct.unpack('<I',f.read(4))[0];assert n<1000000;attrs[name]=(typ,f.read(n))
 assert struct.unpack('<4i',attrs[b'dataWindow'][1])==(0,0,W-1,H0-1)
 ch=attrs[b'channels'][1];i=0;channels=[]
 while ch[i]:
  j=ch.index(0,i);name=ch[i:j];px,=struct.unpack_from('<i',ch,j+1);assert px==2;channels.append(name);i=j+17
 assert sorted(channels)==[b'B',b'G',b'R']
 assert H('/usr/bin/ffmpeg')=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
 raw=subprocess.check_output(['/usr/bin/ffmpeg','-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'])
 a=np.frombuffer(raw,dtype='<f4').reshape(3,H0,W)[[2,0,1]].transpose(1,2,0)
 assert np.isfinite(a).all() and a.min()>=0
 return a
def readpfm(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF'and f.readline().split()==[b'640',b'360']and float(f.readline())==-1
  b=f.read()
 assert len(b)==W*H0*3*4
 a=np.frombuffer(b,dtype='<f4').reshape(H0,W,3);assert np.isfinite(a).all() and a.min()>=0;return a
if sys.argv[1]=='--prereg':
 print(json.dumps({'scope':'fixed old actual B image ROIs before any HDR replay/filter; image proxies not physical material segmentation; no temporal claim','historicalSHA':H(OLDPNG),'oldReceiptSHA':OLDRECEIPT,'localScopeOnly':True,'priorV3FullHOLD':'745d016e12b0af2f83c52e3a0160feb958e8ec9cce48c46df727dadc04bf6ee7','priorSupplementHOLD':'394fd3f182f321a981734fcd654a58054dbf387075b6f524dad09f1b2c038e8b','physicalSeamSignedRatio':[.8,1.2],'physicalSeamMinRawAbsDN':5,'tabletopSourceMeanDNMax':3,'physicalContactAdmission':False,'fullQualityAdmission':False,'flat':FLAT,'mean':MEAN,'edge':EDGE,'contact':CONTACT,'policy':POLICY,'sourcePrereg':{'flatCenterSource':'every original eligible wall/ceiling/floor center, 81 same exact first-hit role/mesh, at least3 disjoint per group','edgeSource':'fixed raw B peak coordinates and >=3 distinct role/mesh side pairs per edge','contactAndTone':'require source homogeneous; otherwise explicit HOLD','linearRatio':[.8,1.25],'originalLightingAll10':True,'newTargetClip':0},'oldMetrics':metrics(image(OLDPNG))},indent=2));sys.exit(0)
mode=sys.argv[1];out=Path(sys.argv[2]);pin=Path(sys.argv[3]);pr=load(pin);cap=out/'CAPTURE';rd=out/'ROUNDTRIP';dd=out/'DISPLAY';r=load(cap/'capture-receipt.json');cr=load(cap/'receipt.json');old=load(OLD/'receipt.json')
assert pr['historicalSHA']==H(OLDPNG) and pr['oldReceiptSHA']==OLDRECEIPT and pr['flat']==FLAT and pr['mean']==MEAN and pr['edge']==EDGE and pr['contact']==CONTACT and pr['policy']==POLICY
assert cr['terminal']=='FRAME144_LOCAL_ONLY_B_HDR_REPLAY_PASS_INDEPENDENT_CAPTURE_REQUIRED' and cr['newRenderCount']==1 and cr['priorA0A1DecodedRgbExact']is True and cr['localAudit']==old['localAudit'] and cr['sourceGeometryUnchanged']is True
assert r['terminal']=='FRAME144_NATIVE_BEAUTY_CAPTURE_PENDING_INDEPENDENT_RGB_GATE' and r['priorTerminalReceiptSHA']==OLDRECEIPT and r['freshBImageSHA']==H(cap/'B-dining-reference-rig.png') and r['beautyEXR']['sha256']==H(cap/'beauty.exr')
assert r['auxiliaryGuides'].startswith('none') and r['beautyEXR']['nativeSameRenderResult']is True and np.array_equal(image(cap/'B-dining-reference-rig.png'),image(OLDPNG))
assert r['freshBDecodedRgbSHA']==hashlib.sha256(image(OLDPNG).tobytes()).hexdigest()
sp=load(cap/'hdr-source-patches.json');suppPath=Path('/tmp/cafe-frame144-hdr-supplement-actual/supplement-actual-source.json');supp=load(suppPath);scope=load(cap/'local-scope.json')
assert H(cap/'hdr-source-patches.json')==pr['priorV3FullHOLD']=='745d016e12b0af2f83c52e3a0160feb958e8ec9cce48c46df727dadc04bf6ee7' and sp['terminal']=='HOLD_FRAME144_SOURCE_VISIBILITY' and sp['flatPass'] is True and sp['edgePass'] is False
assert H(suppPath)==pr['priorSupplementHOLD']=='394fd3f182f321a981734fcd654a58054dbf387075b6f524dad09f1b2c038e8b' and supp['terminal']=='HOLD_FRAME144_SUPPLEMENT_SOURCE_ANCHORS' and supp['counts']=={'seams':15,'contact':0,'tabletop':4}
assert pr['localScopeOnly'] is True and pr['physicalContactAdmission'] is False and pr['fullQualityAdmission'] is False and pr['physicalSeamSignedRatio']==[.8,1.2] and pr['physicalSeamMinRawAbsDN']==5 and pr['tabletopSourceMeanDNMax']==3
assert scope['terminal']=='LOCAL_NOISE_EDGE_ONLY_CAPTURE_SCOPE' and scope['physicalContactAdmission'] is False and scope['fullQualityAdmission'] is False and r['localScopeSha']==H(cap/'local-scope.json') and r['fullV3HOLDUnchanged'] is True
assert all(x['differentCount']>=3 for k,x in sp['edgeSources'].items()if k!='ceilingWall') and sp['edgeSources']['ceilingWall']['differentCount']==0
if mode=='capture':
 a=exr(cap/'beauty.exr');save(out/'capture-gate.json',{'terminal':'PASS_FRAME144_LOCAL_NATIVE_HDR_HISTORICAL_RGB0','captureReceiptSHA':H(cap/'capture-receipt.json'),'captureReplayReceiptSHA':H(cap/'receipt.json'),'topDownFloatRGBSHA':hashlib.sha256(a.astype('<f4').tobytes()).hexdigest(),'minimum':float(a.min()),'maximum':float(a.max()),'preregSha':H(pin),'sourcePatchSHA':H(cap/'hdr-source-patches.json'),'nativeRawPreserved':True})
elif mode=='filter':
 g=load(out/'capture-gate.json');q=load(rd/'receipt.json')
 assert g['terminal']=='PASS_FRAME144_LOCAL_NATIVE_HDR_HISTORICAL_RGB0' and g['captureReceiptSHA']==H(cap/'capture-receipt.json') and g['preregSha']==H(pin) and g['sourcePatchSHA']==H(cap/'hdr-source-patches.json') and q['captureGateSHA']==H(out/'capture-gate.json') and q['PFMSHA']==H(rd/'beauty.pfm')
 assert hashlib.sha256(readpfm(rd/'beauty.pfm')[::-1].copy().tobytes()).hexdigest()==g['topDownFloatRGBSHA'] and np.array_equal(image(rd/'A0-direct.png'),image(rd/'A0-PFM.png'))
 delta=np.abs(image(rd/'A0-PFM.png').astype(int)-image(OLDPNG).astype(int));assert delta.max()<=2,'HOLD AgX route drift >2DN'
 exe=Path('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');lib=exe.parent.parent/'lib'
 pins={exe:'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c',lib/'libOpenImageDenoise.so.2.5.1':'8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79',lib/'libOpenImageDenoise_core.so.2.5.1':'34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e',lib/'libOpenImageDenoise_device_cpu.so.2.5.1':'9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11'}
 assert all(H(k)==v for k,v in pins.items())
 b=out/'B-filtered.pfm';assert not b.exists();cmd=[str(exe),'--device','cpu','--filter','RT','--hdr',str(rd/'beauty.pfm'),'--quality','high','--threads','1','--affinity','0','--type','float','--output',str(b)]
 t=time.monotonic()
 with (out/'oidn.log').open('xb')as f:rc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT).returncode
 assert rc==0 and q['PFMSHA']==H(rd/'beauty.pfm');z=readpfm(b)
 save(out/'filter-receipt.json',{'terminal':'PASS_FRAME144_OFFICIAL_BEAUTY_ONLY_FLOAT_OUTPUT_ONLY','command':cmd,'pins':{str(k):v for k,v in pins.items()},'inputSHA':q['PFMSHA'],'outputSHA':H(b),'range':[float(z.min()),float(z.max())],'seconds':time.monotonic()-t,'captureGateSHA':H(out/'capture-gate.json'),'routeReceiptSHA':H(rd/'receipt.json'),'historicalRouteMaxDN':int(delta.max()),'historicalRouteChangedPixels':int((delta>0).any(2).sum()),'noGuidesNoClamp':True})
elif mode=='final':
 g=load(out/'filter-receipt.json');d=load(dd/'receipt.json');assert g['terminal']=='PASS_FRAME144_OFFICIAL_BEAUTY_ONLY_FLOAT_OUTPUT_ONLY' and d['filterReceiptSHA']==H(out/'filter-receipt.json') and g['outputSHA']==H(out/'B-filtered.pfm')
 A,B,C=map(image,[rd/'A0-PFM.png',dd/'B-OIDN.png',dd/'A1-raw.png']);assert np.array_equal(A,C) and not np.array_equal(A,B)
 a,b=metrics(A),metrics(B);gates={};rows={}
 for k in FLAT:
  x=b['flat'][k]/a['flat'][k] if a['flat'][k]>0 else None;rows[k+'NoiseRatio']=x;gates[k+'Noise']=x is not None and x<=POLICY['noiseMADRatioMax']
 # Source-homogeneous, all prereg 9x9 flat centers qualified before capture.
 for k,rr in sp['flatGroups'].items():
  boxes=[x['bounds']for x in rr if x['eligible']];assert len(boxes)>=3
  ra=np.concatenate([residual(roi(luma(A),x)).ravel()for x in boxes]);rb=np.concatenate([residual(roi(luma(B),x)).ravel()for x in boxes])
  ma=float(np.median(np.abs(ra-np.median(ra))));mb=float(np.median(np.abs(rb-np.median(rb))));ratio=mb/ma if ma>0 else None
  rows[k+'SourcePooledNoise']={'n':len(boxes),'rawMAD':ma,'filteredMAD':mb,'ratio':ratio};gates[k+'SourcePooledNoise']=ratio is not None and ratio<=POLICY['noiseMADRatioMax']
 for k in MEAN:
  x=b['means'][k]['luma']-a['means'][k]['luma'];rgb=np.asarray(b['means'][k]['rgb'])-np.asarray(a['means'][k]['rgb']);rows[k+'Mean']={'deltaDN':x,'rgbDelta':rgb.tolist()};gates[k+'MeanClip']=abs(x)<=POLICY['meanDNMax'] and max(abs(rgb))<=POLICY['rgbChannelMeanDeltaMax'] and b['means'][k]['white']<=a['means'][k]['white']+POLICY['newWhiteFractionMax']
 for k in EDGE:
  x,y=a['edges'][k],b['edges'][k];ratio=y['peak']/x['peak'] if x['peak'] else None;shift=y['coord']-x['coord'];secondaryBound=max(abs(y['peak'])*POLICY['ghostSecondaryRatioMax'],x['secondary']+POLICY['ghostSecondaryIncreaseMaxDN']);rows[k]={'ratio':ratio,'shiftPx':shift,'secondary':y['secondary'],'secondaryBound':secondaryBound};gates[k+'Edge']=ratio is not None and ratio>=POLICY['edgeRatioMin'] and abs(shift)<=POLICY['edgeShiftMaxPx'];gates[k+'NoNewSecondaryEdge']=y['secondary']<=secondaryBound
 for name in ['contact','foregroundTone']:
  ratio=b[name]/a[name] if a[name]!=0 else None;bounds=POLICY['contactRatio'if name=='contact'else'foregroundToneRatio'];rows[name+'Ratio']=ratio;gates[name]=ratio is not None and bounds[0]<=ratio<=bounds[1] and (name!='contact' or a[name]>=POLICY['contactBaselineMinDN'])
 # Report old complete-criterion failures, never promote them; the
 # prospectively defined local noise/edge cohort excludes unobservable contacts.
 unsupported={'ContactSourceSupported':sp['contactSupported'] is True,'ForegroundToneSourceSupported':sp['foregroundToneSupported'] is True,'AllOriginalSixSourceEdgesSupported':sp['edgePass'] is True}
 unsupported['OldContactImageProxy']=gates.pop('contact')
 unsupported['OldForegroundToneImageProxy']=gates.pop('foregroundTone')
 rows['contactAndToneSourceScope']='original V3 whole criterion HOLD: physically unresolved, old mixed image proxies recorded but not local gate; source-specific tabletop control below'
 rows['oldCeilingLine']='same ceiling source both sides: fixed spatial tonal control retained, not geometric seam'
 aa=(A>=250).all(2);bb=(B>=250).all(2);gates['wholeClip']=bb.mean()<POLICY['wholeWhiteFractionMax'] and (bb&~aa).mean()<=POLICY['newWhiteFractionMax']
 la,lb=luma(A),luma(B);linearA=readpfm(rd/'beauty.pfm')[::-1].astype(np.float64);linearB=readpfm(out/'B-filtered.pfm')[::-1].astype(np.float64)
 for k,samples in old['actualLightingPreflight']['actualMasks'].items():
  delta=[];linearRaw=[];linearFiltered=[];newTargetClip=0
  for s in samples:
   if s['eligible']:
    x,y=s['pixelXY'];delta.append(float(np.median(lb[y-1:y+2,x-1:x+2])-np.median(la[y-1:y+2,x-1:x+2])));linearRaw.append(float(linearA[y-1:y+2,x-1:x+2].mean()));linearFiltered.append(float(linearB[y-1:y+2,x-1:x+2].mean()));newTargetClip+=int((bb[y-1:y+2,x-1:x+2]&~aa[y-1:y+2,x-1:x+2]).sum())
  assert delta
  med=float(np.median(delta));p95=float(np.percentile(np.abs(delta),95));rows[k+'SourceMask']={'n':len(delta),'medianDeltaDN':med,'p95AbsDeltaDN':p95};gates[k+'SourceMask']=abs(med)<=POLICY['sourceMaskMedianDeltaMaxDN'] and p95<=POLICY['sourceMaskP95AbsDeltaMaxDN']
  ratio=float(np.mean(linearFiltered)/np.mean(linearRaw))if np.mean(linearRaw)>0 else None;rows[k+'LinearControl']={'ratio':ratio,'newTargetClip':newTargetClip};gates[k+'LinearControl']=ratio is not None and .8<=ratio<=1.25 and newTargetClip==0
 # Separate fixed physical seam source-based group medians and tabletop
 # controls from the actual supplemental static proof, not postfilter pixels.
 seamGroups={}
 for item in supp['seams']:
  assert item['qualified'];p,q=item['anchor']['sampleAboveBelow'];key=item['anchor']['wall']['name'];da=float(la[q[1],q[0]]-la[p[1],p[0]]);db=float(lb[q[1],q[0]]-lb[p[1],p[0]]);seamGroups.setdefault(key,[]).append([da,db])
 for key,vals in {**seamGroups,'pooled':[v for vs in seamGroups.values()for v in vs]}.items():
  u,v=np.median(np.asarray(vals),axis=0);ratio=float(v/u)if u!=0 else None;rows[key+'PhysicalSeam']={'n':len(vals),'rawSigned':float(u),'filteredSigned':float(v),'ratio':ratio};gates[key+'PhysicalSeam']=ratio is not None and abs(u)>=pr['physicalSeamMinRawAbsDN'] and pr['physicalSeamSignedRatio'][0]<=ratio<=pr['physicalSeamSignedRatio'][1]
 for i,item in enumerate(supp['tabletop']):
  if not item['qualified']:continue
  box=item['actualPatch']['bounds'];u=float(roi(la,box).mean());v=float(roi(lb,box).mean());linear=float(roi(linearB,box).mean()/roi(linearA,box).mean())if roi(linearA,box).mean()>0 else None;rgb=(roi(B,box).astype(float).mean((0,1))-roi(A,box).astype(float).mean((0,1))).tolist()
  rows['sourceTabletop'+str(i)]={'bounds':box,'meanDeltaDN':v-u,'linearRatio':linear,'rgbDelta':rgb};gates['sourceTabletop'+str(i)]=abs(v-u)<=pr['tabletopSourceMeanDNMax'] and max(abs(z)for z in rgb)<=POLICY['rgbChannelMeanDeltaMax'] and linear is not None and .8<=linear<=1.25 and not roi(bb&~aa,box).any()
 # Re-use exact original pure lighting oracle, no threshold or geometry edits.
 source=Path('/tmp/cafe-frame144-light-reference/render-lighting-v2.py');assert H(source)=='f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811'
 tree=ast.parse(source.read_text());pure=[n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name in ('yint','clip','local_audit')]
 assert len(pure)==3
 scope={'statistics':statistics,'math':math,'THRESHOLDS':old['thresholds'],'W':W,'H':H0};exec(compile(ast.Module(body=pure,type_ignores=[]),str(source),'exec'),scope)
 orig=scope['local_audit'](image(OLD/'A0-original-frame144-rig.png').tobytes(),B.tobytes(),old['actualLightingPreflight']['actualMasks']);rows['originalLightingAgainstFilteredB']=orig;gates['OriginalLightingTenGates']=orig['allLocalPass'] and len(orig['gates'])==10
 result={'terminal':'PASS_FRAME144_LOCAL_NOISE_EDGE_ONLY_FULL_QUALITY_HOLD'if all(gates.values())else'HOLD_FRAME144_LOCAL_NOISE_EDGE_ONLY_STRICT','gates':gates,'priorWholeCriterion':unsupported,'fullQualityAdmission':False,'physicalContactAdmission':False,'fullV3HOLDUnchanged':True,'supplementHOLDUnchanged':True,'rows':rows,'A0':a,'B':b,'A0A1DecodedRGBExact':True,'sourceGeometryUnchanged':True,'scope':'prospective local one still noise/edge-only; all original lighting10, fixed tonal and eligible physical seam/tabletop source controls, physical contact and full quality remain HOLD; no temporal or renderer admission','rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False,'packageAdmission':False}
 save(out/'comparison-resume.json',result);print(json.dumps(result,indent=2,default=numpy_scalar));sys.exit(0 if all(gates.values())else 2)
else:raise ValueError(mode)
