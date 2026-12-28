#!/usr/bin/env python3
"""Private LOCAL MART FOS wall pair variant exact source transforms; no edit to saved original."""
import json,hashlib,copy,ast,struct,collections
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'pin '+str(p));return b
A=P('/tmp/localmart-xfx12-industry-1255.floorplan.json');raw=exact(A,'29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7');doc=json.loads(raw)
pack=lambda d:(json.dumps(d,ensure_ascii=False,sort_keys=True,indent=2)+'\n').encode();need(pack(doc)==raw,'exact original JSON serializer')
W=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');P0=W/'src/assets/builtin/rakudana-fos-900-470-1500-single-2shelf-v0.1.2-near.glb';glb=exact(P0,'4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb');need(len(glb)==35560,'exact registered Near')
reg=(W/'src/lib/verifiedImportRegistry.ts').read_text();catalog=(W/'src/data/fixtureAssets.ts').read_text();built=(W/'src/lib/builtinAssets.ts').read_text();need("const fosSingle = { presetId: 'rakudana-fos-900-470-1500-single-2shelf', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 900, depth: 470, height: 1500 }), placementMode: 'floor' as const };" in reg and "byteLength: 35560, sha256: '4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb'"in reg and "record('rakudana-fos-900-470-1500-single-2shelf','near','FOS片面2段棚（組込・参考姿勢）',fosSingleNearUrl,'0.1.2')"in built and "'rakudana-fos-900-470-1500-single-2shelf': { shapeKey: 'gondola-single-two-shelves', placementMode: 'floor' }"in catalog,'exact current registry/source identity')
g=exact('/tmp/render_industry_source_stills_hibiki.py','7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8');ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5);exec(compile(ast.Module(body=[x for x in ast.parse(g.decode()).body if isinstance(x,ast.FunctionDef)and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'raw','exec'),ctx)
j,n,t,l,pts=ctx['glb_raw'](glb);need(len(t)==572 and np.max(np.abs(np.array(ctx['bounds'](pts))-np.array([[-.45,-.235,0],[.45,.235,1.5]])))<2e-5,'exact standalone near actual')
sourceShelf=[]
for z,W0,D0 in ((.100,.880,.410),(.650,.875,.360),(1.2,.875,.360)):
 tr=t[np.max(abs(t[:,:,2]-z),axis=1)<2e-5];need(len(tr)==2,'actual shelf top pair');a,b=np.array(ctx['bounds'](tr.reshape(-1,3)));need(abs((b-a)[0]-W0)<2e-5 and abs((b-a)[1]-D0)<2e-5,'source shelf topology dimensions exact');sourceShelf.append({'FLm':z,'localM':[a.tolist(),b.tolist()],'triangleCount':2,'supportNotCertified':True})
# existing source GLTF front blank rail y negative, rotated90 maps to world west interior.
rail=next(q for q in n.values()if 'price rail' in q['name']);need(rail['boundsM'][1][1]<-.17,'source actual front blank price rail direction')
ids=['fx-mart-wall-single1','fx-mart-wall-single2'];types=['type-'+k for k in ids];oldA='builtin-storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa';newA='builtin-rakudana-fos-900-470-1500-single-2shelf-0.1.2-near-4172d5fa776c';oldP='storeexpress-61-26-5-1-white-board-single';newP='rakudana-fos-900-470-1500-single-2shelf'
name='楽棚 FOS片面・基本タイプ 900幅（白・上段棚2枚）';model='FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成';url='https://rakudana.com/products/h1500-w900-d330mm'
b=copy.deepcopy(doc);ri=[];oldF=[];oldT=[];oldAsset=None
need(len(doc['fixtures'])==33 and len(doc['assets'])==11 and {q['id']for q in doc['fixtures']if q.get('assetPresetId')==oldP}==set(ids),'exact prior two white board source owners')
for q in b['fixtures']:
 if q['id']not in ids:continue
 old=copy.deepcopy(q);oldF.append(old);cx=round((q['x']+q['width']/2)*1000);cy=round((q['y']+q['depth']/2)*1000);need(q['rotation']==90 and q['fixtureTypeId']in types and 'unitCostYen'not in q,'exact old owner rotation and price unknown')
 q.update(assetPresetId=newP,color='#e5e5e2',width=.9,depth=.47,height=1.5,manufacturer='楽棚',model=model,name=name,shapeKey='gondola-single-two-shelves',sourceUrl=url,x=(cx-450)/1000,y=(cy-235)/1000)
 need(round((q['x']+q['width']/2)*1000)==cx and round((q['y']+q['depth']/2)*1000)==cy,'preserved integer-mm center')
 ri.append({'id':q['id'],'oldXYmm':[round(old['x']*1000),round(old['y']*1000)],'newXYmm':[round(q['x']*1000),round(q['y']*1000)],'centerMm':[cx,cy],'rotationDeg':90,'oldWdhMm':[926,478,1200],'newWdhMm':[900,470,1500],'frontDirectionWorld':'west -X','unitCostYenUnknown':True})
for q in b['fixtureTypes']:
 if q['id']not in types:continue
 oldT.append(copy.deepcopy(q));need(q['assetModelId']==oldA and 'unitCostYen'not in q,'old exact type asset/price')
 q.update(assetModelId=newA,depth=.47,height=1.5,width=.9,manufacturer='楽棚',model=model,name=name)
for i,q in enumerate(b['assets']):
 if q['id']!=oldA:continue
 need(oldAsset is None,'one exact old asset record');oldAsset=copy.deepcopy(q);b['assets'][i]={'byteLength':35560,'id':newA,'mimeType':'model/gltf-binary','name':'FOS片面2段棚（組込・参考姿勢）','storageKey':'builtin:'+newA.removeprefix('builtin-'),'updatedAt':'2026-12-23T00:00:00.000Z'}
need(len(oldF)==len(oldT)==2 and oldAsset is not None and len(b['assets'])==11 and len(b['fixtures'])==33 and len(b['fixtureTypes'])==len(doc['fixtureTypes']),'exact two fixture/type and one asset replacements only')
inverse=copy.deepcopy(b)
for key,old,allowed in [('fixtures',oldF,ids),('fixtureTypes',oldT,types)]:
 byid={q['id']:q for q in old};inverse[key]=[byid.get(q['id'],q)for q in inverse[key]]
inverse['assets']=[oldAsset if q['id']==newA else q for q in inverse['assets']];need(pack(inverse)==raw,'exact inverse bytes original')
# Current actual source raw and 33 fixture owner bbox proof with exact candidate source GLB transform.
R=P('/tmp/localmart-xfx12-raw-v2/receipt.json');receipt=json.loads(exact(R,'24526567ed46de6bece7acc15fe88fe6615cf54e00bcab9a072a4298f60881a5'))
baseRaw=exact('/tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb','0d75ab973016cc892fe5bdfe5f55c029b017653ebd27f01dfaf15ef90f56808b');jb,nb,tb,lb,pb=ctx['glb_raw'](baseRaw);need(len(tb)==103406,'exact old whole source')
keep=~np.isin(lb,ids);need(int((~keep).sum())==1496,'exact 2 old wall owners geometry selected');tv=[tb[keep]];lv=[lb[keep]]
for q in ri:
 cx,cy=q['centerMm'];c=np.array([cx/1000-5.4,4.8-cy/1000,0]);# GLTF -90Y rotation corresponds Blender +90Z: local front -Y→+X? actual mapping verified below
 # raw GLTF source local +Z -> world -X, Blender local -Y -> world -X. Matrix rotation about Z clockwise.
 tr=t[:,:,[1,0,2]]*np.array([1,-1,1])+c
 need(abs(np.min(tr[:,:,0])-(c[0]-.235))<2e-5 and abs(np.max(tr[:,:,0])-(c[0]+.235))<2e-5,'exact nominal rotated occupied box')
 lo,hi=np.array(ctx['bounds'](tr.reshape(-1,3)));q['expectedRawBoundsM']=[lo.tolist(),hi.tolist()];q['expectedCandidateTriangles']=572
 # all non-floor source wall/other fixture triangle AABB overlap; floor tangent at z=0 does not count.
 tn=tb[keep];m0=tn.min(axis=1);m1=tn.max(axis=1);over=(np.all(m1>lo+.0002,axis=1)&np.all(m0<hi-.0002,axis=1));need(not over.any(),'nominal candidate box overlaps retained raw source triangle AABB')
 tv.append(tr);lv.append(np.repeat(q['id'],len(tr)))
tall=np.concatenate(tv);lall=np.concatenate(lv);need(len(tall)==103054,'expected whole raw triangle count')
# Candidate-only source camera, no actual render: two wall shelf faces from interior aisle west-facing.
world=lambda p:np.array([p[0]/1000-5.4,4.8-p[1]/1000,p[2]/1000])
e=world([7900,4450,1620]);aim=world([10059,4013,750]);f=aim-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f);scale=18/26
ray=lambda x,y,maxdist=100:ctx['raw_ray'](tall,lall,e,f+x*scale*right+y*scale*9/16*up,maxdist)
near=[ray(x,y,.35)for x,y in[(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]];need(all(h is None for h in near),'source-predicted near5 camera clear')
targets={}
for y in [-.66,0,.66]:
 for x in [-.8,-.4,0,.4,.8]:
  h=ray(x,y)
  if h and h['uniqueSourceOwner']in ids and h['uniqueSourceOwner']not in targets:targets[h['uniqueSourceOwner']]={'ndc':[x,y],'pointWorldM':h['pointM'],'sourcePredictedHit':h}
need(set(targets)==set(ids),'both variant wall shelves first hit')

framing={};upperRays=[]
for q in ri:
 cx,cy=q['centerMm'];c=np.array([cx/1000-5.4,4.8-cy/1000,0]);a=tall[lall==q['id']].reshape(-1,3);vv=a-e;dep=vv@f;uv=np.column_stack([(vv@right)/(dep*scale),(vv@up)/(dep*scale*9/16)]);lo,hi=uv.min(0),uv.max(0);need(np.all(lo>=-.98)and np.all(hi<=.98),'both complete source shelf outlines in viewport')
 framing[q['id']]=[lo.tolist(),hi.tolist()]
 for z in (.65,1.2):
  pt=c+[-.18,0,z];dd=pt-e;h=ctx['raw_ray'](tall,lall,e,dd,np.linalg.norm(dd)+.03);uv0=[float((dd@right)/(dd@f*scale)),float((dd@up)/(dd@f*scale*9/16))];need(h and h['uniqueSourceOwner']==q['id']and abs(h['pointM'][2]-z)<2e-5 and max(abs(x)for x in uv0)<.95,'explicit upper shelf source surface first hit')
  upperRays.append({'owner':q['id'],'tierFLm':z,'ndc':uv0,'rawPredictedFirstHit':h})
# old canonical bytes pinned; expected B canonical same old normalization, exact parse/serialization later actual.
adoc=json.loads(exact('/tmp/localmart-xfx12-raw-v2/canonical-source.json','4171a157c4703e3cff8413a77e83a20b3adaa348d76cce6731785f19c5c05629'));canon=copy.deepcopy(b);canon['updatedAt']=adoc['updatedAt'];canon['viewSettings']=adoc['viewSettings'];cb=pack(canon).rstrip(b'\n');need(pack(adoc).rstrip(b'\n')==P('/tmp/localmart-xfx12-raw-v2/canonical-source.json').read_bytes(),'exact canonical serializer no newline')
data=pack(b)
proof={'terminal':'LOCALMART_FOS_WALL_PAIR_NATIVE_SOURCE_VARIANT_STATIC_ONLY','oldNativeSHA':H(raw),'newNativeSHA':H(data),'oldCanonicalSHA':H(P('/tmp/localmart-xfx12-raw-v2/canonical-source.json').read_bytes()),'expectedNewCanonicalSHA':H(cb),'originalInverseBytesExact':True,'sourceNearSHA':H(glb),'sourceNearBytes':len(glb),'sourceLocalShelves':sourceShelf,'sourceActualFrontPriceRailBoundsM':rail['boundsM'],'rows':ri,'unchangedFixtureCount':31,'totalFixtures':33,'assetCount':11,'typeCount':len(b['fixtureTypes']),'expectedOldTriangles':103406,'expectedNewTriangles':len(tall),'sourcePredictedNoRetainedRawTriangleAabbIntrusion':True,'cameraSourceOnly':{'eyePlanMmFL':[7900,4450,1620],'aimPlanMmFL':[10059,4013,750],'lensMm':26,'near5':near,'twoOwners':targets,'fullOutlineNdc':framing,'explicitUpperShelfRays':upperRays,'actualRawBlenderRecheckRequired':True},'scope':'private fictional design alternative only; actual source wall-pair width/height changes explicit; no auto replacement/fulfillment, no price, route/load/installation or support certification. Existing original source retained, central six unchanged/empty.'}
print(json.dumps({'nativeText':data.decode(),'canonicalText':cb.decode(),'proof':proof},ensure_ascii=False))
