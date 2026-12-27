import pathlib,json,hashlib,collections,sys
from PIL import Image
import numpy as np
R=pathlib.Path('/tmp/ex1-door-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
early='--early' in sys.argv;arms=('A0','B') if early else ('A0','B','A1')
receipts={a:json.load(open(R/a/'D1-receipt.json'))for a in arms}
assert all(v['terminal']=='EX1_D1_ACTUAL_OPTIONAL_REFERENCE_ARM' and v['D1Arm']==a and v['sourceUnchanged'] and v['contextUnchanged'] for a,v in receipts.items())
assert receipts['A0']['glbSHA']=='a89389071afaa82d8d001cfa6bedb8894a7b6e1769f68dff9fb9d9d0e098d9ef'and receipts['B']['glbSHA']=='ff2fd8beaec005ddc6243b34567d5a59b9338fd131f4450546e3538d928a581f'
assert len({v['entryMaskSHA']for v in receipts.values()})==1
if not early:assert receipts['A0']['ownerCanonicalSHA']==receipts['A1']['ownerCanonicalSHA'] and receipts['A0']['glbSHA']==receipts['A1']['glbSHA']
assert len({v['contextFingerprint']for v in receipts.values()})==1 and all(v['renderSettings']==receipts['A0']['renderSettings'] and v['camera']==receipts['A0']['camera'] for v in receipts.values())
images={}
for a,v in receipts.items():
 p=R/a/'frame-EX1.png';assert H(p)==v['frame']['sha256'];images[a]=np.asarray(Image.open(p).convert('RGB'));assert images[a].shape==(540,960,3)
prior=pathlib.Path('/tmp/ex1-s2-actual/B-still/frame-EX1.png');assert H(prior)=='4b2c1c69016b79809209cd9f4ebcec5882961122eb5ce9dc010caab2c2aef011'
checks={'historicS2DecodedRGBExact':bool(np.array_equal(images['A0'],np.asarray(Image.open(prior).convert('RGB'))))}
if not early:checks['A0A1DecodedRGBExact']=bool(np.array_equal(images['A0'],images['A1']))
ep=R/'A0/D1-entry-mask.json';assert H(ep)==receipts['A0']['entryMaskSHA'];m=json.load(open(ep));leaf={(x,y):name for x,y,name,d,l in m['entry']if l};trim=[(x,y)for x,y,name,d,l in m['entry']if not l];behind={(x,y):name for x,y,name,d in m['behindOracleOnly']};assert len(leaf)==len(behind)==1200 and len(trim)==114
pre=json.load(open(R/'A0/preflight.json'));window=[(x,y)for role in ('left-window','right-window')for x,y,d in pre['sourceFirstHitMasks'][role]]
assert len(window)>=64
inside_edges=[];inside_same=[]
for (x,y),owner in leaf.items():
 for q in [(x+4,y),(x,y+4)]:
  if leaf.get(q)==owner:
   (inside_edges if behind[x,y]!=behind[q] else inside_same).append(((x,y),q))
assert len(inside_edges)>=64 and len(inside_same)>=64
Y={a:im.astype(float)@np.array([.2126,.7152,.0722])for a,im in images.items()}
def vals(v,points):return np.array([v[y,x]for x,y in points])
def grads(v,pairs):return np.array([abs(v[y,x]-v[Y,X])for (x,y),(X,Y)in pairs])
a=vals(Y['A0'],leaf);b=vals(Y['B'],leaf);delta=np.abs(b-a)
ea=grads(Y['A0'],inside_edges);eb=grads(Y['B'],inside_edges);sa=grads(Y['A0'],inside_same);sb=grads(Y['B'],inside_same)
md=lambda x:float(np.median(x))
# Presentation goals, not calibrated optical or evidence of individual source object transmission.
checks.update({'leafMedianAbsDeltaAtLeast8DN':md(delta)>=8,'leafHalfPixelsAtLeast8DN':float(np.mean(delta>=8))>=.5,'behindBoundaryCandidateMedianGain2DN':md(eb)-md(ea)>=2,'behindBoundaryCandidateMedianRatio1p15':md(eb)>=1.15*md(ea),'leafClipNoIncrease':float(np.mean(b>250))<=float(np.mean(a>250)),'trimMedianAbsDeltaAtMost3DN':md(abs(vals(Y['B'],trim)-vals(Y['A0'],trim)))<=3,'windowMedianAbsDeltaAtMost3DN':md(abs(vals(Y['B'],window)-vals(Y['A0'],window)))<=3})
j={'terminal':('PASS_D1_B_METRICS_A1_PENDING' if early else 'PASS_D1_LOCAL_OPTICAL_VISUAL_DIAGNOSTIC_PENDING_HUMAN_REVIEW') if all(checks.values())else'HOLD_D1_LOCAL_OPTICAL_DIAGNOSTIC','checks':checks,'scope':'behind ray oracle is geometry only, gradient changes do not identify actual refracted source object; no physical glass or source design selection','leafN':len(leaf),'trimN':len(trim),'windowN':len(window),'behindBoundaryPairs':len(inside_edges),'behindSameOwnerPairs':len(inside_same),'leafMedianAbsDelta':md(delta),'leafChanged8Fraction':float(np.mean(delta>=8)),'leafMedianYBeforeAfter':[md(a),md(b)],'leafClipBeforeAfter':[float(np.mean(a>250)),float(np.mean(b>250))],'boundaryMedianGradBeforeAfter':[md(ea),md(eb)],'sameOwnerMedianGradBeforeAfter':[md(sa),md(sb)],'trimMedianAbsDelta':md(abs(vals(Y['B'],trim)-vals(Y['A0'],trim))),'windowMedianAbsDelta':md(abs(vals(Y['B'],window)-vals(Y['A0'],window)))}
(R/('comparison-B-before-A1.json' if early else 'comparison.json')).write_text(json.dumps(j,indent=2)+'\n');print(json.dumps(j,indent=2));assert all(checks.values()),j
