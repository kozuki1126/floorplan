#!/usr/bin/env python3
"""Independent source/actual prop mask and decoded image audit. No visual/physical admission."""
import sys,pathlib,json,hashlib,collections,math
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def load(p):return json.loads(p.read_bytes())
out=P(sys.argv[1]);need(not out.exists(),'fresh independent audit')
planPath=P('/tmp/localmart-fos6-static-props-receipt.json');need(H(planPath.read_bytes())=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb','exact static source props')
pm=load(planPath);ids=set(pm['sourceRoots']);inner={p['id']:p for p in pm['props'] if p['faceContext']=='aisle-inner'};need(len(ids)==6 and len(inner)==204,'explicit half plan')
r={'terminal':'HOLD_LOCALMART_FOS6_INNER_SYNTHETIC_INDEPENDENT_AUDIT','sourcePlanSha':H(planPath.read_bytes()),'actualSourceRawSha':pm['sourceBRawSha'],'sourceNativeUnchanged':False,'stockAdmission':False,'physicalAdmission':False,'rendererAdmission':False,'wholeAppearanceAdmission':False,'geometryAdmittedScope':'actual source reference only'}
try:
 arms={};imgs={};rows={}
 for arm in ('A0','B','A1'):
  d=P('/tmp/localmart-fos6-merch-inner-v1-'+arm);rr=load(d/'receipt.json');m=rr['merchScope']
  need(rr['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING' and rr['driverSHA']=='59f7b2689c11e668acb5d89fa3b7b0c560a53c0688e2bbf9c19a407c91acadc5' and rr['planSHA']=='2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965','exact actual render source '+arm)
  need(m['terminal']=='FOS6_INNER_SYNTHETIC_SOURCE_GATE_PASS_ONLY' and m['arm']==arm and m['sourceRawSha']==pm['sourceBRawSha'] and m['sourceNativeSha']==pm['sourceNativeSha'] and m['staticPlanSha']==H(planPath.read_bytes()),'actual inner prop gate source')
  need(rr['profile']=={'resolution':[640,360],'samples':32} and rr['sourceGeometryUnchanged'] and rr['rendererAdmission'] is False and rr['qualityAdmission'] is False and rr['nativeAdmission'] is False,'prior fixed profile')
  imp=rr['import'];need(imp['rawTriangles']==imp['actualTriangles']==99710 and imp['rawLineSegments']==48 and len(imp['fixtures'])==33,'whole original source counts')
  need(all(next(q for q in imp['fixtures'] if q['id']==i)['actualTriangleCount']==492 for i in ids),'six original full geometry')
  ac=rr['actorScope'];need(ac['nativeOFFFixtures']==12 and ac['originalExternalLights']==3 and len(ac['sourceLinkedAnalyticActorsON'])==12 and ac['sourceWitnesses']==36 and ac['all18TargetWitnesses'] and len(ac['maskGrid'])==117,'all original actual actor/source witnesses')
  need(ac['explicitSyntheticPropLayer']==(arm=='B') and ac['noHiddenFillStockOrOtherGeometry']==(arm!='B'),'explicit new layer only')
  need(m['sourceMeshSignatureBefore']==m['sourceMeshSignatureAfter'] and m['originalAll408IllustrationPlanRetained'] and m['outerOmittedExplicitly']==204 and m['notStockOrSKU'] and m['nativeMutation'] is False and m['physicalSupportAdmission'] is False,'source mesh signature and creative scope')
  support=m['supportWitnesses'];need(len(support)==2040 and len({x['propId'] for x in support})==408 and all(x['pass'] and x['actual']['owner']==x['owner'] and x['actual']['object'].split('.')[0]=='deck' and abs(x['actual']['distanceM']-.001)<=2e-5 and math.dist(x['worldContactM'],x['actual']['pointM'])<=2e-5 for x in support),'all actual source support rays')
  need(all(n==5 for n in collections.Counter(x['propId'] for x in support).values()),'five support rays each')
  want=inner if arm=='B' else {};ins={x['id']:x for x in m['actualInstanceRows']};need(set(ins)==set(want) and len(ins)==m['actualSelectedInnerInstances'],'actual instances scope exact')
  need(all(x['owner']==inner[k]['fixtureOwnerId'] and x['tier']==inner[k]['template']['tierFLReferenceMm'] and max(abs(a-b)for a,b in zip(x['actualBoundsM'],inner[k]['worldAabbM']))<=2e-5 and x['actualTriangleCount']<=pm['geometryTypes'][inner[k]['template']['archetype']]['triBudget']for k,x in ins.items()),'exact actual generated bbox/owner/triangles')
  need(m['actualTriangleCount']==sum(x['actualTriangleCount']for x in ins.values())<=4416 and m['actualCombinedTriangles']==99710+m['actualTriangleCount'] and m['additionalSharedMaterials']<=4 and m['sharedMeshDatablocks']<=20 and m['textureCount']==0,'bounded prop geometry')
  need(not m['unexpectedOverlapPairs'] and all(x is None for x in m['combinedNear5']) and len(m['combinedNear5'])==5,'actual source collision/near gate')
  need(len(m['sourceMask117'])==117 and len(m['visibility18'])==18 and len(m['grid4'])==14400,'complete fixed masks')
  need(len(rr['frames'])==1,'one actual frame')
  f=d/rr['frames'][0]['file'];need(H(f.read_bytes())==rr['frames'][0]['sha256'],'image file exact')
  with Image.open(f) as im:
   need(im.mode=='RGB' and im.size==(640,360),'native decoded format');imgs[arm]=np.array(im,dtype=np.uint8)
  arms[arm]=rr;rows[arm]={'receiptSHA':H((d/'receipt.json').read_bytes()),'pngSHA':H(f.read_bytes()),'decodedSHA':H(imgs[arm].tobytes()),'actualInnerPropCount':len(ins),'supportWitnesses':len(support),'actualTriangles':m['actualCombinedTriangles'],'sourceMeshSignature':m['sourceMeshSignatureBefore'],'newPropHitsByOwner':m['grid4PropHitsByOwner'],'group18Hits':m['group18Hits']}
 A,B,C=[arms[k]for k in ('A0','B','A1')];ma,mb,mc=[q['merchScope']for q in (A,B,C)]
 need(A['import']==B['import']==C['import'] and A['lighting']==B['lighting']==C['lighting'] and A['cameraProof']==B['cameraProof']==C['cameraProof'],'same immutable source import/camera/light exact')
 need(A['actorScope']['sourceLinkedAnalyticActorsON']==B['actorScope']['sourceLinkedAnalyticActorsON']==C['actorScope']['sourceLinkedAnalyticActorsON'],'same 12 CG actors+3 original lights exact')
 need(ma['sourceMeshSignatureBefore']==mb['sourceMeshSignatureBefore']==mc['sourceMeshSignatureBefore'] and ma['supportWitnesses']==mb['supportWitnesses']==mc['supportWitnesses'],'all source meshes/support rays exact all arms')
 need(ma['grid4']==mc['grid4'] and ma['sourceMask117']==mc['sourceMask117'] and ma['visibility18']==mc['visibility18'],'strict baseline source mask rollback')
 # Recompute original/combined classification for every sampled ray from actual receipt.
 coordinates=[(x,y)for y in range(2,360,4)for x in range(2,640,4)]
 coverage=collections.Counter();target=[];unchangedNonFos=[];unchangedFos=[];occludedOriginal=collections.Counter()
 for (x,y),a,b,c in zip(coordinates,ma['grid4'],mb['grid4'],mc['grid4']):
  need(a[:4]==b[:4]==c[:4] and a[:2]==[x,y] and a[4:]==a[2:4] and c[4:]==c[2:4],'all baseline source samples same actual owner/distance')
  old,oldDist,new,newDist=b[2:]
  if new in inner:
   need(oldDist is None or newDist<=oldDist+2e-5,'new explicit prop ray must precede source')
   own=inner[new]['fixtureOwnerId'];coverage[own]+=1;target.append((x,y,own));occludedOriginal[str(old)]+=1
  else:
   need(new==old and (oldDist is None and newDist is None or abs(newDist-oldDist)<=2e-5),'unchanged non-prop first hit')
   (unchangedFos if old in ids else unchangedNonFos).append((x,y))
 need(dict(coverage)==mb['grid4PropHitsByOwner'] and sum(coverage.values())>=288 and all(coverage[i]>=10 for i in ids),'actual fixed sampled new prop coverage')
 good=[];exact=0
 for src,v in zip(pm['visibilityProbeRoster'],mb['visibility18']):
  need(src==v['requested'],'fixed target roster exact')
  h=(v['actual']or{}).get('owner');hit=inner.get(h);g=bool(hit and hit['fixtureOwnerId']==src['owner'] and hit['template']['tierFLReferenceMm']==src['tierFLReferenceMm'])
  need(g==v['sameOwnerTierPropFirstHit'] and (h==src['id'])==v['exactPropFirstHit'],'independent actual group classification')
  if g:good.append(src)
  exact+=int(h==src['id'])
 own=collections.Counter(x['owner']for x in good);tier=collections.Counter(x['tierFLReferenceMm']for x in good)
 need(len(good)>=12 and all(own[k]>=1 for k in ids) and all(tier[t]>=3 for t in (100,650,1200)),'explicit sampled owner-tier visibility')
 for a,b,c in zip(ma['sourceMask117'],mb['sourceMask117'],mc['sourceMask117']):
  need(a['ndc']==b['ndc']==c['ndc'] and a['source']==b['source']==c['source'],'complete original117 actual source witness')
  h=b['withCG'];p=(h or {}).get('owner');need(b['newExplicitPropHit']==(p in inner),'explicit new117 prop hits only')
 # Numeric display-signal only, exactly fixed ray-grid pixels, not a full
 # image pixel segmentation or proof of merchandise appearance.
 ia,ib,ic=[imgs[k]for k in ('A0','B','A1')]
 rollback=np.array_equal(ia,ic);diff=np.abs(ib.astype(np.int16)-ia.astype(np.int16))
 def vals(seq):return np.asarray([diff[y,x]for x,y in seq],dtype=float)
 tt=vals([(x,y)for x,y,o in target]);cc=vals(unchangedNonFos);ff=vals(unchangedFos)
 need(len(tt)==sum(coverage.values()) and len(cc)>0 and len(ff)>0,'nonempty fixed roles')
 tm=tt.max(axis=1);cm=cc.max(axis=1);fm=ff.max(axis=1)
 per={k:float(np.median([np.mean(diff[y,x])for x,y,o in target if o==k]))for k in sorted(ids)}
 gates={'baselineWholeDecodedRGBExact':bool(rollback),'targetMedianMaxChannelDeltaAtLeast12':float(np.median(tm))>=12,'targetAtLeast60PercentMaxDelta8':float(np.mean(tm>=8))>=.60,'everyOwnerMedianMeanRGBDeltaAtLeast10':all(v>=10 for v in per.values()),'unchangedNonFosMedianMaxChannelAtMost5':float(np.median(cm))<=5,'unchangedNonFosP90MaxChannelAtMost18':float(np.percentile(cm,90))<=18}
 r.update(arms=rows,sourceNativeUnchanged=True,sourceMeshSignatureExactAllArms=True,all15LightsExact=True,all2040SupportActualEachArm=True,sourceGrid4ExactAllArms=True,original117ExactAllArms=True,newPropSampleHits=len(target),newPropHitsByOwner=dict(coverage),occludedOriginalOwners=occludedOriginal,groupVisibility18=len(good),exactPropFirstHit18=exact,visibilityByOwner=own,visibilityByTier=tier,unchangedNonFosSamples=len(cc),unchangedFosSamples=len(ff),wholeBaselineChangedPixels=int(np.count_nonzero(np.any(ia!=ic,axis=2))),wholeBChangedPixels=int(np.count_nonzero(np.any(ia!=ib,axis=2))),targetMedianMaxChannelDeltaDN=float(np.median(tm)),targetShareMaxDelta8=float(np.mean(tm>=8)),perOwnerMedianMeanRGBDeltaDN=per,unchangedNonFosMedianMaxChannelDeltaDN=float(np.median(cm)),unchangedNonFosP90MaxChannelDeltaDN=float(np.percentile(cm,90)),exposedFosMedianMaxChannelDeltaDN=float(np.median(fm)),opticalGates=gates)
 if all(gates.values()):r['terminal']='LOCALMART_FOS6_INNER_SYNTHETIC_CG_LOCAL_SIGNAL_PASS_HUMAN_REVIEW_PENDING'
except Exception as exc:r['error']=str(exc)
out.write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n');print(r['terminal'])
raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
