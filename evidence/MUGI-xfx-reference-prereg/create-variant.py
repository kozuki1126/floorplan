"""Only private data additions for explicit source-owned luminaires; no runtime change."""
import json,hashlib,pathlib,math,copy
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
C=pathlib.Path('/tmp/mugi-ceiling-reference-prereg/bakery-C-ceiling-reference.floorplan.json');E=pathlib.Path('/tmp/cafe-lighting-native-off/cafe-C-luminaires-off-reference.floorplan.json')
R=pathlib.Path('/tmp/mugi-ceiling-reference-actual/B/passive-direct-raw.json');X=pathlib.Path('/tmp/cafe-L2-2040/B/raw-receipt.json');A=pathlib.Path('/tmp/cg-passive-ceiling-MUGI-v2-source/src/assets/builtin/panasonic-xfx450denle9-v0.1.1-near.glb')
assert H(C)=='d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9' and H(E)=='8f59e0b0ec55312fae2c43b0e269faa9b831c7ae7cfa2aaa3f55208d99db36c3' and H(R)=='cbfae9f5b3855172cfca94301fa1485d6dece4e7b13261fe6b369c22350376f2' and H(A)=='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
c=json.loads(C.read_text());e=json.loads(E.read_text());r=json.loads(R.read_text());x=json.loads(X.read_text());d=copy.deepcopy(c);assert len(c['fixtures'])==17 and len(c['fixtureTypes'])==17 and len(c['assets'])==14 and len(c['ceilings'])==1
ce=c['ceilings'][0];assert (ce['x'],ce['y'],ce['width'],ce['depth'],ce['elevation'],ce['thickness'])==(0,0,9.6,12.8,2.94,.06)
f=next(y for y in e['fixtures']if y.get('assetPresetId')=='panasonic-xfx450denle9');t=next(y for y in e['fixtureTypes']if y['id']==f['fixtureTypeId']);a=next(y for y in e['assets']if y['id']==t['assetModelId']);xr=next(y for y in x['rows']if y['assetId']==a['id'])
assert xr['sourceSha256']==H(A) and xr['sourceTriangles']==xr['actualTriangles']==1392 and xr['sourceMeshCount']==3 and not any(y.get('emissiveFactor') for y in xr['sourceMaterials']+xr['exportMaterials'])
typ=copy.deepcopy(t);typ['id']='type-fictional-bakery-mugi-xfx-base-light-reference-v1';d['fixtureTypes'].append(typ);d['assets'].append(copy.deepcopy(a))
oldmax=max(q['rawWorldBboxMeters'][1][1]for q in r['rows']);assert abs(oldmax-1.95)<1e-6
rows=[];rects=[]
for rnum,(group,cy) in enumerate([('production',1.50),('production',3.80),('sales-display',7.25),('sales-checkout',10.50)],1):
 for cn,cx in enumerate([1.60,4.80,8.00],1):
  v=copy.deepcopy(f);v.update(id=f'fixture-fictional-bakery-mugi-xfx-{rnum:02d}-{cn:02d}',fixtureTypeId=typ['id'],x=round(cx-.625,3),y=round(cy-.115,3));d['fixtures'].append(v)
  x0,x1,y0,y1=v['x'],v['x']+v['width'],v['y'],v['y']+v['depth'];assert 0<x0<x1<9.6 and 0<y0<y1<12.8
  margin=min(x0-.08,9.52-x1,y0-.08,12.72-y1,5.23-y1 if y1<5.23 else y0-5.37);assert margin>0
  bbox=[x0,y0,x1,y1];rects.append((v['id'],bbox))
  overlap=[]
  for q in r['rows']:
   b=q['rawWorldBboxMeters'];fx0,fx1=b[0][0]+4.8,b[1][0]+4.8;fy0,fy1=b[0][2]+6.4,b[1][2]+6.4
   if max(x0,fx0)<min(x1,fx1) and max(y0,fy0)<min(y1,fy1):overlap.append({'id':q['fixtureId'],'sourceVerticalSeparationMm':round((2.89-b[1][1])*1000,3)})
  rows.append({'id':v['id'],'group':group,'centerMm':[round(cx*1000),round(cy*1000)],'rectangleMm':[round(k*1000)for k in bbox],'sourceHostId':ce['id'],'bottomFLmm':2890,'topFLmm':2940,'minPlanSeparationToSourceWallFaceMm':round(margin*1000),'underlyingFixtureProjectionOverlap':overlap,'nativeState':'OFF','expectedNativeNearTriangles':1392,'presentationOnlyAreaLightPlan':{'centerBlenderM':[round(cx-4.8,3),round(6.4-cy,3),2.889],'downward':True,'sizeMeters':[1.210,.076],'illustrativePowerW':36,'sourceFixtureId':v['id']}})
minimum=math.inf
for i,(id,b) in enumerate(rects):
 for jd,a0 in rects[:i]:
  delta=math.hypot(max(b[0]-a0[2],a0[0]-b[2],0),max(b[1]-a0[3],a0[1]-b[3],0));assert delta>0;minimum=min(minimum,delta)
rev=copy.deepcopy(d);del rev['fixtures'][17:];del rev['fixtureTypes'][17:];del rev['assets'][14:];assert rev==c;assert len(d['fixtures'])==29 and len(d['assets'])==15 and len(d['fixtureTypes'])==18
p=P/'bakery-D-xfx-OFF-reference.floorplan.json';p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
proof={'terminal':'MUGI_XFX12_SOURCE_LAYOUT_STATIC_ONLY','sourceC_SHA':H(C),'candidateD_SHA':H(p),'existingVerifiedAssetSHA':H(A),'previousActualCafeRawSHA':H(X),'sourceNativeAssetsOld':14,'sourceNativeAssetsNew':15,'fixtureCountOld':17,'fixtureCountNew':29,'newFixtureCount':12,'expectedNewNativeTriangles':16704,'expectedTotalNativeFixtureTriangles':61950,'expectedVisibleWholeCGTriangles':100902,'expectedOldFloorFixtureMaxHeightMm':1950,'minimumNominalVerticalSeparationToAnyFloorTopMm':940,'minSourceWallPlanFaceGapMm':min(z['minPlanSeparationToSourceWallFaceMm'] for z in rows),'minPairPlanGapMm':round(minimum*1000),'rows':rows,'sourceOnlyReverseExact':True,'existingUnmetReservations':5,'sourceDesignNotesAndBudgetUnchanged':True,'manufacturerNominalReference':{'sourceUrl':'https://www2.panasonic.biz/jp/catalog/lighting/products/detail/shouhin.php?at=mvdetail&ct=zentai&hinban=XFX450DEN+LE9&id=S00391063','drawingUrl':f['sourceUrl'],'eachLumens':5200,'eachCCTK':5000,'eachElectricalPowerW':31.9,'nominalTotalLumens':62400,'nominalTotalElectricalPowerW':382.8,'noCalibratedIESorSPD':True,'noLightingComplianceOrCircuitClaim':True,'currentPriceNotRechecked':True}}
(P/'source-proof.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n');print(proof['terminal'],proof['candidateD_SHA'],len(rows),proof['minSourceWallPlanFaceGapMm'],proof['minPairPlanGapMm'])
