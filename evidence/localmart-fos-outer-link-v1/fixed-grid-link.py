"""Read-only replay of a previously verified full-store B first-hit grid. 34 same outer props only.
No re-render or native/GLB changes. Existing full raw source represented by its exact historical
actual first-hit distances at the fixed camera grid; all 170 selected support witnesses previously
measured on the original imported full-store B are re-consumed, not retested/claimed anew.
"""
import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import sys,hashlib,json,collections
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent;S=Path('/tmp/localmart-fos-outer-module-v1')
sys.path.insert(0,str(S));from geometry import build
R=D/'restore/tmp/localmart-fos6-merch-inner-v1-B/receipt.json'; P=D/'restore/tmp/localmart-fos6-merch-inner-v1-B/LOCALMART-central-six-reference.png';I=D/'restore/tmp/localmart-fos6-merch-inner-v1-independent.json'
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
assert sha(R)=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f'
assert sha(P)=='392b4d051095739571f83c9c806f4569c9c2789efd3c53fd4c347fcc88770e01'
assert sha(I)=='189b9bf8dc0b4620071fd41b2d26284764c2fd2d0543b91646198d703461c2bf'
assert sha(S/'module-static.json')=='70cfa664fa0e8660dabc8c45344ebc61c6245e0c69d800586bebba4a7aa8086e'
assert sha(S/'geometry.py')=='c5065daaa26c56f09dfdf71f313394d0091f6b34e7d86fda09e9d24eccaa390f'
assert sha(S/'static-props-receipt.json')=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'
r=json.loads(R.read_bytes());g=r['merchScope'];p=json.loads((S/'module-static.json').read_bytes());pm=json.loads((S/'static-props-receipt.json').read_bytes())
assert g['sourceRawSha']=='e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d' and g['sourceNativeSha']=='7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'
assert g['sourceMeshSignatureBefore']==g['sourceMeshSignatureAfter'] and g['sourceMeshSignatureAfter']=='6c9564be504180d71548d8d98205df8c022788982b3cbbc3c8df50062eb6491c'
assert g['actualSelectedInnerInstances']==204 and g['outerOmittedExplicitly']==204 and g['actualCombinedTriangles']==103838 and r['import']['rawTriangles']==99710 and len(g['supportWitnesses'])==2040
assert len(g['grid4'])==14400 and sum(bool(q[4] and q[4].startswith('CG_ONLY_'))for q in g['grid4'])==2954
owner='fx-mart-gondola1-1';rt=pm['sourceRoots'][owner];m=np.asarray(rt['rootMatrixColumnMajor']).reshape(4,4).T;sc=rt['wrapperMatrixColumnMajor'][0];assert abs(sc-1)<1e-7
def world(v):
 a=np.asarray(v,float);u=np.column_stack((a[...,0]*sc,a[...,2]*sc,-a[...,1]*sc,np.ones(len(a))));b=u@m.T
 return b[:,[0,2,1]]*[1,-1,1]
prior={x['id']:x for x in pm['props']};old_proofs=collections.defaultdict(list)
for q in g['supportWitnesses']:old_proofs[q['propId']].append(q)
oldprops=np.asarray([q['actualBoundsM']for q in g['actualInstanceRows']]).reshape(-1,2,3)
tris=[];names=[];witnesses=[];boxes=[]
for q in p['matchedPriorStaticTemplateIDs']:
 a=q['template'];prop=prior[q['id']];assert prop['faceContext']=='outer' and prop['fixtureOwnerId']==owner and prop['template']==a and not any(x['id']==q['id']for x in g['actualInstanceRows'])
 vv,ff,mm=build(a['archetype'],pm['geometryTypes'][a['archetype']]['sizeMm']);local=np.asarray(vv)+np.asarray(a['centerLocalMm'])*.001;v=world(local);lo=v.min(0);hi=v.max(0)
 assert np.max(abs(np.r_[lo,hi]-prop['worldAabbM']))<1e-7
 assert not np.any(np.all(np.minimum(oldprops[:,1],hi)-np.maximum(oldprops[:,0],lo)>1e-7,axis=1)),q['id']
 boxes.append({'id':q['id'],'worldAabbM':[lo.tolist(),hi.tolist()]})
 h=old_proofs[q['id']];assert len(h)==5 and all(x['pass'] and x['actual']['owner']==owner and x['actual']['object'].split('.')[0]=='deck' for x in h)
 for w in q['support']:
  x=world([w['contactM']])[0]
  match=[v0 for v0 in h if np.max(abs(np.asarray(v0['worldContactM'])-x))<2e-6];assert len(match)==1
  assert np.max(abs(np.asarray(match[0]['actual']['pointM'])-x))<2e-6
  witnesses.append({'propId':q['id'],'newExactLocalBottomTransformedM':x.tolist(),'priorActualSourceDeckWitness':match[0]})
 tt=np.asarray([v[[f[0],f[i],f[i+1]]]for f in ff for i in range(1,len(f)-1)]);tris.extend(tt);names.extend([q['id']]*len(tt))
t=np.asarray(tris);names=np.asarray(names);assert len(t)==4968 and len(witnesses)==170
cam=r['cameraProof'][0];eye=np.asarray(cam['eyeWorldM']);aim=np.asarray(cam['aimWorldM']);F=aim-eye;F/=np.linalg.norm(F);R0=np.cross(F,[0,0,1]);R0/=np.linalg.norm(R0);U=R0@np.eye(3);U=np.cross(R0,F);assert cam['lensMm']==24 and r['profile']=={'resolution':[640,360],'samples':32}
mn=t.min(1);mx=t.max(1);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0]
bb=np.asarray([b['worldAabbM']for b in boxes]);lo=bb[:,0].min(0);hi=bb[:,1].max(0)
# exact new geometry projected at historical B camera. Distances in previous actual
# grid have 6 decimal places, so require strictly preceding by >=20um.
def ndc(v):
 v=np.asarray(v)-eye;z=v@F;return [float(v@R0/(z*(18/24))),float(v@U/(z*(18/24)*360/640))]
corners=np.asarray([[x,y,z]for x in [lo[0],hi[0]]for y in [lo[1],hi[1]]for z in [lo[2],hi[2]]])
proj=np.asarray([ndc(c) for c in corners]);low=proj.min(0);high=proj.max(0)
def ray(d):
 inv=np.divide(1,d,out=np.full(3,1e50),where=abs(d)>1e-14)
 aa=(mn-eye)*inv;bb=(mx-eye)*inv;n=np.maximum(np.minimum(aa,bb).max(1),0);f=np.minimum(np.maximum(aa,bb).min(1),100)
 ii=np.flatnonzero(f>=n-1e-8)
 if not len(ii):return None
 h=np.cross(np.broadcast_to(d,e2[ii].shape),e2[ii]);dd=np.einsum('ij,ij->i',e1[ii],h);ok=abs(dd)>1e-12;iv=np.divide(1.,dd,out=np.zeros_like(dd),where=ok)
 s=eye-t[ii,0];u=np.einsum('ij,ij->i',s,h)*iv;r=np.cross(s,e1[ii]);v=r@d*iv;dist=np.einsum('ij,ij->i',e2[ii],r)*iv
 ix=np.flatnonzero(ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>=0)&(dist<=100))
 if not len(ix):return None
 z=ix[dist[ix].argmin()];return names[ii[z]],float(dist[z])
rows=[];visible=collections.Counter();blocked=collections.Counter();nearest_gap=[]
for x,y,old_source,old_d,old_B,bdist in g['grid4']:
 assert x%4==2 and y%4==2
 u=(x+.5)*2/640-1;v=1-(y+.5)*2/360
 if not (low[0]-1e-6<=u<=high[0]+1e-6 and low[1]-1e-6<=v<=high[1]+1e-6):continue
 d=F+R0*u*(18/24)+U*v*(18/24)*360/640;d/=np.linalg.norm(d);candidate=ray(d)
 if not candidate:continue
 pid,di=candidate;gap=bdist-di if bdist is not None else None
 good=bdist is None or gap>=2e-5
 if good:visible[pid]+=1
 else:blocked[str(old_B)]+=1;nearest_gap.append(float(gap))
 rows.append({'pixel':[x,y],'candidatePropId':str(pid),'distanceM':di,'priorActualBOwner':old_B,'priorActualBDistanceM':bdist,'priorActualRawOwner':old_source,'priorActualRawDistanceM':old_d,'candidatePrecedesHistoricalB':bool(good),'gapToPriorActualBM':gap})
assert len(rows)>0
passvisibility=len(visible)>=6 and sum(visible.values())>=50
result={'terminal':'PASS_FOS6_ONE_OUTER_MODULE_FIXED_CAMERA_SOURCE_VISIBILITY_PREFLIGHT_ONLY' if passvisibility else 'HOLD_FOS6_ONE_OUTER_MODULE_FIXED_CAMERA_OCCLUDED_NO_RENDER',
 'scope':'Exact prior full-store private FOS6 B receipt first-hit grid of original source 99,710 triangles + inner204 layer 4,128 triangles; new local outer34 4,968 triangles only. New render/actual full scene not executed; no native mutation.',
 'sourceReceiptSHA':sha(R),'priorActualImageSHA':sha(P),'priorActualIndependentSHA':sha(I),'priorActualRawSHA':g['sourceRawSha'],'priorNativeSHA':g['sourceNativeSha'],
 'sourceImportedOwner':owner,'sourceRootWrapperScale':sc,'priorActualSourceMeshSignature':g['sourceMeshSignatureAfter'],'newOuterPropCount':34,
 'samePriorStaticIDs':True,'priorActuallyMeasuredWorldDeckWitnessesReused':len(witnesses),'actualFullSceneSupportNotRerun':True,'priorInnerPropAabbOverlapCount':0,
 'allExactWorldAabb':True,'originalPriorInner204Untouched':True,'newCandidateTriangles':4968,
 'camera':{'eyeWorldM':eye.tolist(),'aimWorldM':aim.tolist(),'lensMm':24,'resolution':[640,360],'combinedConservativeNDCBounds':[low.tolist(),high.tolist()]},
 'historicalGrid4Rows':14400,'newCandidateIntersectionSamplesIgnoringOcclusion':len(rows),'newFirstHitSamplesPrecedingPriorActualB':sum(visible.values()),'visibleNewExplicitPropCount':len(visible),'blockedNewSamplesByPriorActualBOwner':dict(blocked),'visibleNewSamplesByProp':dict(visible),
 'minimumCandidateMinusPriorActualDistanceM':float(-max(nearest_gap)) if nearest_gap else None,
 'predeclaredVisibilityGate':{'minimumVisibleProps':6,'minimumFirstHitSamples':50,'strictDepthMarginM':2e-5},'gridWitnesses':rows,'worldBoxes':boxes,
 'selectedPriorFullSceneDeckWitnesses':witnesses,'rawFullSceneGlbRestored':False,'newCamera':False,'actualRender':False,'wholeQualityAdmission':False,'physicalSupportAdmission':False,'nativeMutation':False,'stockOrPriceAdmission':False}
out=D/'fixed-grid-link.json';assert not out.exists();out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(result['terminal'],len(rows),len(visible),sum(visible.values()),blocked)
