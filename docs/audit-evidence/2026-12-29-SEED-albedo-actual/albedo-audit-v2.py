#!/usr/bin/env python3
"""A0/B/A1 display-signal audit for fixed SEED V1 CG-only albedo comparison."""
import pathlib,sys,json,hashlib,numpy as np
from PIL import Image
W=pathlib.Path(sys.argv[1]);arms={}
def sha(b):return hashlib.sha256(b).hexdigest()
def fileSha(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_text())
sourceSha='940028285960950a8e828e5e4ba37b63e3ad7fc7b7d53791643a3795c230dbf6'
patch=load(W/'B-raw/receipt.json')
assert patch['terminal']=='SEED180S_CABINET_ALBEDO_CG_ONLY_BYTE_PRESERVATION_PASS' and patch['candidateScriptSha256']=='75d5544cd9c0a12508765a123b2d84cd73772fb4c399177910eeb823df7b768a'
assert patch['sourceRawReceiptSha256']=='ced495255b9bf940db3737479074bc516cdd24ddf238991cf15733a65deed567'
assert len(patch['rows'])==3 and all(x['allBinChunkByteExact'] and x['allJsonExceptOneLiteralByteExact'] for x in patch['rows'])
near=next(x for x in patch['rows'] if x['lod']=='near');assert near['sourceSha256']==sourceSha
for arm in ('A0','B','A1'):
 folder=W/arm;r=load(folder/'receipt.json');m=load(folder/'source-masks.json')
 assert r['terminal']=='SEED_ALBEDO_ARM_TECHNICAL_ONLY' and r['arm']==arm and r['studioSha256']=='5ebaaf4a77bbfcfe9ef949457ee120d02794ee8caae152469b68d98f73189401'
 assert r['rawGlbSha256']==(near['derivedSha256'] if arm=='B' else sourceSha)
 assert r['inputReceiptSha256']==(fileSha(W/'B-raw/receipt.json') if arm=='B' else 'ced495255b9bf940db3737479074bc516cdd24ddf238991cf15733a65deed567')
 assert r['masksSha256']==fileSha(folder/'source-masks.json') and m['terminal']=='SEED_ALBEDO_SOURCE_MASKS_PASS'
 assert r['resolution']==[640,640] and r['samples']==48 and r['threads']==1 and r['denoise'] is False and r['seed']==17 and r['orthoScaleM']==2.55
 assert r['studioOnlyFloorZ']==-.001
 ims={}
 for rec in r['images']:
  f=folder/(rec['name']+'.png');assert rec['sha256']==fileSha(f) and rec['bytes']==f.stat().st_size
  with Image.open(f) as p:
   assert p.mode=='RGB' and p.size==(640,640);arr=np.array(p,dtype=np.uint8)
  ims[rec['name']]=arr
 assert set(ims)=={'front-oblique','high-oblique'}
 arms[arm]={'r':r,'m':m,'ims':ims}
for arm in ('B','A1'):
 assert arms[arm]['m']==arms['A0']['m'] # identical source ray masks
 assert arms[arm]['r']['sourceBoundsM']==arms['A0']['r']['sourceBoundsM']
 for a,b in zip(arms['A0']['r']['images'],arms[arm]['r']['images']):
  assert all(a[k]==b[k] for k in ('name','cameraM','targetM'))
gates=[];rows=[]
def check(name,ok,**v):gates.append({'id':name,'pass':bool(ok),**v})
def summarize(p):
 rgb=np.median(p,axis=(0,1));y=p@np.array([.2126,.7152,.0722]);med=float(np.median(y))
 return {'RGBMedian':rgb.tolist(),'YMedianDisplayDN':med,'YMadDisplayDN':float(np.median(np.abs(y-med))),'chromaRminusB':float(rgb[0]-rgb[2]),'pixelCount':int(p.shape[0]*p.shape[1])}
for v in arms['A0']['m']['views']:
 name=v['name'];A,B,C=[arms[k]['ims'][name] for k in ('A0','B','A1')]
 exact=bool(np.array_equal(A,C));diff=np.abs(A.astype(np.int16)-C.astype(np.int16))
 check(name+'/baseline whole decoded RGB exact',exact,changedPixels=int(np.count_nonzero(np.any(diff,axis=2))),maxDN=int(diff.max()))
 cls={k:[[],[]] for k in ['cabinet','box','ground']};siteRows=[]
 for p in v['sites']:
  assert p['eligible'] and not p['overlap'] and p['validPixels']==p['pixels']
  x,y=p['center'];r=p['radius'];a=A[y-r:y+r+1,x-r:x+r+1].astype(np.float64);b=B[y-r:y+r+1,x-r:x+r+1].astype(np.float64)
  sa,sb=summarize(a),summarize(b);k=p['class'];cls[k][0].append(sa['YMedianDisplayDN']);cls[k][1].append(sb['YMedianDisplayDN'])
  d=sb['YMedianDisplayDN']-sa['YMedianDisplayDN'];ch=sb['chromaRminusB']-sa['chromaRminusB'];mad=sb['YMadDisplayDN']-sa['YMadDisplayDN']
  clipA=np.any((a<=2)|(a>=253),axis=2);clipB=np.any((b<=2)|(b>=253),axis=2);newClips=int(np.count_nonzero(clipB&~clipA))
  sid=name+'/'+p['id'];check(sid+'/no new hard clip',newClips==0,count=newClips)
  if k=='cabinet':
   # Creative value change only; no maker albedo or color accuracy.
   R,G,BB=map(float,sb['RGBMedian'])
   check(sid+'/target Y decrease',-45<=d<=-5,deltaY=d)
   check(sid+'/warm channel order and chroma retained',R-G>=3 and G-BB>=3 and -15<=ch<=20,deltaChroma=ch)
   check(sid+'/local MAD not increased',mad<=3,deltaMAD=mad)
  else:
   delta=np.abs(np.array(sb['RGBMedian'])-np.array(sa['RGBMedian']))
   limit=5 if k=='box' else 3
   check(sid+'/non-target median RGB bound',bool(np.all(delta<=limit)),maxDeltaDN=float(delta.max()),limitDN=limit)
   check(sid+'/non-target MAD bound',mad<=3,deltaMAD=mad)
  siteRows.append({'id':p['id'],'class':k,'center':p['center'],'radius':r,'A0':sa,'B':sb,'deltaY':d,'deltaMAD':mad,'newClippedPixels':newClips})
 assert [len(cls[k][0]) for k in ('cabinet','box','ground')]==[6,6,2]
 med={k:[float(np.median(a)) for a in v] for k,v in cls.items()};delta=med['cabinet'][1]-med['cabinet'][0]
 check(name+'/aggregate cabinet Y reduction',-45<=delta<=-8,deltaY=delta)
 ca=med['box'][0]-med['cabinet'][0];cb=med['box'][1]-med['cabinet'][1]
 check(name+'/box-cabinet display contrast retained',cb>0 and cb>=ca-3,A0=ca,B=cb)
 rows.append({'view':name,'classMedianYDisplayDN':med,'sites':siteRows,'decodedRGBSha256':{k:sha(arms[k]['ims'][name].tobytes()) for k in arms}})
passAll=all(x['pass'] for x in gates)
print(json.dumps({'terminal':'SEED_ALBEDO_LOCAL_COLOR_CLASS_NUMERIC_GATES_PASS_ONLY' if passAll else 'SEED_ALBEDO_LOCAL_COLOR_CLASS_HOLD','passCount':sum(x['pass'] for x in gates),'gateCount':len(gates),'gates':gates,'views':rows,'sourceMasksExactAllArms':True,'woodGrainAdded':False,'textureAdded':False,'grainObjective':'no new texture; within-role luminance MAD merely display variation/noise, not wood grain or physical finish','physicalColorMeasured':False,'rendererAdmission':False,'wholeAppearanceAdmission':False,'placementAdmission':False},indent=2)+'\n')
sys.exit(0 if passAll else 2)
