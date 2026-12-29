"""Curated multi-row packages only; exact original source + previous 204/34 props, targeted joint source rays."""
import pathlib,json,hashlib,numpy as np,collections
P=pathlib.Path;N=P('/tmp/localmart-fos-next-outer-v1');L=P('/tmp/localmart-fos-outer-link-v1');R=L/'exact-raw-camera.py';s=R.read_text();s=s[:s.index('# Frozen 120 evenly spaced prior actual B grid checks')];ns={'__file__':str(R)};exec(compile(s,'<frozen-e5c-source-parser>','exec'),ns);globals().update(ns);L=P('/tmp/localmart-fos-outer-link-v1')
baseline=data(np.concatenate((old[0],new[0])),list(old[1])+list(new[1]));assert len(baseline[0])==108806
x=json.loads((N/'source-screen.json').read_bytes());assert x['terminal']=='SOURCE_ONLY_E5C_ADJACENT_OUTER_PROPS_SCREEN'
cand=[q for q in x['allCandidates']if q['sampledCandidateVisible']>=5 and not q['sampledOtherOwners'] and q['sampledBaselineHostOnly']==q['sampledCandidateVisible']]
assert len(cand)==9
owner=x['selectedOwner'];props={q['id']:q for q in pm['props']if q['fixtureOwnerId']==owner and q['faceContext']=='outer'};oldModule={tuple([q['template']['tierFLReferenceMm'],q['template']['row'],q['template']['slot'],q['template']['archetype']]):q for q in module['matchedPriorStaticTemplateIDs']}
geo=[];labels=[];rows=[]
for q in cand:
 p=props[q['id']];t=p['template'];parent=oldModule[(t['tierFLReferenceMm'],t['row'],t['slot'],t['archetype'])];assert parent['template']==t
 v,ff,mm=build(t['archetype'],pm['geometryTypes'][t['archetype']]['sizeMm']);w=world(owner,np.asarray(v)+np.asarray(t['centerLocalMm'])*.001);tri=np.array([w[[f[0],f[i],f[i+1]]]for f in ff for i in range(1,len(f)-1)]);geo.extend(tri);labels.extend([q['id']]*len(tri))
 assert len(parent['support'])==5
 rows.append({'id':q['id'],'template':t,'worldAabbM':p['worldAabbM'],'sourceSupportLocalM':parent['support'],'triangles':len(tri),'sourceTemplateOwner':owner,'supportHypothesisOnly':True})
C=data(geo,labels);e,dir0=camera(x['camera']['eyeWorldM'],x['camera']['aimWorldM'],x['camera']['lensMm']);witnesses=[];count=collections.Counter()
for q in cand:
 for px,py,h0,ht in q['witnesses']:
  di=dir0(px*2/640-1,1-py*2/360);b=hit(e,di,baseline);h=hit(e,di,C);assert b and b[0]==owner and h and h[1]<b[1]-1e-5
  count[h[0]]+=1;witnesses.append({'pixel':[px,py],'baseline':[b[0],b[1]],'candidate':[h[0],h[1]]})
print('joint nine counts',dict(count));(N/'joint-nine-hold.json').write_text(json.dumps({'terminal':'HOLD_NINE_PACKAGES_SOURCE_JOINT_VISIBILITY','counts':dict(count),'requiredDistinct':9,'requiredMinSamples':5,'actualBlender':False},indent=2)+'\n');assert len(count)==9 and min(count.values())>=5
for i,q in enumerate(rows):
 a=np.array(q['worldAabbM']);assert all(np.any(np.minimum(a[3:],np.array(p['worldAabbM'])[3:])-np.maximum(a[:3],np.array(p['worldAabbM'])[:3])<=1e-8)for p in rows[:i])
res={'terminal':'PASS_SOURCE_ONLY_NINE_CURATED_ADJACENT_OUTER_PROPS','sourceScreenSHA':sha(N/'source-screen.json'),'sourceRawSHA':x['sourceRawSHA'],'sourceActualReceiptSHA':x['sourceActualReceiptSHA'],'camera':x['camera'],'selectedOwner':owner,'priorTotalTriangles':108806,'newProps':len(rows),'addedTriangles':len(geo),'totalTriangles':108806+len(geo),'sourceJointWitnessCount':len(witnesses),'sourceDistinctVisibleProps':len(count),'sourceJointVisibilityCounts':dict(count),'jointWitnesses':witnesses,'selected':rows,'noPositiveNewAabbOverlap':True,'sourceOnlyNoActualBlender':True,'actualRender':False,'nativeMutation':False,'registeredInventoryMutation':False,'physicalSupportAdmission':False,'stockContribution':0,'priceContribution':0}
(N/'joint-source.json').write_text(json.dumps(res,indent=2)+'\n');print(res['newProps'],res['addedTriangles'],res['sourceJointWitnessCount'],dict(count))
