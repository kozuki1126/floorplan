"""Independent exact raw source map / three-arm P0 oak phase diagnostic; no render."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(P/'render-prereg.json')=='cc068ee1c9d62ebbdcd3bbacd99920e4a1e35b673de2cbc460570d3a8aa378f4' and H(P/'candidate.py')=='d6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709'
Q=json.loads((P/'render-prereg.json').read_text());G=Q['fixedRenderedGates'];REF=Path('/tmp/cafe-p0-r1-high-frame0-actual');F=REF/'frame-000000'
assert H(REF/'receipt.json')==Q['historicalR1ReceiptSHA'] and H(F/'frame-receipt.json')==Q['historicalR1FrameReceiptSHA'] and H(F/'raw.png')==Q['historicalRawPNG'] and H(F/'raw.exr')==Q['historicalRawEXR'] and H(REF/'high-actual-angular-receipt.json')==Q['historicalHighRayReceiptSHA']
E=Path('/tmp/mugi-HD-RR3-prereg/compare.py');assert H(E)=='c1f0ac67343edbeb602507d06b113569a86438451dee9477596c91ae98d39917';sys.path.insert(0,str(E.parent))
from compare import exr,image,luma
mode=sys.argv[1];out=Path(sys.argv[2]);r=json.loads((out/'rowphase-receipt.json').read_text());m=json.loads((out/'source-mask.json').read_text());mask=np.frombuffer((out/'source-mask.bin').read_bytes(),'u1').reshape(360,640)
assert r['preregSHA']==H(P/'render-prereg.json') and r['candidateSHA']==H(P/'candidate.py') and r['historicalRawPNG']==Q['historicalRawPNG'] and r['historicalRawEXR']==Q['historicalRawEXR'] and r['sourceMaskSHA']==m['sourceMaskSHA']==H(out/'source-mask.bin') and m['terminal']=='PASS_ROWPHASE1_FIXED_SOURCE_RAYS' and all(m['gates'].values())
bits={name:(mask&bit)>0 for name,bit in [('target',1),('oldJoint',2),('newJoint',4),('oldNeighbor',8),('newNeighbor',16),('kitchen',32),('nonFloor',64),('sideBottom',128)]}
assert m['counts']=={k:int(v.sum())for k,v in bits.items()}
assert all(np.all(~bits[k]|bits['target'])for k in ('oldJoint','newJoint','oldNeighbor','newNeighbor')) and all(int(bits[k].sum())>=Q['fixedSourceRayBands']['minPixelsEachBand'] for k in ('oldJoint','newJoint','oldNeighbor','newNeighbor'))
assert not (bits['target']&bits['kitchen']).any() and not (bits['target']&bits['sideBottom']).any()
A=image(out/'A0.png');LA=exr(out/'A0.exr');z=r['arms'][0];assert z['arm']=='A0' and z['pngSHA']==H(out/'A0.png')and z['exrSHA']==H(out/'A0.exr')and z['nativeDigest']==Q['nativeFingerprint']
rgb=bool(np.array_equal(A,image(F/'raw.png')));lin=bool(np.array_equal(LA,exr(F/'raw.exr')))
if mode=='RGB0':
 d={'terminal':'PASS_ROWPHASE1_HISTORICAL_RAW_RGB0_LINEAR0'if rgb and lin else'HOLD_ROWPHASE1_HISTORICAL_RAW_MISMATCH','rgbExact':rgb,'linearExact':lin};(out/'A0-RGB-gate.json').write_text(json.dumps(d,indent=2)+'\n');sys.exit(0 if rgb and lin else 2)
assert rgb and lin and json.loads((out/'A0-RGB-gate.json').read_text())['terminal']=='PASS_ROWPHASE1_HISTORICAL_RAW_RGB0_LINEAR0'
assert mode=='final' and r['terminal']=='ROWPHASE1_ACTUAL_COMPARE_PENDING' and r['originalSourceRestoredExact'] and [x['arm']for x in r['arms']]==['A0','B','A1']
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png'))and x['exrSHA']==H(out/(k+'.exr'))and x['geometrySHA']==r['sourceShapeSHA']and x['sourceMaskSHA']==m['sourceMaskSHA']
assert r['arms'][0]['nativeDigest']==r['arms'][2]['nativeDigest']==Q['nativeFingerprint'] and r['arms'][1]['nativeDigest']!=Q['nativeFingerprint']
B=image(out/'B.png');LB=exr(out/'B.exr');C=image(out/'A1.png');LC=exr(out/'A1.exr');assert np.array_equal(A,C)and np.array_equal(LA,LC)
ev=r['candidateEvidence'];assert ev['object']=='Shell_Floor'and ev['material']=='Material_0'and ev['sourceShapeUVNormalSHA']==r['sourceShapeSHA'] and len(ev['oldThreeImageLinksReplacedOnly'])==3 and all(ev[k]for k in ('originalNodesExact','otherMaterialsExact','phaseTableRows55','worldTopAndFOHOnly','allSourceImagesByteExact','samePBRParameters','noSourceProjectChange'))
a,b=luma(A),luma(B);la,lb=luma(LA),luma(LB)
def contrast(v,k):return float(v[bits[k+'Neighbor']].mean()-v[bits[k+'Joint']].mean())
oa,ob,na,nb=contrast(a,'old'),contrast(b,'old'),contrast(a,'new'),contrast(b,'new')
metrics={'shortJoints':{'A0OldContrast':oa,'BOldContrast':ob,'A0NewContrast':na,'BNewContrast':nb,'oldReduction':oa-ob,'newGain':nb-na}};g={'oldSourceContrast':oa>=G['targetSeamSignedContrastMinDN'],'newCandidateContrast':nb>=G['targetSeamSignedContrastMinDN'],'oldJointRelocated':oa-ob>=G['oldSeamContrastReductionMinDN'],'newJointRelocated':nb-na>=G['newSeamContrastGainMinDN']}
def summary(sel):
 assert sel.sum()>0
 return {'pixels':int(sel.sum()),'meanDeltaDN':float(b[sel].mean()-a[sel].mean()),'linearMeanRatio':float(lb[sel].mean()/la[sel].mean()),'meanAbsDeltaDN':float(abs(b[sel]-a[sel]).mean())}
x=summary(bits['target']);metrics['targetFOH']=x;g['targetFloorMean']=abs(x['meanDeltaDN'])<=G['targetFloorMeanAbsMaxDN'] and G['targetFloorLinearMeanRatioMin']<=x['linearMeanRatio']<=G['targetFloorLinearMeanRatioMax']
h=json.loads((REF/'high-actual-angular-receipt.json').read_text());assert h['terminal']=='PASS_ACTUAL_DOUBLE_RASTER_1272_SOURCE_RAYS'
for role in ('checkout','wall'):
 sel=np.zeros((360,640),bool)
 for ar in h['anchors']:
  if ar['role']==role:
   for k in ar['rays']:x,y=k['xy'];sel[y,x]=True
 assert sel.sum()==400 and not (sel&bits['target']).any()
 x=summary(sel);metrics[role]=x;g[role]=abs(x['meanDeltaDN'])<=G['nonTargetAnchorMeanAbsMaxDN'] and G['nonTargetAnchorLinearMeanRatioMin']<=x['linearMeanRatio']<=G['nonTargetAnchorLinearMeanRatioMax']
for role in ('kitchen','sideBottom'):
 sel=bits[role]
 if sel.any():
  x=summary(sel);metrics[role]=x;g[role]=abs(x['meanDeltaDN'])<=G['nonTargetAnchorMeanAbsMaxDN'] and G['nonTargetAnchorLinearMeanRatioMin']<=x['linearMeanRatio']<=G['nonTargetAnchorLinearMeanRatioMax']
 else:metrics[role]={'visiblePixels':0,'scope':'preserved source graph gate only, no visual claim'}
for name,e in h['edges'].items():
 def cn(v):return float(np.mean([v[y,x]for x,y in e['inside']['highPixels']])-np.mean([v[y,x]for x,y in e['outside']['highPixels']]))
 x,y=cn(a),cn(b);ratio=y/x if abs(x)>=3 else None;metrics[name]={'A0SignedContrast':x,'BSignedContrast':y,'ratio':ratio};g[name]=ratio is not None and ratio>=G['edgeRatioMin']
metrics['wholeClip']=float((b>250).mean());g['wholeClip']=metrics['wholeClip']<G['wholeClipMax']
passed=all(g.values());result={'terminal':'PASS_ROWPHASE1_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if passed else'HOLD_ROWPHASE1_STRICT_VISUAL_GATES','gates':g,'metrics':metrics,'sourceRoleMaskExact':True,'A0A1HistoricalRawRGB0Linear0':True,'originalSourceRestoredExact':True,'scope':'FOH short joint relocation on existing oak source, not full grain/material realism, original source/previous quality HOLD remains; no product or installation claim.'}
(out/'comparison.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
