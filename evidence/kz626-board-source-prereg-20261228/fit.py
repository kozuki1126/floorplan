"""Read-only source sample audit. Exact two authored g0 frames; no actual pose or fit approval."""
import pathlib,sys,json,hashlib
R=pathlib.Path(sys.argv[1]);pins={
 'convenience-board-gondola-trial':('ed330ea305667fdc95e9059fc49e746bb877ea0fc5bf53e9d68cd915bca951f8',33),
 'convenience-mrs060-closed-freezer-trial':('be1d94e3789073aa79e39459c2af8a7a4143e8653d75b4ffa9cea961297eca44',34)}
def inter(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
rows=[]
for name,(digest,n)in pins.items():
 p=R/'assets/samples'/f'{name}.json';raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()==digest
 d=json.loads(raw);f={x['key']:x for x in d['fixtures']};assert len(f)==n and len(d['gaps'])==4 and len(d['routes'])==4 and len(d['zones'])==5
 a,b=f['board-double'],f['board-single'];assert a['presetId']=='storeexpress-61-535-29-1-black-board-double'and a['nominalMm']==[1226,876,1200]and a['rectMm']==[2877,3224,876,1226] and a['rotationDeg']==90
 assert b['presetId']=='storeexpress-61-26-5-1-white-board-single'and b['nominalMm']==[926,478,1200]and b['rectMm']==[3076,4550,478,926]and b['rotationDeg']==90
 m=next(x for x in d['planningMemos']if x['key']=='g0-board-trial');assert m['state']=='layout-trial-not-fulfillment'and 'W1030×D3700'in m['detail']and '残長1448'in m['detail']
 frame=[2800,2500,1030,3700];da,db=a['rectMm'],b['rectMm']
 free=[da[1]-frame[1],frame[1]+frame[3]-(db[1]+db[3])];assert free==[724,724]and sum(free)==1448
 checks=[]
 for r in ([2877,2549,876,626],[2877,5525,876,626]):
  assert inter(frame,r)==r[2]*r[3]
  fixture=[{'key':x['key'],'areaMm2':inter(r,x['rectMm'])}for x in f.values()if inter(r,x['rectMm'])]
  route=[{'key':x['key'],'areaMm2':inter(r,x['rectMm'])}for x in d['routes']if inter(r,x['rectMm'])]
  assert not fixture and not route
  checks.append({'illustrativeCenteredRectMm':r,'fixtureRectangleHits':fixture,'authoredRouteRectangleHits':route,'bothEndMarginsMm':[49,49]})
 rows.append({'sample':name,'sourceSha256':digest,'existingFixtureCount':n,'originalUnplacedGapCount':4,'g0FrameMm':frame,'originalBoard1RectMm':da,'originalBoard2RectMm':db,'existingInterBodyGapMm':100,'disjointFreeEndsMm':free,'notContinuousFreeLengthMm':1448,'newStandalone626EachResidualMm':98,'ifOld100GapAssumedShortfallMm':2,'old926ShortfallEachMm':202,'old1226ShortfallEachMm':502,'newAcrossWidthResidualMm':154,'illustrativeSourceRectOnly':checks,'actualPlacement':None,'actualQuantity':None,'fulfillment':False})
print(json.dumps({'terminal':'PASS_SOURCE_DISJOINT_RESIDUAL_ARITHMETIC_ONLY_NOT_PLACED','sku':'61-535-27-1','sourceOuterMm':[626,876,1200],'sourcePriceExTaxReferenceYen':25390,'sameFamilyOld1200PriceExTaxReferenceYen':23880,'priceDeltaReferenceYen':1510,'samples':rows,'limits':['Source-authored rectangles only, not actual installed model, AABB scene, wall/egress/swept body or service safety.','100mm was original project assumption, not manufacturer clearance. Never infer contiguous 1448mm; two 724 segments and 100 inter-gap.','No automatic layout, native fixture, gap fulfillment, quantity, price or stock/installation approval.','Old endcap/linked/shelves are separate unsatisfied requirements.']},ensure_ascii=False,indent=2))
