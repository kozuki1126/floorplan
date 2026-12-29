"""Bounded exact-source ray screen, no Blender/render. Existing 1-1 E5C composition preserved."""
import pathlib,hashlib,json,numpy as np
P=pathlib.Path;N=P('/tmp/localmart-fos-next-outer-v1');L=P('/tmp/localmart-fos-outer-link-v1');R=L/'exact-raw-camera.py';s=R.read_text();s=s[:s.index('# Frozen 120 evenly spaced prior actual B grid checks')]
ns={'__file__':str(R)};exec(compile(s,'<frozen-e5c-source-parser>','exec'),ns);globals().update(ns);L=P('/tmp/localmart-fos-outer-link-v1')
baseline=data(np.concatenate((old[0],new[0])),list(old[1])+list(new[1]));assert len(baseline[0])==108806
actual=json.loads((L/'actual-E5C96/receipt.json').read_text());assert actual['terminal']=='CAPTURED_E5C_ACTUAL_PRIVATE_SOURCE_REFERENCE_ONLY_HUMAN_REVIEW_PENDING' and actual['newProps']==34
cam=actual['camera'];e,direction=camera(cam['eyeWorldM'],cam['aimWorldM'],cam['lensMm']);F=np.array(cam['aimWorldM'])-e;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F);tan=18/cam['lensMm'];tv=tan*9/16
def project(v):
 a=v-e;dep=a@F;assert dep.min()>0;return np.column_stack(((1+a@RR/(dep*tan))*320,(1-a@U/(dep*tv))*180))
owner='fx-mart-gondola1-2';items=[q for q in pm['props']if q['fixtureOwnerId']==owner and q['faceContext']=='outer'];assert len(items)==34 and not any(q['id'] in oldnames+newnames for q in items)
screen=[]
for q in items:
 t=q['template'];v,ff,mm=build(t['archetype'],pm['geometryTypes'][t['archetype']]['sizeMm']);w=world(owner,np.asarray(v)+np.asarray(t['centerLocalMm'])*.001);tri=np.array([w[[f[0],f[i],f[i+1]]]for f in ff for i in range(1,len(f)-1)])
 assert np.max(abs(np.r_[w.min(0),w.max(0)]-q['worldAabbM']))<2e-6
 p=project(w);bb=np.array([p.min(0),p.max(0)]);margin=float(min(bb[0,0],bb[0,1],640-bb[1,0],360-bb[1,1]));row={'id':q['id'],'tier':t['tierFLReferenceMm'],'row':t['row'],'slot':t['slot'],'archetype':t['archetype'],'palette':t['material'],'bboxPx':bb.tolist(),'edgeMarginPx':margin,'triangles':len(tri),'sampledCandidateVisible':0,'sampledBaselineHostOnly':0,'sampledOtherOwners':{},'witnesses':[]}
 if margin>=4 and t['tierFLReferenceMm'] in [650,1200]:
  C=data(tri,[q['id']]*len(tri))
  for y in np.linspace(bb[0,1]+1,bb[1,1]-1,5):
   for x in np.linspace(bb[0,0]+1,bb[1,0]-1,5):
    di=direction(x*2/640-1,1-y*2/360);h=hit(e,di,C)
    if h is None:continue
    b=hit(e,di,baseline)
    if b is None or h[1]<b[1]-1e-5:
     row['sampledCandidateVisible']+=1
     if b and b[0]==owner:row['sampledBaselineHostOnly']+=1
     else:row['sampledOtherOwners'][str(b[0]if b else None)]=row['sampledOtherOwners'].get(str(b[0]if b else None),0)+1
     row['witnesses'].append([float(x),float(y),b,h])
 screen.append(row)
print('clean visible candidates',[(x['tier'],x['row'],x['slot'],x['archetype'],x['sampledCandidateVisible'],x['sampledOtherOwners'],round(x['edgeMarginPx']))for x in screen if x['sampledCandidateVisible']])
# Choose grouped front-facing slots, retain open gaps; source sample must hit same bare host only and >=5 visible rays each.
chosen=[q for q in screen if q['row']==1 and q['sampledCandidateVisible']>=5 and not q['sampledOtherOwners'] and q['sampledBaselineHostOnly']==q['sampledCandidateVisible']]
# Limit to <=12 new props, prefer tier diversity; exact joint visibility later actual Blender gate.
chosen=sorted(chosen,key=lambda x:(x['tier'],x['slot']))[:12]
res={'terminal':'SOURCE_ONLY_E5C_ADJACENT_OUTER_PROPS_SCREEN','sourceRawSHA':actual['sourceOriginalRawSHA'],'sourceOriginalTriangles':99710,'currentInner204Triangles':4128,'currentOuter1_1_34Triangles':4968,'currentTotalTriangles':108806,'sourceE5CImageSHA':actual['imageSHA'],'sourceActualReceiptSHA':sha(L/'actual-E5C96/receipt.json'),'camera':cam,'selectedOwner':owner,'all34SourceTemplates':True,'sourceFixtureRegisteredPrivateReferenceOnly':True,'existingInner34AlreadyPresentOnOwner':True,'existingOuter1_2PropsActuallyPresent':0,'newSelected':chosen,'allCandidates':screen,'actualBlender':False,'actualRender':False,'nativeMutation':False,'physicalSupportAdmission':False,'stockContribution':0,'priceContribution':0}
(N/'source-screen.json').write_text(json.dumps(res,indent=2)+'\n');print('selected',[(x['tier'],x['slot'],x['archetype'],x['sampledCandidateVisible'])for x in chosen],len(chosen))
