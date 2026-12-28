"""Independent actual raw audit, fixed prior source bands and 19 boards; no rendering."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
G=Path('/tmp/mugi-HD-RR3-prereg/compare.py');assert H(G)=='c1f0ac67343edbeb602507d06b113569a86438451dee9477596c91ae98d39917';sys.path.insert(0,str(G.parent))
from compare import image,exr,luma
q=json.loads((P/'plan.json').read_text());g=q['fixedActualOpticalGates'];ref=Path('/tmp/cafe-oak-FOH-ROWPHASE1-actual');mode=sys.argv[1];o=Path(sys.argv[2]);r=json.loads((o/'figure-receipt.json').read_text());prior=json.loads((ref/'rowphase-receipt.json').read_text())
assert H(ref/'rowphase-receipt.json')==q['priorRowphaseReceiptSHA'] and H(ref/'B.png')==q['priorRawBPNG'] and H(ref/'B.exr')==q['priorRawBEXR'] and r['planSHA']==H(P/'plan.json') and r['sourceShapeSHA']==prior['sourceShapeSHA'] and r['priorRowphaseControlDigest']==prior['arms'][1]['nativeDigest']
assert H(o/'source-mask.bin')==q['priorSourceMaskSHA']==r['sourceMaskSHA'] and H(o/'figure-masks.npz')==r['figureMasksSHA']
m=np.frombuffer((o/'source-mask.bin').read_bytes(),'u1').reshape(360,640);bands={k:(m&v)>0 for k,v in [('target',1),('oldJoint',2),('newJoint',4),('oldNeighbor',8),('newNeighbor',16),('kitchen',32),('sideBottom',128)]}
masks=np.load(o/'figure-masks.npz',allow_pickle=False);spec=q['fixedSourceAdmission']['actualContextBrightDarkMasks'];assert len(masks.files)==40
def mask(k,sha,n):
 z=masks[k];assert z.shape==(360,640) and z.dtype==np.uint8 and set(np.unique(z))<={0,1} and hashlib.sha256(z.tobytes()).hexdigest()==sha and int(z.sum())==n
 t=z.astype(bool);assert np.all(~t|bands['target']);return t
bright=mask('bright',spec['brightMaskSHA'],spec['brightPixels']);dark=mask('dark',spec['darkMaskSHA'],spec['darkPixels']);assert not (bright&dark).any()
pairs=[]
for i,z in enumerate(spec['withinBoardGroups']):
 hi=mask(f'{i}-high',z['highMaskSHA'],z['highPixels']);lo=mask(f'{i}-low',z['lowMaskSHA'],z['lowPixels']);assert not (hi&lo).any();pairs.append((hi,lo))
for z in r['arms']:
 k=z['arm'];assert H(o/(k+'.png'))==z['pngSHA'] and H(o/(k+'.exr'))==z['exrSHA'] and z['geometrySHA']==r['sourceShapeSHA']
A=image(o/'A0.png');LA=exr(o/'A0.exr');rgb=np.array_equal(A,image(ref/'B.png'));lin=np.array_equal(LA,exr(ref/'B.exr'))
assert r['arms'][0]['nativeDigest']==r['priorRowphaseControlDigest']
if mode=='RGB0':
 d={'terminal':'PASS_FIGURE1_HISTORICAL_ROWPHASE_B_RGB0_LINEAR0'if rgb and lin else'HOLD_FIGURE1_HISTORICAL_RAW_MISMATCH','rgbExact':bool(rgb),'linearExact':bool(lin)};(o/'A0-RGB-gate.json').write_text(json.dumps(d,indent=2)+'\n');sys.exit(0 if rgb and lin else 2)
assert mode=='final' and rgb and lin and r['terminal']=='FIGURE1_ACTUAL_COMPARE_PENDING' and r['originalSourceRestoredExact'] and [z['arm']for z in r['arms']]==['A0','B','A1']
assert r['arms'][0]['nativeDigest']==r['arms'][2]['nativeDigest']!=r['arms'][1]['nativeDigest']
B=image(o/'B.png');LB=exr(o/'B.exr');assert np.array_equal(A,image(o/'A1.png')) and np.array_equal(LA,exr(o/'A1.exr'))
ev=r['candidateEvidence'];assert ev['atlasFloatRGBA_SHA']=='a8ed93b612761e067a9c6992f3b216b359baa636dced41069ef132db9b971854' and ev['oneRemovedLink']==['Mix','Result','Principled BSDF','Base Color'] and all(ev[k]for k in ('atlasReadbackExact','sourceImagesByteExact','otherMaterialsExact','originalNodesExact','sameGeometryUVNormal','FOHExistingGateOnly'))
a,b=luma(A),luma(B);la,lb=luma(LA),luma(LB);d=b-a
bm,dm=float(d[bright].mean()),float(d[dark].mean());values=[float(d[hi].mean()-d[lo].mean()) for hi,lo in pairs];n=sum(x>=g['withinBoardHighMinusLowDeltaMinDN'] for x in values)
M={'brightDeltaDN':bm,'darkDeltaDN':dm,'brightDarkGapDN':bm-dm,'withinBoardHighMinusLowDN':values,'withinBoardPassCount':n}
checks={'brightBand':bm>=g['brightBandMeanChangeMinDN'],'darkBand':dm<=g['darkBandMeanChangeMaxDN'],'brightDarkGap':bm-dm>=g['brightDarkGapMinDN'],'withinBoard':n>=g['withinBoardGroupsPassingMinCount']}
def summary(sel):
 assert sel.any()
 return {'pixels':int(sel.sum()),'meanDeltaDN':float(d[sel].mean()),'linearMeanRatio':float(lb[sel].mean()/la[sel].mean())}
v=summary(bands['target']);M['target']=v;checks['targetMean']=abs(v['meanDeltaDN'])<=g['overallTargetMeanAbsMaxDN'] and g['overallTargetLinearMeanRatioMin']<=v['linearMeanRatio']<=g['overallTargetLinearMeanRatioMax']
def contrast(v,k):return float(v[bands[k+'Neighbor']].mean()-v[bands[k+'Joint']].mean())
oa,ob,na,nb=contrast(a,'old'),contrast(b,'old'),contrast(a,'new'),contrast(b,'new');M['joints']={'A0Old':oa,'BOld':ob,'A0New':na,'BNew':nb,'newRatio':nb/na}
checks['newJoint']=nb>=g['shortJointNewContrastMinDN'] and nb/na>=g['shortJointNewContrastRatioMin'];checks['oldJoint']=ob<=g['shortJointOldContrastMaxDN']
h=Path('/tmp/cafe-p0-r1-high-frame0-actual/high-actual-angular-receipt.json');assert H(h)=='26add192c0f1baf3dec82cb133a24b613e26a63086eba61b369cc3ee6b7aa6cc';h=json.loads(h.read_text())
controls={'kitchen':bands['kitchen']}
if bands['sideBottom'].any():controls['sideBottom']=bands['sideBottom']
else:M['sideBottom']={'visiblePixels':0,'sourceGraphExact':True}
for role in ('checkout','wall'):
 sel=np.zeros((360,640),bool)
 for ar in h['anchors']:
  if ar['role']==role:
   for k in ar['rays']:x,y=k['xy'];sel[y,x]=True
 assert sel.sum()==400 and not (sel&bands['target']).any();controls[role]=sel
for k,sel in controls.items():
 v=summary(sel);M[k]=v;checks[k]=abs(v['meanDeltaDN'])<=g['nonTargetRoomMeanAbsMaxDN'] and g['nonTargetRoomLinearMeanRatioMin']<=v['linearMeanRatio']<=g['nonTargetRoomLinearMeanRatioMax']
for k,e in h['edges'].items():
 def cn(v):return float(np.mean([v[y,x]for x,y in e['inside']['highPixels']])-np.mean([v[y,x]for x,y in e['outside']['highPixels']]))
 x,y=cn(a),cn(b);ratio=y/x if abs(x)>=3 else None;M[k]={'oldContrast':x,'newContrast':y,'ratio':ratio};checks[k]=ratio is not None and ratio>=g['edgeRatioMin']
M['wholeClip']=float((b>250).mean());checks['wholeClip']=M['wholeClip']<g['wholeClipMax']
passed=all(checks.values());res={'terminal':'PASS_FIGURE1_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if passed else'HOLD_FIGURE1_STRICT_VISUAL_GATES','gates':checks,'metrics':M,'A0A1HistoricalRGB0Linear0':True,'sourceMasksExact':True,'originalSourceRestoredExact':True,'scope':'old ROWPHASE trial rig only; re-evaluation under authored CEIL1/XFX required before aesthetic selection. Whole visual HOLD persists; no app adoption.'}
(o/'comparison.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if passed else 2)
